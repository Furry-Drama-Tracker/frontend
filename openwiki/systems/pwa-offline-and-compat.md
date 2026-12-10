---
type: system
title: PWA、离线缓存与浏览器兼容
description: 兽剧前端的 PWA 与离线行为：boot.js 站点版本入口、vite-plugin-pwa autoUpdate 与 virtual:pwa-register 注册、workbox 预缓存与被清空的运行时缓存、构建期 manifest 与运行时 meta 覆盖、beforeinstallprompt 事件桥与安装入口、offlineQueue 的去重与 24 小时过期与 3 次重试及上线重放、OfflineIndicator 的离线/恢复/会话过期三态，以及 index.html 与 BrowserCompat 的双层兼容检测、闸门外漏掉的 Altcha 自定义元素（含 Argon2id WASM worker）与 matchMedia 订阅两处能力，附 public/altcha.js 被误预缓存 174 KB 的实证。
tags: [pwa, service-worker, workbox, offline, browser-compat, install-prompt, media-query, web-component, frontend]
sources:
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-7e75b7923fe8a8860d28572b
    resource: repo://public/altcha.js
  - id: openwiki-source-1fe4306a261748bda5b78973
    resource: repo://src/App.jsx
  - id: openwiki-source-34e81a228d138b9ac2735fbb
    resource: repo://src/boot.js
  - id: openwiki-source-11c92b2033df029713925335
    resource: repo://src/components/AdminLayout.jsx
  - id: openwiki-source-69a4fd8ceed0df8083fbe176
    resource: repo://src/components/AdminResponsiveTable.jsx
  - id: openwiki-source-0509c6ce7b137b179b6d51eb
    resource: repo://src/components/BrowserCompat.jsx
  - id: openwiki-source-c3990f6bf8f6470b161d22e1
    resource: repo://src/components/CaptchaWidget.jsx
  - id: openwiki-source-8e2cf47532f4659008db992a
    resource: repo://src/components/EpisodeDetail.jsx
  - id: openwiki-source-515cac064a539c5de93abe92
    resource: repo://src/components/EpisodeVersionHistory.jsx
  - id: openwiki-source-4fe1d4794a529775b2f37ec1
    resource: repo://src/components/Home.jsx
  - id: openwiki-source-f9734547844d49639091dec3
    resource: repo://src/components/InstallPrompt.jsx
  - id: openwiki-source-6f51c679e7360abf0fd5f74e
    resource: repo://src/components/NavBar.jsx
  - id: openwiki-source-363227886f5861d63e167a11
    resource: repo://src/components/OfflineIndicator.jsx
  - id: openwiki-source-63f6bd59d6aed8576d7c212a
    resource: repo://src/components/Settings.jsx
  - id: openwiki-source-9793b3dd98a0e62ec68a07c3
    resource: repo://src/contexts/AuthContext.jsx
  - id: openwiki-source-a179f998ae5318f35e50729c
    resource: repo://src/contexts/ThemeContext.jsx
  - id: openwiki-source-3f70750f8496f37082ff82c4
    resource: repo://src/hooks/useMediaQuery.js
  - id: openwiki-source-ff495d7f24153076143f0ee8
    resource: repo://src/locales/zh.js
  - id: openwiki-source-6f6201efb098b41d8f54920f
    resource: repo://src/main.jsx
  - id: openwiki-source-37ca2d167bb7e856d4f1a11c
    resource: repo://src/utils/axiosConfig.js
  - id: openwiki-source-0772ae522304487a6af3bee6
    resource: repo://src/utils/clearClientData.js
  - id: openwiki-source-091078cd4f585582a9efba7a
    resource: repo://src/utils/offlineQueue.js
  - id: openwiki-source-d4b3b9732ac6eae1003ca59f
    resource: repo://src/utils/polyfills.js
  - id: openwiki-source-581dc5746c844c4ee0b781c7
    resource: repo://vite.config.js
generated: { by: "workbuddy", at: "2026-12-09T18:11:17.720Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-09T18:11:17.720Z
---

# PWA、离线缓存与浏览器兼容

这个前端有两条完全独立的「离线性」来源，混在一起读会误判：**浏览器缓存层**（Service Worker 决定哪些请求在断网时还有答案）与**应用层补偿**（`offlineQueue` 把少数写操作排队重放）。再加上一条「可安装性」链路（manifest + `beforeinstallprompt`）和一条「老浏览器闸门」（`index.html` 内联遮罩 + `BrowserCompat`），四件事共享同一批边界：都只在真实的预构建产物里生效、都依赖 `vite.config.js` 与 `index.html` 这类入口文件、且都不经过 React 的正常渲染路径。

**先记住三条不变量：**

1. **开发环境没有 Service Worker。**`vite.config.js` 的 `devOptions: { enabled: false }` 让 `vite dev` 既不生成 SW 也不注入 manifest link，`npm run dev` 下观察到的一切 "离线/不弹安装" 都不是线上行为。
2. **浏览器缓存层不缓存任何 API 数据。**`workbox.runtimeCaching` 已被刻意清空（原 `/api/` NetworkFirst 与 `/uploads/` CacheFirst 已移除）：出于隐私考虑，API 响应含个人追番/历史/通知与站点配置，登出后 Cache Storage 不会自动清理；断网时除预缓存的应用外壳外，所有 `/api/` 与 `/uploads/` 请求都没有离线答案，离线可用的只有应用层补偿（`offlineQueue`）。
3. **只有可重放的写操作才允许进离线队列。**当前唯一入队点是评分，且回放用的是「当前会话身份」。

## 全景：四层各自负责什么

| 层 | 由谁产生 | 生效时机 | 失效后果 |
| --- | --- | --- | --- |
| Service Worker（预缓存 + 运行时缓存） | `vite-plugin-pwa` 在 `npm run build` 时生成 `sw.js` | `window.load` 后由 `main.jsx` 注册，接管本域请求 | 断网时白屏 / 无数据，只剩浏览器原生错误页 |
| manifest（可安装性） | 仅构建期 `vite.config.js` 内联（vite-plugin-pwa 注入同源 `<link rel=manifest>`） | 构建即有；运行时**不再改指**后端动态端点（2026-11：跨域部署下动态 manifest 会以 API 域名解析 start_url/scope/icons，安装后的 PWA 会指向 API 域名） | meta（theme-color/apple-touch-icon/名称）仍由站点设置运行时更新，manifest 本身固定 |
| 安装提示 | `main.jsx` 的 `beforeinstallprompt` 桥 + `InstallPrompt` 卡片 | 浏览器认为可安装且未安装时 | 用户只能靠浏览器菜单手动安装 |
| 兼容闸门 | `index.html` 内联 ES5 遮罩 + `BrowserCompat` | 首字节解析期 / React 挂载时 | 老浏览器只会看到白屏或错误堆栈，没有解释页 |

四层的宿主文件（`index.html`、`vite.config.js`、`src/main.jsx`、`src/App.jsx`）在[启动链路与 Provider](../architecture/boot-and-providers.md)里有完整顺序，本页只讲这四件事本身的机制与陷阱。

## Service Worker：注册、接管与"没有更新提示"

注册代码是一段纯副作用，位于 `src/main.jsx` 顶部：

- 仅在 `'serviceWorker' in navigator` 时，**动态** `import('virtual:pwa-register')` 然后 `registerSW({ onOfflineReady })`。动态导入把注册逻辑切成独立 chunk（构建产物里是 `assets/virtual_pwa-register-*.js`），`onOfflineReady` 只打一行 console 日志，没有任何 UI。
- `vite.config.js` 里 `registerType: 'autoUpdate'`，因此**没有"有新版本，点击更新"的交互**：插件在 autoUpdate 模式下生成的注册代码会在 SW `activated` 且 `isUpdate`/`isExternal` 为真时直接 `window.location.reload()`（`registerSW` 调用没有传 `onNeedReload`，所以走默认的整页刷新）。这就是"发版后旧标签页会自己刷新一次"的来源，也是为什么新增更新提示组件时必须显式传 `onNeedReload`，否则会和默认刷新打架。
- 调用没有传 `immediate`，注册被推迟到 `window` 的 `load` 事件之后（workbox-window 的默认行为）；首屏资源因此不会和 SW 安装抢带宽。
- 生成的 `sw.js` 顶层调用 `skipWaiting()` + `clientsClaim()`，并调用 `cleanupOutdatedCaches()` 清掉旧版本预缓存，这正是 `autoUpdate` 的落地形态。

**开发环境的正确读法**：`devOptions.enabled: false` 同时关掉了 SW 与 manifest 注入，所以 `vite dev` 下 `beforeinstallprompt` 不会触发、`navigator.serviceWorker` 永远是空。想验证离线行为必须 `npm run build && npm run preview`。另外因为 `sw.js` 本身不在预缓存里，它的 HTTP 缓存头会直接决定 `autoUpdate` 的灵敏度（见[构建、配置与部署](../operations/build-and-release.md)的 nginx 建议）。

## 缓存策略：预缓存清单 + 清空的运行时缓存

`vite.config.js` 的 `workbox` 段现在只做三件事：声明预缓存通配、额外收进一个图标、**显式声明空的运行时缓存并排除 API 前缀**。

| 配置 | 值 | 效果 |
| --- | --- | --- |
| `globPatterns` | `**/*.{js,css,html,ico,png,svg,woff2}` | 构建产物（含 `index.html`、所有懒加载 chunk、字体、图标）进预缓存，条目版本由内容指纹或文件名哈希决定 |
| `includeAssets` | `['apple-touch-icon.png']` | 显式把 iOS 主屏图标收进预缓存 |
| `navigateFallback` | 未覆写 | 使用插件默认的 `index.html` 导航回退：任意前端路由在断网时返回预缓存的应用外壳 |
| `navigateFallbackDenylist` | `[/^\/api\//, /^\/uploads\//]` | 导航回退不吞掉 API/媒体前缀的请求，这些 URL 断网时直接失败 |
| `runtimeCaching` | `[]`（**刻意清空**） | 不再缓存任何运行时响应；原先的 `api-data` NetworkFirst 与 `uploads` CacheFirst 已移除 |

清空 `runtimeCaching` 是一次**以隐私为动机的策略反转**：API 响应包含当前用户的追番、历史、通知状态，甚至超管的站点配置，而登出后 Cache Storage 不会被自动清理，共享设备上的下一个使用者可能从缓存里读到上一个用户的私有数据。配合前端登出链路新加的 `clearClientData`（删除 `localStorage` 的 `user`/`offline_queue` 并删除**全部** Cache Storage 条目），现在两层防御都是显式的：SW 默认不写、登出时兜底清。

```mermaid
flowchart TD
  R["浏览器发起请求"] --> N{"request.mode 是 navigate"} 
  N -->|是 且命中 /api/ 或 /uploads/| DENY["直连后端，断网即失败（denylist 排除回退）"]
  N -->|其他| NAV["预缓存的 index.html 应用外壳"]
  N -->|否| M{"方法为 GET 且预缓存命中"}
  M -->|是| PRE["返回预缓存副本"]
  M -->|否| NET2["直连后端，断网即失败"]
```

图：一次请求在 Service Worker 层被四种方式分流；**只有静态产物有离线答案，任何 API/媒体请求都没有**。

由此可以推出几条改动时最容易踩的结论：

- **离线能力的上限现在是「预缓存的应用外壳」。**断网时能打开任意前端路由看到壳子与文案，但首页列表、通知、详情数据全部失败，"离线能刷首页"不再是事实；数据级离线只能靠应用层缓存（`site_settings_cache`、`translation_cache_v2`）与离线队列。
- **若要为某组接口恢复离线兜底**，必须重新给 `runtimeCaching` 加条目，并同步评估登出清理（`clearClientData` 会删除全部 Cache Storage，缓存的公共数据也会随之消失）；把鉴权接口挪进缓存白名单则会让响应进入共享缓存，是隐私事故。
- **`uploads` 不再被缓存**：换图立即生效，不再有"同名覆盖后 30 天旧图"的问题；代价是图片永远走网络，弱网下加载变慢。
- 写请求与从前一样永不进缓存池：`ratings`、`histories` 之类的 POST 断网一律失败，需要离线支持走下面的应用层队列。

## manifest：构建期占位与运行时后端端点

`vite.config.js` 的 `manifest` 段写死了应用名（兽剧聚合平台 / 兽剧）、`start_url: '/'`、`display: standalone`、`background_color`、`theme_color`、四个图标（含一个 `maskable`）、两个 `shortcuts` 与一个 `share_target`。构建后插件把 `<link rel="manifest" href="/manifest.webmanifest">` 注入 `index.html`，并把 `manifest.webmanifest` 一并预缓存。

运行时 `AppContent` 会在站点设置就绪后覆盖它（`src/App.jsx`）：

1. `pwaName` / `pwaShortName` / `pwaThemeColor` 取自 `SiteSettingsContext`，缺省回落到 `siteName` 与构建期颜色；
2. manifest 链接**不再被改指**：旧实现会把 `link[rel="manifest"]` 指向 `/api/site-content/pwa-manifest`（该逻辑连同"不用 blob: URL"的注释一起移除）。跨域直连部署下动态 manifest 会以 API 域名为基准解析 `start_url`/`scope`/icons，导致安装后的 PWA 指向 API 域名，因此保持构建期 vite-plugin-pwa 注入的同源 manifest；
3. 顺带更新 `apple-touch-icon`（`pwaIcon512 || pwaIcon192`）、`apple-mobile-web-app-title`、`application-name`、`theme-color`、`msapplication-TileColor`。

**缓存与安装性在这里互相影响，改缓存策略前必须一起想：**

- manifest 改向移除后，可安装性完全由构建期那份同源 `manifest.webmanifest` 承担；站点设置仍运行时更新 theme-color/apple-touch-icon/application-name 等 meta，但 manifest 的 `start_url`/`scope`/icons 固定为构建期值（要改 manifest 内容必须改 `vite.config.js` 并重新构建）。


- 站点设置**取不到**时 link 保持构建期那一套，而 `/manifest.webmanifest` 是预缓存资源，因此「离线且设置未加载」的首次访问仍然有 manifest 可用，这是双份 manifest 设计里唯一的兜底路径。
- 后台还能配 `pwaMaskableIcon`、`pwaBackgroundColor`，但上述运行时逻辑不消费这两项，它们只能通过后端 manifest 端点生效；字段语义与保存链路见[站点设置与公告](site-settings-and-announcements.md)，端点清单见[后端契约地图](../integrations/backend-api-map.md)。

**声明了但没有消费方的 manifest 字段**（属于可扩展点，也是当前缺口）：

| 声明 | 期望行为 | 现状 |
| --- | --- | --- |
| `shortcuts`：`/?tab=latest`、`/?action=search` | 长按图标直达"最新/搜索" | `Home` 只读 `category`/`sort`/`status`/`tag`/`rating`/`year`/`order`/`search`，没有 `tab` 或 `action` 分支，两个快捷方式都落到默认首页 |
| `share_target`：`GET /` + `title`/`text`/`url` | 系统分享菜单把内容带进应用并预填 | 仓库内没有任何读取这三个参数的位置，分享进来的值被忽略 |

## 安装入口：`beforeinstallprompt` 事件桥

`beforeinstallprompt` 只能被 `prompt()` 消费一次，且可能在 React 挂载**之前**就触发，因此 `src/main.jsx` 在模块顶层就挂上监听：`preventDefault()` 后把事件存进 `window.__pwaDeferredPrompt`、置 `window.__pwaPromptFired = true`，并派发自定义事件 `pwa-install-available` 通知可能已经挂载的组件。

`InstallPrompt`（渲染在普通站点的外壳里，`/admin` 分支没有它）用两路兜底接住这条事件：

| 阶段 | 行为 |
| --- | --- |
| 挂载 | 若 `localStorage['pwa-install-dismissed'] === 'true'` 直接 `return`（永久关闭）；否则先读 `window.__pwaDeferredPrompt`，有值就展示卡片 |
| 订阅 | 监听 `pwa-install-available`，再读一次全局变量后展示 |
| 点"安装" | `deferredPrompt.prompt()` → `await userChoice`；无论结果都把组件状态与 `window.__pwaDeferredPrompt` 置空，`accepted` 时关闭卡片 |
| 点"关闭" | 勾了"不再提醒"就写 `pwa-install-dismissed='true'`；否则只隐藏本次卡片，刷新后可能再弹 |

几个容易被当成 bug 的行为都源自这段实现：

- **安装被用户取消后卡片不会消失，但"安装"按钮变成空操作**：`handleInstall` 把 `deferredPrompt` 置空了，而卡片仍在；只能点关闭。
- **重新打开提醒需要刷新页面**：设置页的"安装提示"开关读写的是同一个 `pwa-install-dismissed` 键（`DISMISSED_KEY` 在 `Settings.jsx` 与 `InstallPrompt.jsx` 里各定义了一次），但 `InstallPrompt` 只在挂载时读该键，所以关闭后再开启，本次会话里不会重新弹出。
- **`NavBar` 里还有一份 `beforeinstallprompt` 监听**（同时 `preventDefault()` 并存进自己的 state），但它的 `handleInstallClick` 与 `isInstalled` 在 JSX 中没有任何引用，属于死代码；`appinstalled` 也只在这里监听且结果无人消费。因此真实的安装入口只有 `InstallPrompt`，而"通过浏览器地址栏安装"不会自动关掉这张卡片。改安装相关逻辑时不要去改 NavBar 那份。

## 离线写队列：只有评分走这条路

`src/utils/offlineQueue.js` 是一条很窄的补偿通道，唯一入队点是剧集详情页的评分：`POST /api/ratings` 抛错**且** `navigator.onLine === false` 时，动态 `import('../utils/offlineQueue')` 后 `addToOfflineQueue({ method: 'post', url: '/api/ratings', data: { episodeId, score } })`。收藏、历史进度、评论、反馈都没有这条路。

```mermaid
sequenceDiagram
    participant U as 用户
    participant ED as EpisodeDetail
    participant Ax as axios
    participant Q as offlineQueue
    participant LS as localStorage
    participant AC as AuthContext

    U->>ED: 点击评分
    ED->>Ax: POST /api/ratings
    Ax-->>ED: 网络错误
    ED->>ED: 判断 navigator.onLine 为 false
    ED->>Q: addToOfflineQueue
    Q->>LS: 读取 offline_queue 清理过期项
    Q->>Q: 按 method 加 url 加 JSON 体算去重键
    Q->>LS: 相同键已存在则不写入 否则追加 timestamp 与 retries 0
    U->>AC: 网络恢复触发 window online
    AC->>Q: 动态 import 后 processOfflineQueue(axios)
    Q->>Ax: 逐条重放 携带当前 cookie 与 CSRF
    Ax-->>Q: 成功或失败
    Q->>LS: 只把失败且未超重试上限的条目写回
```

图：入队只发生在一个 catch 分支里，回放只发生在 `window` 的 `online` 事件上。

| 规则 | 实现 | 后果 |
| --- | --- | --- |
| 存储 | 单个 localStorage 键 `offline_queue`，值是数组 | 所有账号、所有标签页共用一份队列 |
| 去重键 | `` `${method}:${url}:${JSON.stringify(data)}` `` | 同一集打同一个分数只会排一次；同一集先后打两个不同分数会排出两条，回放顺序即写入顺序 |
| 过期 | `MAX_AGE_MS = 24h`，入队时先过滤、读取时再过滤 | 超过一天的离线动作静默消失，不通知用户 |
| 重试 | `MAX_RETRIES = 3`，失败后 `retries + 1`，仅当 `retries <= 3` 才回写 | 单条动作最多被尝试 4 次（首次 + 3 次重试），第 4 次失败即丢弃，避免 4xx 永久失败任务堆积 |
| 回放触发 | `AuthContext` 的 `window.addEventListener('online', …)` | **应用在离线时被关闭、恢复网络后直接打开，队列不会重放**，没有"启动时也跑一次"的入口 |
| 回放身份 | 传入的是全局 `axios` 实例（带 CSRF 与 cookie 拦截器） | 重放使用**当前**会话身份；换账号后回放会用新账号的凭据提交旧账号排下的评分 |
| 可观测性 | `getOfflineQueue` / `clearOfflineQueue` 已导出但无调用方 | 界面上没有任何"待同步 N 条"的提示，用户无从得知评分是否会补上 |

实现上的两处脆弱点：`addToOfflineQueue` 与 `processOfflineQueue` 都用裸 `JSON.parse(localStorage.getItem(...) || '[]')`，被外部写坏的 JSON 会直接抛错（前者在动态 import 的 `then` 里抛成未处理拒绝，后者在 `online` 监听里没有 try/catch）；`processOfflineQueue` 也没有并发锁，短时间内两次 `online` 事件（或折网抖动）可能同时读到同一份队列并各自重放一遍，造成重复 POST。

**新增入队点时的硬性要求**（缺一条就会产生脏数据）：

1. **只允许可重放的幂等写**：重放时不带原请求的自定义 header 与 `getAuthHeaders()` 结果，只有 cookie/CSRF，因此动作必须能仅凭 `method + url + body` 唯一确定意图；带"绝对值"语义（`PUT 评分为 8`）的动作可以重放，"增量"语义（`+1 播放数`）不可以。
2. **明确去重键**：默认键只覆盖方法、路径与请求体；写进 query string 的参数（如 `/api/x?id=1`）会天然进入键（因为 `url` 含查询串），但放在 header 或依赖时间的字段会让同一操作重复入队。
3. **明确失败丢弃策略**：现有实现是"4 次后丢弃"，若新动作不能承受静默丢失（例如支付、反馈提交），必须先做一层"待同步"UI 或换成后端幂等键。

## OfflineIndicator：三态提示与它的计时器

`OfflineIndicator` 是一个纯展示组件，没有 Provider、不参与任何数据流，状态全部来自三个事件：

```mermaid
stateDiagram-v2
    [*] --> Idle: navigator.onLine 为真
    [*] --> Offline: navigator.onLine 为假
    Idle --> Recovered: window online
    Offline --> Recovered: window online
    Recovered --> Idle: 2000ms 后隐藏 再 300ms 清状态
    Offline --> Offline: window offline 常驻显示
    Recovered --> Offline: 期间再次 offline
    Idle --> SessionExpired: auth 会话过期事件
    Offline --> SessionExpired: auth 会话过期事件
    SessionExpired --> Idle: 3000ms 后隐藏 再 300ms 清状态
```

图：离线提示常驻，恢复与"登录已过期"都是定时自动消失的临时态；三者共用同一条顶部横幅。

| 事件 | 状态变化 | 文案 / 配色 | 停留 |
| --- | --- | --- | --- |
| `offline` | `isOffline = true`、`showBackOnline = false`、`visible = true` | `pwa.offline` + warning 变量 | 一直显示直到 `online` |
| `online` | `isOffline = false`、`showBackOnline = true`、`visible = true` | `pwa.backOnline` + success 变量 | 2 秒后滑出，再 300ms 清 `showBackOnline` |
| `auth:session-expired` | `sessionExpired = true`、`visible = true` | `auth.sessionExpired` + destructive 变量 | 3 秒后滑出，再 300ms 清状态 |

渲染优先级是 `sessionExpired` > 恢复提示 > 离线提示；组件在 `!visible && !isOffline && !sessionExpired` 时返回 `null`，否则用一个 `translateY(-100%)/opacity:0/pointerEvents:none` 的固定横幅做进出场动画，`z-index: 9999`（比安装卡片的 9998 高一层）。它和 `InstallPrompt` 一样只挂在普通站点外壳，`/admin` 分支不渲染。

两个必须知道的时序问题：

- **定时器从不取消。**`online` 后那个 2 秒的隐藏定时器不会被随后的 `offline` 打断：如果 2 秒内再次断网，横幅已经被 `visible = false` 滑出屏幕，而 `isOffline` 为真仍让它保持挂载，于是用户**看不到**离线提示。unmount 时也没有清这些 timeout。
- **"登录已过期"通常来不及被看到。**`axiosConfig` 在 401 与 419 刷新失败两条路径上都会派发 `auth:session-expired`，紧接着（除非当前已在 `/login`、`/register`、`/reset-password`，或请求带 `skipRedirect`）就 `window.location.href = '/login'` 整页跳转，横幅随页面卸载。真正能稳定看到这条红色提示的场景，是用户本来就在登录相关页面、或 419 刷新失败后落在认证页。会话与刷新语义见[HTTP 与会话](../architecture/http-and-session.md)。

## 浏览器兼容：静态遮罩 + React 闸门

兼容性有两道闸门；第二道覆盖的是第一道够不到的部分。

### 第一层：`index.html` 的 ES5 遮罩

`body` 末尾、`<script type="module" src="/src/boot.js">`（2026-12 由原来的 `/src/main.jsx` 改为 `boot.js`，它在注册 React 前先按路径与 `localStorage.homeLayout` 选 modern/classic 站点版本）之前的那段内联脚本刻意只用 ES5（先给缺失环境补一个 `JSON.parse/stringify`），因为它的目标环境恰恰是跑不动现代语法的地方。它用 UA 判定两类目标：`MSIE|Trident`（IE）与 `Edge/\d+` 且不含 `Edg/`（EdgeHTML）。命中后：

- 构造一个 `z-index: 2147483647` 的全屏遮罩插到 `body` 最前，内容由中英双语字典 `I18N` 渲染：标题、具体原因（IE / 旧 Edge 各一套）、支持的浏览器版本、三款浏览器的国内/国际下载入口；
- 提供语言切换按钮 `window.__switchCompatLang()`，写 `localStorage.lang` 后**只重绘遮罩**、不刷新页面；
- 用 `XMLHttpRequest`（IE 下回退 `ActiveXObject` 的 `Msxml2.XMLHTTP` / `Microsoft.XMLHTTP`）请求 `/api/site-content/about`，把解析出的 `icp` 写进 `localStorage._icp` 并回填遮罩底部。这条请求不经过 axios、不带 CSRF、没有类型检查；`_icp` 的读缓存回显与 API 回填两处 `innerHTML` 拼接都先经局部 `escapeHtml()` 全量转义，防止站点配置里的字符串注入遮罩。

必须注意它的边界：它**不阻断启动**。IE 之所以被"挡住"，是因为 IE 不执行 `type="module"`；EdgeHTML 很可能照样下载并挂载 React，只是被遮罩盖住。它也**不认绕过记录**（下面那个 `browserCompat_bypass_*` 键），只做 UA 判断、不做版本阈值与特性检测，而且它的判定名单里没有 Chrome/Firefox/Safari 的旧版本。

### 第二层：`BrowserCompat`

`App` 把 `BrowserCompat` 包在 `ErrorBoundary` 与 `AppContent` 之间（`Router → Theme → I18n → SiteSettings → Auth → ErrorBoundary → BrowserCompat → AppContent`；原图标层 IconContext 已随自研图标引擎删除），因此它可以用 `useI18n()`，并且在对不兼容时**用遮罩替换整棵子树**：`AppContent` 不挂载，也就不会发出鉴权、站点设置、壁纸等任何请求。

挂载时的判定顺序（`src/components/BrowserCompat.jsx`）：

1. 先查绕过记录 `browserCompat_bypass_<UA 哈希> === 'ok'`，命中直接视为兼容、跳过一切检测；
2. UA 分支：IE → `ie`；EdgeHTML → `edgeLegacy`；Chrome 主版本 < 60（排除 `Edg/`、`OPR/`）→ `oldChrome`；Firefox < 55 → `oldFirefox`；`Version/x Safari` 且非 Chrome 且主版本 < 12 → `oldSafari`。注意**没有 `Edg/` 分支**：Chromium Edge 既不进 Chrome 分支也不单独识别，只落到特性探测，失败时 `browser` 是 `Unknown`、遮罩会隐藏浏览器名标签；
3. 特性探测：缺 `Promise`、`fetch`、`IntersectionObserver`、`ResizeObserver`、`Object.assign`、`Array.from` 各对应一个 reason；
4. CSS 自定义属性：用 `el.style.setProperty('--test-var','0')` 再读回是否为空的**元素探针**做检测。`CSS.supports('--a','0')` 在 Safari 上对自定义属性有两参数形式的已知 bug 会误报，所以选了前者。

命中任一不兼容时渲染 `IncompatibleOverlay`：同样的亮色卡片、中英切换（走 `switchLang`，即写 `localStorage` 后整页 reload）、浏览器下载入口、以及一个"继续访问"按钮。ICP 备案号同样从 `/api/site-content/about` 拉取，成功后写 `localStorage._icp`，失败则从该键回退读取，与 `index.html` 遮罩共用同一个缓存键。

绕过与反馈闭环：点"继续访问"后子树正常渲染，60 秒后弹出 `FeedbackDialog`；选"使用正常"把 `browserCompat_bypass_<hash>` 写成 `ok`（下次启动在检测之前就放行），选"有问题"只是关掉对话框，**不落盘、不上报、也不会重新弹**。哈希是 `navigator.userAgent` 的 32 位整数哈希，与账号无关：同一浏览器所有用户共享同一个绕过记录，而浏览器升级导致 UA 变化后该记录失效、提示会重新出现。

### 两层对照

| | `index.html` 内联遮罩 | `BrowserCompat` |
| --- | --- | --- |
| 运行时机 | 解析期，模块脚本之前 | React 挂载后（effect 内） |
| 语法约束 | 纯 ES5 + `JSON` polyfill | 正常现代语法 |
| 判定依据 | 仅 UA：IE / EdgeHTML | UA 阈值 + 6 个特性探测 + CSS 变量探针 |
| 是否认绕过记录 | 否（每次都会显示） | 是（`browserCompat_bypass_<hash>`） |
| 语言切换 | 写 `localStorage` 后就地重绘 | `switchLang` → 整页 reload |
| 是否真正阻断应用 | 否（IE 靠不执行 module 才"挡住"，EdgeHTML 可能仍挂载） | 是（不渲染 children） |
| ICP 来源 | XHR 直连 `/api/site-content/about`，`ActiveXObject` 回退 | axios 同端点，失败读 `localStorage._icp` |

## 阈值、文案与 polyfill：一处改动要动三处

"本站支持 Chrome 60+ / Firefox 55+ / Safari 12+ / Edge 79+" 这句承诺在仓库里存在**三份互不引用的副本**：

| 位置 | 形态 |
| --- | --- |
| `src/components/BrowserCompat.jsx` 的 `checkCompatibility` | 真正生效的阈值（`< 60` / `< 55` / `< 12`；Edge 79 只出现在文案里，Chromium Edge 不在 UA 分支中） |
| `index.html` 内联遮罩的 `I18N.*.supportedVersions` 与 `reason*` | ES5 脚本里手写的双语字符串 |
| `src/locales/{zh,en}.js` 的 `browserCompat.*` | React 遮罩用 `t()` 取文案 |

改支持范围、新增一种"不兼容原因"、或换下载链接时，这三处必须同步；漏掉 `index.html` 那份的后果是"遮罩说支持某版本，React 却说它不支持"。

与阈值相关的还有两条底层约束，读起来像矛盾但其实是分工：

- `vite.config.js` 的 `build.target: 'es2019'` 只把**语法**降级到 ES2019，不会给运行时 API 打补丁；缺失 API 由 `src/utils/polyfills.js` 手补（`Object.fromEntries`、`Promise.allSettled`、`Array.prototype.flat/flatMap`、`String.prototype.matchAll`、`globalThis`）。
- 但兼容检测要求的是 `Object.assign` 与 `Array.from`，这两个**没有**进 `polyfills.js`；反过来 polyfills 补的几个 API 也**不在**检测列表里。因此不存在"过了闸门就一定有 polyfill"的保证：`Object.assign`/`Array.from` 缺失的浏览器会被判定不兼容（然后用户可以"继续访问"进一个可能真的会崩的环境），而 `flat`/`matchAll` 缺失则会被 polyfill 静默接住。要新增运行时 API，两个文件都要看。

## 兼容闸门之外的两类能力：自定义元素与 matchMedia

`BrowserCompat` 的六个探针（`Promise`、`fetch`、`IntersectionObserver`、`ResizeObserver`、`Object.assign`、`Array.from`）并不覆盖真正决定「页面能不能用」的两类能力：**自定义元素**与**媒体查询订阅**。它们在别处被使用，失败模式也各不相同，改这两块时不能假设「过了闸门就一定行」。

### 自定义元素：Altcha 人机校验

- `src/main.jsx` 在模块顶部**同步** `import 'altcha'`（另有 `altcha/i18n/zh-cn`、`altcha/i18n/en`、`altcha/themes/cupcake.css`），因此 `<altcha-widget>` 的定义随主 chunk 一起打包，不需要额外 `<script>`，也天然落在预缓存里。代价是它对**离线**只有一半意义：断网时壳子能渲染、组件能定义，但挑战地址 `apiUrl('/api/auth/captcha')` 走网络，拿不到挑战就等于验证永远过不去。所以 PWA 离线能力对「登录/注册/反馈/举报」这几条带校验的路径没有帮助。
- **Argon2id 求解器是一个独立的 worker chunk**：紧接着的一行 `import Argon2idWorker from 'altcha/workers/argon2id?worker'` 加 `globalThis.$altcha.algorithms.set('Argon2id', …)` 把 hash-wasm 的 WASM 求解器注册进 widget。它由 Vite 的 worker 插件打包成单独文件，因为文件名带 hash 且扩展名是 `.js`，同样被 `globPatterns` 的 `**/*.js` 收进预缓存，所以「断网时 worker 拿不到」不是问题，问题仍在挑战接口。它不依赖 `crypto.subtle`，因此在**非 HTTPS 上下文**（例如内网 IP 直连）也能求解，这是选 Argon2id 而非 WebCrypto 实现的直接好处（后端侧见 ADR-026）。
- web component 依赖 `customElements.define` 与 Shadow DOM，这两项**不在探针列表里**。能过闸门却挂不出组件的环境，表现是「一块空白 + 提交时必定 `auth.captchaRequired`」。要给这类环境兜底，得补一条 `'customElements' in window && 'attachShadow' in Element.prototype` 的探测，否则这是一个隐式的兼容门槛。
- `public/altcha.js`（174 KB）是「脚本直连」时代的遗留副本，`src/` 与 `index.html` 都已不再引用它。但 `globPatterns` 里的 `**/*.js` 会把它一并收进预缓存。已核对构建产物 `dist/sw.js`：`{url:"altcha.js",revision:"bbcb1da0…"}`。也就是说每个访客首次访问就要多下 174 KB 死代码，而且每次发版都会因 `revision` 变化重新下载。删掉这个文件是零风险的净收益。

### matchMedia：三种写法，只有一种完整带清理

| 位置 | 写法 | 订阅与清理 |
| --- | --- | --- |
| `src/hooks/useMediaQuery.js` | `useState` 初值直接读 `window.matchMedia(query).matches`，`useEffect` 里订阅 `change` | 有，且优先 `removeEventListener`、回退 `removeListener` |
| `ThemeContext.getSystemTheme` | 一次性读 `(prefers-color-scheme: dark)` | 无需 |
| `ThemeContext` 的 `themeMode === 'system'` effect | `addEventListener('change')` 跟随系统主题 | 有清理，但**只调 `removeEventListener`，没有 `addListener` 回退** |
| `AdminLayout`、`BannerCarousel`、`EpisodeDetail`、`NavBar` | 直接 `window.matchMedia(...)` 一次性读取（断点、`prefers-reduced-motion`、`hover: none`、`display-mode: standalone`） | 无需，但**没有 `typeof` 守卫** |

三条值得记住的细节：

- `useMediaQuery` 的 `addListener` 回退是为 Safari 14 以下准备的（`MediaQueryList.addEventListener` 是 Safari 14 才补齐的）。仓库对外承诺 Safari 12+，而 `ThemeContext` 那处漏了这个回退，因此**Safari 13 上「跟随系统主题」只在首屏生效**，之后在系统里切换深浅色不会实时反映，只能刷新。
- `useMediaQuery` 的文档注释写「SSR 与首帧返回 false」，实现上 `useState` 初值就取了真实值，首帧即准确；注释比实现保守，不要据此设计「首帧闪一下」的兜底。它的消费者只有两个：`AdminResponsiveTable`（桌面表格 / 移动卡片切换）与 `EpisodeVersionHistory`。
- 直接调用的四处（`AdminLayout` 断点、`NavBar` 判断是否已安装为 PWA、`BannerCarousel` 的 reduced-motion、`EpisodeDetail` 的触摸判定）都没有 `typeof window.matchMedia === 'function'` 守卫。真实浏览器（包括 IE10 之后的所有版本）都有这个 API，所以线上不会炸；但在 jsdom 之类没有实现 `matchMedia` 的环境里会直接抛错，写测试或做 SSR 时必须补 mock。

## 改动清单

| 你要改的东西 | 必须同步的位置 |
| --- | --- |
| 新增需要离线可读的 GET 接口 | `vite.config.js` 的 `workbox.runtimeCaching`（当前为空、刻意不缓存）；恢复任何条目都要连同登出清理 `clearClientData` 一起评估，且不得缓存鉴权接口 |
| 调整 `uploads` 行为 | 上传路径改名/加指纹仍推荐（URL 唯一性好习惯）；SW 不再缓存，图片永远走网络 |
| 改 manifest 字段（名称/图标/主题色/启动参数） | 只能改 `vite.config.js` 的 `VitePWA({ manifest })` 并重新构建。运行时动态 manifest 端点已不被前端消费；meta 层（theme-color/名称/图标）仍由站点设置运行时覆盖 |
| 实现 `shortcuts` / `share_target` | `Home` 需要新增 `tab`/`action`/分享参数分支，否则 manifest 里的声明永远无效 |
| 改安装提示行为 | `src/main.jsx` 的事件桥（全局变量 + `pwa-install-available`）、`InstallPrompt`、`Settings` 里同名的 `pwa-install-dismissed` 键；`NavBar` 里那份监听是死代码，改不改都不生效 |
| 新增离线写操作 | `offlineQueue` 的去重键与丢弃策略（见上文"硬性要求"）；给用户一个"待同步"提示，因为当前没有任何 UI 或重放入口 |
| 提高/降低浏览器支持范围 | `BrowserCompat.checkCompatibility`、`index.html` 的 `I18N`、`locales` 的 `browserCompat.*` 三处 |
| 新增运行时 API | `polyfills.js` 与 `checkCompatibility` 的特性探测要一起评估 |
| 新增依赖自定义元素/媒体查询的组件 | 自定义元素要不要给 `BrowserCompat` 补 `customElements`/`attachShadow` 探针；一次性读媒体查询可以直接 `window.matchMedia`，需要跟随变化的必须走 `useMediaQuery`（只有它带完整清理与旧 API 回退） |
| 验证以上任何一项 | 只能 `npm run build && npm run preview`：dev 环境没有 SW、没有 manifest 注入（`devOptions.enabled: false`），`beforeinstallprompt` 也不会触发 |

仓库没有自动化测试，PWA 与兼容闸门的改动只能靠构建 + 真机冒烟；质量门禁与冒烟清单见[构建、配置与部署](../operations/build-and-release.md)。

## 相关页面

- [启动链路与 Provider](../architecture/boot-and-providers.md)：`index.html` 两段内联脚本、`main.jsx` 的模块级副作用、Provider 与 `BrowserCompat` 的位置。
- [状态与持久化](../architecture/state-and-persistence.md)：`offline_queue`、`browserCompat_bypass_*`、`_icp` 等 localStorage 键的全表与归属。
- [构建、配置与部署](../operations/build-and-release.md)：构建期 manifest（现在唯一的一套）、`sw.js` 的缓存头要求、图标生成脚本。
- [站点设置与公告](site-settings-and-announcements.md)：`pwaName`/`pwaIcon512` 等字段的保存链路与 `settings` JSON 结构。
- [通知投递：SSE、轮询与 Web Push](notifications.md)：未读数写入 PWA 角标（`setAppBadge`）的那条链路。
- [内容目录与剧集详情](content-catalog.md)：离线评分的入队现场与 `POST /api/ratings` 的响应处理。
- [HTTP 与会话](../architecture/http-and-session.md)：401/419 刷新流程，决定了"登录已过期"提示何时可见。
- [后端契约地图](../integrations/backend-api-map.md)：站点内容多路复用的端点清单（动态 manifest 端点仍登记但前端不再消费）。
