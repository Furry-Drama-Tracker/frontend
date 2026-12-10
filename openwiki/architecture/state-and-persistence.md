---
type: architecture
title: 状态管理与浏览器持久化契约
description: 四个 React Context（Theme/I18n/SiteSettings/Auth）的状态所有权与生命周期，localStorage 与 sessionStorage 中各个键的写入、过期与清理时机（含站点版本偏好 homeLayout），以及无全局状态库时依赖 window 自定义事件完成跨组件同步的机制。
tags: [react-context, client-state, localstorage, persistence, custom-events]
sources:
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-1fe4306a261748bda5b78973
    resource: repo://src/App.jsx
  - id: openwiki-source-34e81a228d138b9ac2735fbb
    resource: repo://src/boot.js
  - id: openwiki-source-11c92b2033df029713925335
    resource: repo://src/components/AdminLayout.jsx
  - id: openwiki-source-c4a2ade1820d6e35c826fcde
    resource: repo://src/components/AdminSiteContent.jsx
  - id: openwiki-source-d27eefb45eb714b85112e9ac
    resource: repo://src/components/AnnouncementBanner.jsx
  - id: openwiki-source-008b4202ec8785335b2d2033
    resource: repo://src/components/AnnouncementPopup.jsx
  - id: openwiki-source-0509c6ce7b137b179b6d51eb
    resource: repo://src/components/BrowserCompat.jsx
  - id: openwiki-source-8e2cf47532f4659008db992a
    resource: repo://src/components/EpisodeDetail.jsx
  - id: openwiki-source-bb203f24d99963d576a92fc5
    resource: repo://src/components/EpisodeSearch.jsx
  - id: openwiki-source-4fe1d4794a529775b2f37ec1
    resource: repo://src/components/Home.jsx
  - id: openwiki-source-f9734547844d49639091dec3
    resource: repo://src/components/InstallPrompt.jsx
  - id: openwiki-source-bc5251d12339f1f57c9d933f
    resource: repo://src/components/ResetPassword.jsx
  - id: openwiki-source-63f6bd59d6aed8576d7c212a
    resource: repo://src/components/Settings.jsx
  - id: openwiki-source-7e928ce9bc440cb586b778ee
    resource: repo://src/components/ThemeColorPicker.jsx
  - id: openwiki-source-3613a5a0b10b3bb26c6d63a8
    resource: repo://src/components/ThemeWorkshop.jsx
  - id: openwiki-source-9793b3dd98a0e62ec68a07c3
    resource: repo://src/contexts/AuthContext.jsx
  - id: openwiki-source-7898acfb0042c03f592a292f
    resource: repo://src/contexts/I18nContext.jsx
  - id: openwiki-source-52f73cb87517cf05f876b0b4
    resource: repo://src/contexts/SiteSettingsContext.jsx
  - id: openwiki-source-a179f998ae5318f35e50729c
    resource: repo://src/contexts/ThemeContext.jsx
  - id: openwiki-source-a544d9175c9e4aab37a117b0
    resource: repo://src/hooks/usePushNotifications.js
  - id: openwiki-source-7b0e677762ecd65be8cb58ff
    resource: repo://src/siteVersion.js
  - id: openwiki-source-37ca2d167bb7e856d4f1a11c
    resource: repo://src/utils/axiosConfig.js
  - id: openwiki-source-0772ae522304487a6af3bee6
    resource: repo://src/utils/clearClientData.js
  - id: openwiki-source-091078cd4f585582a9efba7a
    resource: repo://src/utils/offlineQueue.js
  - id: openwiki-source-56ece19ff58ff888bdcfad24
    resource: repo://src/utils/refineDataProvider.js
  - id: openwiki-source-a40ec8eba1327ab0c96f271f
    resource: repo://src/utils/translationCache.js
generated: { by: "workbuddy", at: "2026-12-09T18:11:17.720Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-09T18:11:17.720Z
---

# 状态管理与浏览器持久化契约

前端**没有引入任何全局状态库**：`package.json` 里只有 `react`/`react-dom`/`react-router-dom`/`axios` 等运行时依赖，没有 Redux/Zustand/Jotai/MobX，也没有任何订阅式 store。全局状态只由 `src/App.jsx` 那棵 Provider 树上的四个 Context 持有（原第五个 IconContext 已随自研图标引擎移除而删除），其余跨组件通信用两种更原始的手段：`localStorage` / `sessionStorage` 键，以及 `window.dispatchEvent(new CustomEvent(...))`。启动顺序本身见[启动链与全局 Provider 树](./boot-and-providers.md)，认证与会话的 HTTP 细节见[HTTP 层、CSRF 与双 Token 刷新](./http-and-session.md)；本页只回答三个问题：**状态归谁、落在哪个键上、什么时候被写/被清**。

```mermaid
flowchart TD
  T["ThemeContext"] --> K1["localStorage theme / accent_color"]
  I["I18nContext"] --> K2["localStorage lang"]
  A["AuthContext"] --> K3["localStorage user"]
  S["SiteSettingsContext"] --> K4["localStorage site_settings_cache"]
  AX["axiosConfig 拦截器"] --> K3
  AX -->|"auth:token-refreshed / auth:session-expired / auth:force-email-change"| A
  AX -->|"api-error"| AC["AppContent 错误浮层（10 秒，可复制）"]
  MJ["main.jsx"] -->|"pwa-install-available"| IP["InstallPrompt"]
  NA["navigator online / offline"] --> A
  NA --> OI["OfflineIndicator"]
  K3 -->|"冷启动读取后复核"| A
```

图中每个箭头都是一次写入或一次事件派发：Context 拥有自己的存储键，`axiosConfig`、主题应用动作、`main.jsx` 与浏览器原生事件都是**不持有 React state 的第二写者**，只能靠「写键 + 广播事件」让 Context 跟上。

该图刻画状态所有权与跨组件同步通道：Context 与 storage 键一一归属，非 React 来源只能靠事件把变化送回 React。

## 四个 Context 的职责与持久化归属

| Context | 持有的状态 | 暴露 API | 主要消费者 | 自己拥有的存储键 |
| --- | --- | --- | --- | --- |
| `ThemeContext` | `theme`（解析后的 `dark`/`light`）、`themeMode`（`dark`/`light`/`system`）、`accentColor` | `setThemeModeTo`、`setAccentColor`、`presetColors` | `Settings`、`ThemeColorPicker`、`ThemeWorkshop`（三者都是写方）；颜色只通过 CSS 变量被全站读 | `theme`、`accent_color` |
| `I18nContext` | `lang`（`zh`/`en`）、`t`、`switchLang`、`locale`、`supportedLanguages` | `t(key, params)`、`switchLang` | 几乎每个组件、两个 class 错误边界的 `static contextType`、`BrowserCompat` | `lang` |
| `SiteSettingsContext` | `settings`（站点运行时配置对象）、`loading` | `refreshSettings` | `AppContent`（标题/favicon/manifest/meta）、`NavBar`、`Home`、`EpisodeDetail`、`CreatorPage`、`AdminSiteContent` | `site_settings_cache`（30 分钟 TTL） |
| `AuthContext` | `user`、`initializing` | `login`、`logout`、`updateUser`、`getAuthHeaders` | `AppContent`、`NavBar`、`useNotifications`、十余个页面组件 | `user`、并经 `offlineQueue` 间接拥有 `offline_queue` |

这张表同时是「新增共享状态该放哪」的判据：属于外观的进 Theme，属于文案的进 I18n，属于站点级配置的进 SiteSettings，属于当前登录身份的进 Auth。原第五个 `IconContext`（图标映射 + 主题图标覆盖）已随自研图标引擎（ac3e6c8）整体删除：UI 图标现在是 Font Awesome / Simple Icons 的编译期组件导入，不再有运行时图标映射状态。

## AuthContext：服务端会话的本地快照

`AuthContext` 的名字容易让人以为它管登录态真相，实际上**真相在 httpOnly cookie 与服务端**，前端只有一份快照。三种登录入口最终都收敛到同一个 `login(user)`：密码 + 2FA（`Login`）、Passkey（`Login`）、QQ 互联（`QQCallback` 用回调接口返回的 body 调 `login(res.data)`），所以快照形态不因登录方式而异。

**冷启动不会用快照渲染。** `localStorage.user` 只在启动 effect 里被读出、`JSON.parse` 校验一次格式，然后 `initAuth()` 被调用；注意它接收的 `storedUser` 参数在函数体里根本没有被使用。真正的流程是：`fetchCsrfToken()` → `GET /api/auth/me`（带 `skipRedirect: true`、`_t: Date.now()` 破缓存、`AbortController`）→ 用响应覆盖 `user` 并重写快照 → 再串行 `POST /api/user-sessions/create`（上报 `screen.width/height` 与 `navigator.language`，失败 1 秒后重试一次）。`initializing` 直到 `me` 结束才置假，而 `AppContent` 在 `initializing` 为真时只渲染加载文案，所以**冷启动的可见结果完全取决于 `/api/auth/me`，与快照内容无关**。

快照的字段是**刻意收窄的七个字段**：`_id`、`uid`（数字用户锚，2026-11 用户系统重构新增）、`accountId`、`username`、`isEmailVerified`、`role`、`avatar`（外加 `role` 兜底 `user`、`avatar` 兜底空串）。这意味着 `updateUser()` 传入的 `backgroundPrefs`、`emailNotificationPrefs`、`email` 等字段只活在 React state 里，不进快照，刷新后由 `/api/auth/me` 重新带回。唯一例外是 `axiosConfig` 在 token 刷新成功时会把 `me` 风格的对象合并写回 `user` 键，但白名单同样收窄（补写 `forceEmailChange`，不写 `email` 与 `avatar`），因此该键的实际 schema 由两个写者共同决定，读方不要假设字段齐全：依赖 `user.email` 的 UI 必须改走服务端校验或重新拉取。

**读方几乎都把它当布尔量用。** `EpisodeDetail`、`Profile`、`UpdateCalendar` 读 `localStorage.getItem('user')` 只为判断「有没有会话」再发请求（真正的用户数据来自 Context 或 API），`axiosConfig` 则把它当合并基底。这是它可以只存七个字段的前提。

**清理点有四个**：登出（`POST /api/auth/logout` 后无论成败都清）、`GET /api/auth/me` 失败、`401` 刷新失败与 `419` 刷新失败（两段响应拦截器各自 `removeItem('user')` 并派发 `auth:session-expired`）、以及快照 JSON 解析失败（此时直接 `initializing = false`，连 `me` 都不发）。**429 是明确的例外**：`/api/auth/me` 被限流时会话可能完全有效，`AuthContext.initAuth` 不改快照、不清键，而是把已有 `storedUser` 回填到 `user`（损坏则维持未登录）后直接返回（FDT-05）；刷新被限流时 `axiosConfig` 同样保留登录态。**登出经 `src/utils/clearClientData.js` 清理**：删除 `user` 与 `offline_queue` 两个键并删除**全部** Cache Storage 条目（对 localStorage/Cache Storage 不可用静默容忍），前台 `AuthContext.logout` 与后台 `AdminLayout.handleLogout` 共用这一个工具；而 `site_settings_cache`、`translation_cache_v2`、`search_history`、`home_scroll_pos`、`push-notifications-enabled` 仍跨账号保留，登出依然不是「重置浏览器状态」。配合 Service Worker 侧已清空的 `runtimeCaching`（不再缓存 `/api/` 响应），登出清理现在能覆盖绝大多数用户私有数据残留。

**运行期有三个定时/事件驱动行为**：登录后每 5 分钟一次 `POST /api/user-sessions/heartbeat`（`document.visibilityState === 'hidden'` 时跳过，失败静默）；`visibilitychange` 回到前台时重发 `GET /api/auth/me` 与 `fetchCsrfToken()`（防止长时间挂起后 CSRF cookie 过期导致后续写请求 403）；`online` 时动态 `import('../utils/offlineQueue')` 并 `processOfflineQueue(axios)`。

**Context 也消费三件事**：`auth:session-expired`（仅当 `detail.type === 'user'` 才 `setUser(null)`）、`auth:force-email-change`（把 `forceEmailChange: true` 合并进当前 `user`，从而让 `AppContent` 渲染强制改邮箱弹窗）、`auth:token-refreshed`（用 `detail.user` 覆盖/合并当前 `user`）。这三条都来自 `axiosConfig` 的拦截器，详见[HTTP 层、CSRF 与双 Token 刷新](./http-and-session.md)。

## ThemeContext：两态一色，写的是 mode 不是结果

`theme` 与 `themeMode` 是两个不同的东西，混淆它们是改这块时最常见的错误：

- `theme` 是**渲染用的解析结果**，只有 `dark` / `light`，由它决定 `document.documentElement` 上整套 CSS 变量与 `data-theme` 属性；未自定义 accent 时，新版前台（`appleGlass` 开启）使用主题相关的默认强调色（`dark` 为 `#71b5ff`、`light` 为 `#0066cc`），否则回退 `#6366f1`；
- `themeMode` 是**用户意图**，可以是 `dark` / `light` / `system`，**只有它**被写进 `localStorage.theme`；
- 两者都从同一个 `localStorage.theme` 键初始化：`theme` 遇到 `system`（或任何非法值）就按 `matchMedia('(prefers-color-scheme: dark)')` 求值，`themeMode` 遇到非法值就回退 `system`。

```mermaid
stateDiagram-v2
  [*] --> Resolve: 读取 localStorage.theme
  Resolve --> System: 值为 system 或缺失或非法
  Resolve --> Dark: 值为 dark
  Resolve --> Light: 值为 light
  System --> Dark: prefers-color-scheme 为 dark
  System --> Light: prefers-color-scheme 为 light
  Dark --> Light: setThemeModeTo light
  Light --> Dark: setThemeModeTo dark
  Dark --> System: setThemeModeTo system
```

该图刻画 `themeMode`（用户意图）到 `theme`（解析结果）的映射：只有 `setThemeModeTo` 会同时更新两者并落盘。

**样式写入是两级覆盖。** 第一个 effect 把 `themes[theme]` 里上百个 token 逐条 `setProperty` 到 `documentElement`；第二个 effect 再调用 `applyAccentColor(accentColor, theme)`，用 `generateColorShades()` 派生出的 `primary/primaryLight/primaryHover/primaryBg/...` 覆盖其中十几个 token，并按 dark/light 使用不同透明度，2026 增强 token（`--glow-primary`、`--mesh-color-*`、`--border-gradient-primary` 等）也在这里跟随 accent 重算。除颜色本身，accent 还派生 `--primary-rgb`（供 CSS 写 `rgba(var(--primary-rgb), a)`）、`--btn-gradient-hover`，以及用 `getOnPrimaryColor()` 按 WCAG 相对亮度自动选出的 `--on-primary` / `--primary-foreground` / `--btn-text`（主题色上放黑字还是白字）。所以**改 token 表不会影响 accent 相关变量**，要改必须两处一起改。

ThemeContext 另外导出三个纯函数供 UI 复用：`relativeLuminance(hex)`、`contrastRatio(a, b)`、`getAccentContrastWarning(hex, theme)`（对比度低于 3:1 时返回 `light`/`dark` 告警标记）。它们不写任何存储，只是读取 accent 与当前主题后返回判定，供 `ThemeColorPicker` 在用户选色时即席提示。

**输入校验与兜底**：`accent_color` 只在匹配 `^#[0-9a-fA-F]{6}$` 时被采用（初值不匹配则回退 `#6366f1`），`setAccentColor` 对非法值直接 return 且不写盘；`setThemeModeTo` 只接受三个白名单值，同样非法即 return。

**`system` 模式的监听只在 `themeMode === 'system'` 期间挂载** `matchMedia` 的 `change`，切到显式 `dark`/`light` 会解绑；这就是手动选择后系统主题变化不再影响页面的原因。

**没有清理钩子**：主题与 accent 是「这台设备的偏好」，登出、会话过期都不重置；也没有 `storage` 事件监听，多标签页不会自动同步（切换语言走整页 reload 是唯一的「同步」）。

## I18nContext：写键 + 整页 reload 是刻意设计

`lang` 的解析优先级是 `localStorage.lang`（只接受 `zh`/`en`，且必须存在于 `translations` 表）→ `navigator.language` 前两位 → `zh`。`t(key, params)` 按 `.` 拆路径查当前语言，缺失则回退 `zh`，再缺失返回 key 本身，支持 `{name}` 形式插值。

**`switchLang` 不更新 state，而是写 `localStorage.lang` 后 `window.location.reload()`。** 这不是省事：`index.html` head 里的同步内联脚本会在任何打包产物下载前读 `lang` 并把 `documentElement.lang` 与两处 meta 写成完整 locale，浏览器翻译/拼写检查/无障碍在首帧就完成语言判定；如果只在 React 里 `setState`，浏览器早已按旧语言做完初始判定。同理，旧浏览器遮罩里的语言切换按钮（`window.__switchCompatLang`）也是先写 `lang` 再重绘。

**effect 的副作用面**：每次 `lang` 变化写回 `localStorage.lang`，并同步四样东西：`document.documentElement.lang`、`meta[property="og:locale"]`、`meta[http-equiv="content-language"]`、`meta[name="language"]`（缺失则动态创建）。这些 meta 是给社交平台抓取与浏览器翻译用的，不是给 React 用的。

**HMR 例外**：`I18nContext` 对象优先复用 `import.meta.hot.data.I18nContext`，避免热更新时新旧 context 不匹配导致 `useContext` 拿到 `undefined`；这也是该文件没有 default export 的原因。

## SiteSettingsContext：一份带 TTL 的只读缓存

存储契约很小：键 `site_settings_cache`，值 `{ data, timestamp }`，TTL 30 分钟。

- **写**：每次 `GET /api/site-content/settings` 成功且 `res.data.content` 可解析时写入整份配置。
- **读**：`loadCachedSettings()` 命中且未过期则返回 `data`；**已过期则顺手 `removeItem` 并返回 `null`**；解析异常也只返回 `null`（不删键）。
- **不短路网络**：Provider 的挂载 effect 无论有无缓存都会 `fetchSettings()`（`if/else` 两个分支内容相同），缓存只让 `loading` 初值为假、让首帧就能渲染站点名，**正确性始终来自网络**。`fetchedRef` 保证一次挂载只拉一次。
- **刷新入口**：`refreshSettings()` 把 `fetchedRef` 复位、`loading` 置真后再拉一次，目前唯一调用方是 `AdminSiteContent` 保存站点内容之后。
- `loadCachedSettings()` 写在 Provider 函数体里，因此每次渲染都会读一次键（过期时顺带删除），但只有首次 `useState` 采用其结果。

`useSiteSettings()` 在 Provider 之外被调用时不会抛错，而是返回 `{ settings: null, loading: true, refreshSettings: noop }`；这与其他四个 Context 的「越界即抛」风格不同，改消费方时不要依赖抛错来发现位置错误。

## 存储键总表

### localStorage：全局/基础设施键

| 键 | 归属模块 | 写入时机 | 读取方 | 清理与过期 |
| --- | --- | --- | --- | --- |
| `user` | `AuthContext`、`axiosConfig` | 登录成功、`GET /api/auth/me` 成功、`updateUser`、token 刷新成功、`403 + forceEmailChange` 打标 | `AuthContext` 冷启动、`axiosConfig`（合并基底）、`EpisodeDetail`、`Profile`、`UpdateCalendar`（后三者只判断存在性） | 登出（经 `clearClientData`）、`me` 失败、JSON 解析失败、`401`/`419` 刷新失败时 `removeItem` |
| `lang` | `I18nContext`、`index.html` 内联脚本 | `lang` effect 每次执行、`switchLang`、旧浏览器遮罩的语言按钮 | `I18nContext` 初值、`index.html` 早期语言脚本与遮罩 | 从不清理，仅被覆盖 |
| `homeLayout` | `src/siteVersion.js` | `switchVersion(next)` 在用户切换 classic/modern 时写入 | `boot.js` 的 `versionFor(path)`（`/admin` 强制 classic，否则读此键，缺省/异常为 `modern`） | 从不清理；写入后整页 reload；跨标签页切换不会重载本标签页（`AppContent.publicVersion` 只读一次） |
| `theme` | `ThemeContext` | `setThemeModeTo`（存 `dark`/`light`/`system`，**不存解析结果**） | `ThemeContext` 两处初值 | 从不清理，仅被覆盖 |
| `accent_color` | `ThemeContext` | `setAccentColor`（仅 `#rrggbb`） | `ThemeContext` 初值 | 非法值不写；已存在的非法值回退默认色但**不删除** |
| `site_settings_cache` | `SiteSettingsContext` | 每次站点配置拉取成功 | `SiteSettingsContext` 挂载时 | TTL 30 分钟，读取时过期即 `removeItem` |
| `offline_queue` | `utils/offlineQueue.js`、`clearClientData` | `addToOfflineQueue`（`EpisodeDetail` 在离线且评分失败时入队）、`processOfflineQueue` 回写失败项 | `getOfflineQueue`/`processOfflineQueue`（由 `AuthContext` 的 `online` 监听触发） | 条目 24 小时过期并被过滤；同 `method+url+data` 去重；单个动作重试超过 3 次被丢弃；登出时随 `clearClientData` 整键删除；`clearOfflineQueue()` 已导出但**无调用方** |
| `push-notifications-enabled` | `hooks/usePushNotifications.js` | 订阅成功写 `'true'`、退订成功写 `'false'` | 同一 hook 挂载时作为 `subscribed` 初值（仅当后端返回 VAPID 公钥、判定支持推送后才读取；`NavBar`、`Settings` 各持一个实例） | 从不清理；它只是本地镜像，与浏览器 `PushManager`/服务端订阅状态可能不一致 |
| `browserCompat_bypass_<hash>` | `BrowserCompat` | 「继续访问」1 分钟后反馈选择「使用正常」时写 `'ok'` | `BrowserCompat` 挂载时 | 从不清理；`<hash>` 是 `navigator.userAgent` 的 32 位哈希，**与用户无关**，同浏览器所有账号共享 |
| `_icp` | `index.html` 遮罩、`BrowserCompat` | 取到 ICP 备案号时 | `index.html` 遮罩渲染、`BrowserCompat` 的 API 失败回退 | 从不清理；仅用于旧浏览器遮罩与兜底显示 |
| `translation_cache_v2` + `translation_cache_ttl_v2` | `utils/translationCache.js` | `setCache`（`/api/translate` 成功）后 500ms 防抖落盘 | 模块初始化时载入内存字典 | 单条 TTL 24 小时（按 `ttl` 表逐条过滤）；超过 2000 条按插入顺序淘汰；模块初始化时**主动删除**旧版 `translation_cache` / `translation_cache_ttl` |
| `search_history` | `EpisodeSearch` | 每次搜索提交 | 同一组件 | 最多 10 条，超出截断；`clearHistory()` 显式 `removeItem` |
| `fdt_dismissed_banners` | `AnnouncementBanner` | 用户关闭横幅 | 同一组件 | 只保留最近 50 个 id |
| `fdt_dismissed_announcements` | `AnnouncementPopup` | 用户关闭公告弹窗 | 同一组件 | 只保留最近 50 个 id |
| `pwa-install-dismissed` | `InstallPrompt`、`Settings` | 勾选「不再提醒」后关闭时写 `'true'` | `InstallPrompt`（挂载即退出）、`Settings`（开关初值） | `Settings` 重新打开提醒时 `removeItem` |

### sessionStorage

| 键 | 归属模块 | 写入时机 | 读取方 | 清理与过期 |
| --- | --- | --- | --- | --- |
| `home_scroll_pos` | `Home` | `scroll` 事件 100ms 防抖后写 `window.scrollY` | `Home` 在列表加载完成后恢复一次 | 从不显式清理，随标签页会话消失；只在首次加载后恢复一次（`scrollRestoredRef` 守卫） |
| `qq_oauth_state` | `QQLoginButton`、`QQCallback` | 点击 QQ 登录、拿到 `authUrl` 后写入其中的 `state`（解析失败则删除该键） | `QQCallback` 在换取会话前与回跳 `state` 比对 | 回调页读取后立即 `removeItem`；它必须跨整页跳转存活，因此不能放进任何会被 `clearClientData` 或路由切换清掉的位置 |

**存储层面没有 token。** 认证凭据只存在于 httpOnly cookie，`Login`/`ResetPassword`/`VerifyEmailChange` 里的 `token` 全部来自 URL query。`AGENTS.md` 里「token in `localStorage`」的说法与源码不符，不要据此新增 `localStorage.token` 写入。`sessionStorage.qq_oauth_state` 也不是凭据，只是一次性 CSRF 对照值：它放在 `sessionStorage` 的唯一理由是必须熬过 QQ 授权的那次整页跳转，同时又不该在关掉标签页后继续存在。

## 跨组件同步：window 事件总线

因为没有全局 store，**非 React 来源的状态变化必须靠事件广播**。下表是当前全部通道，任何一条改动都同时影响派发方与监听方。

| 事件 | 派发方 | 监听方与行为 | 载荷/备注 |
| --- | --- | --- | --- |
| `auth:token-refreshed` | `axiosConfig` 两段响应拦截器（刷新成功） | `AuthContext` 合并 `user` | `detail.user` 为合并后的快照 |
| `auth:session-expired` | `axiosConfig`（`401` 与 `419` 刷新失败） | `AuthContext`（`detail.type === 'user'` 时置空 `user`）、`OfflineIndicator`（3 秒会话过期横幅） | `detail.type` 必须存在，否则 `AuthContext` 不处理 |
| `auth:force-email-change` | `axiosConfig`（`403` 且 body 带 `forceEmailChange`） | `AuthContext` 打标 → `AppContent` 渲染强制改邮箱弹窗 | 无 `detail` |
| `api-error` | `axiosConfig`（任何 `>= 500` 响应） | `AppContent` 右侧错误浮层：用 `errorMeta.formatErrorMessage` 拼成 `<错误码>: <文案> (<参考号>)`，10 秒后自动消失，带一键复制按钮 | `detail` 含 `status`、`message`、`code`、`ref`，本地文案场景用 `messageKey`；`419` 不会触发 |
| `pwa-install-available` | `main.jsx` 的 `beforeinstallprompt` 兜底捕获 | `InstallPrompt` 读取 `window.__pwaDeferredPrompt` 并显示提示 | 原生事件可能在 React 挂载前就触发，故配合全局变量两路兜底 |
| `online` / `offline`（原生） | 浏览器 | `OfflineIndicator`（横幅）、`AuthContext`（`online` 时冲刷离线队列） | — |
| `visibilitychange`（原生） | 浏览器 | `AuthContext` 回前台时重取 `me` 与 CSRF；心跳在后台跳过 | — |

**应用主题时的写入顺序是契约**，不是实现细节：`PUT /api/themes/selection` → 用响应的 `backgroundPrefs` 调 `updateUser()` 让壁纸立即生效 → 若响应带合法 `accentColor` 则 `setAccentColor()`（写 `accent_color`）。图标引擎删除后不再有随后的事件广播步骤；顺序颠倒会让 accent 覆盖掉刚拉回的壁纸态。

## 改键与删键的影响面

存储键没有 schema 版本号，也没有迁移层，改名/删除的唯一安全做法是**同时改完读写两侧并显式处理旧数据**：

1. **先查读取方**。上表的「读取方」列就是影响面清单；`user` 与 `lang` 还有 `index.html` 内联脚本这一层 React 之外的读者：只改 `src/` 会让旧浏览器遮罩和首帧语言判定读到空值（表现为遮罩文案语言错、`<html lang>` 与页面实际语言不一致）。
2. **决定旧键怎么处置**。仓库现有两种范式：`translationCache` 在模块初始化时主动 `removeItem` 旧键名（`translation_cache`、`translation_cache_ttl`）；`SiteSettingsContext` 用 TTL 让旧结构自然失效（过期即删）。若新格式与旧值不兼容且没有 TTL，就必须像前一种那样在读取前显式删除，否则 `JSON.parse` 后的形状错误会一路传到渲染层。
3. **明确登出语义**。当前登出经 `clearClientData` 清理 `user`、`offline_queue` 两个 localStorage 键与全部 Cache Storage 条目；除此之外的键（偏好、缓存、历史）不随登出清理。任何承载「用户隐私数据」的新键都必须自己加清理（加入 `clearClientData` 或在 `logout` 与两个刷新失败分支单独处理），否则会跨账号泄漏到下一个登录者。
4. **明确浏览器维度**。需要「按设备/浏览器记住」而**不是按账号**的键，参考 `browserCompat_bypass_<hash>` 的写法，把维度编进键名而不是值里；不要在共享键里混合多用户数据。
5. **确认是否需要跨标签页**。目前没有任何 `storage` 事件监听，新键不会自动跨标签页同步；若确实需要，要显式加 `storage` 监听或事件广播，并说明理由。

## 新增共享状态时的决策路径

按顺序回答，命中即停：

| 问题 | 是 | 否 |
| --- | --- | --- |
| 真相是否在服务端？ | 进对应 Context，用 `GET /api/auth/me` 这类接口在启动时复核，本地只留缓存/快照 | 继续 |
| 是否「当前登录用户」的属性？ | 进 `AuthContext`；若需随刷新保留，先决定是进快照还是靠 `me` 取回（默认后者） | 继续 |
| 是否站点级配置/文案/主题资源？ | 分别进 `SiteSettingsContext` / `I18nContext` / `ThemeContext` | 继续 |
| 是否仅一个组件自用（抽屉开合、草稿、历史记录）？ | 组件内 `useState` + 可选 storage 键，不进 Context | 继续 |
| 是否需要跨组件即时同步？ | 用 Context；若写方不在 React 树内（拦截器、`index.html`、Service Worker），再用 `window` 自定义事件广播 | 组件局部状态 |

**不要为了「顺手」引入全局 store。** 现有约定的收益是：状态所有权与 Provider 顺序一一对应（见[启动链与全局 Provider 树](./boot-and-providers.md)），任何状态都能追到唯一持有者；代价是没有跨标签页同步、没有中间件、没有 devtools 时间旅行。引入 store 会让「谁写 `localStorage`」变成不可枚举的问题，因此必须给出理由并同步改写本页的所有权表。

## 已知缺口与失败语义

- **多标签页不同步**：`theme` / `accent_color` / `lang` / `user` 在其它标签页都不会刷新；`lang` 只是靠 reload 让本页生效。站点版本偏好 `homeLayout` 也如此：另一标签页经 `switchVersion()` 切换后，本标签页的 `AppContent.publicVersion` 在文档首次渲染时只读一次，不会因此整页 reload 打断正在填的表单（但如果本页自身路由期望版本与 `data-site-version` 不一致，`needsReload` 仍会重载）。
- **`offline_queue` 不按用户隔离**：队列里只有 `method/url/data`，冲刷发生在任意一次 `online`。登出已经 `clearClientData` 清空队列，但登录期间切换账号（不经过登出）仍不清：若 A 用户离线评分后未登出而 B 用户在同一会话接管，队列会带着 B 的 cookie 重放，失败会走 `401` → 清快照 → 跳登录。
- **`clearOfflineQueue` 是死代码**：导出了但无人调用，队列的收缩完全依赖 24 小时 TTL 与 3 次重试上限。
- **`push-notifications-enabled` 会失真**：它只在 `subscribe`/`unsubscribe` 成功时更新，浏览器侧被系统设置撤销或服务端清理订阅后，本地仍显示已开启。
- **`user` 快照字段不完整**：`AuthContext` 收窄写（含 `uid` 与 `avatar`、不含 `email`/`forceEmailChange`），`axiosConfig` 刷新合并补写 `forceEmailChange`（不写 `uid`/`email`/`avatar`），两者对同一键的 schema 不一致；`email` 现在完全不入快照，依赖它的读取方必须改走服务端。
- **`site_settings_cache` 不随管理端改动作废**：只有 `AdminSiteContent` 自己调 `refreshSettings()`，其它标签页/其它管理员的缓存最多滞后 30 分钟。
- **`sessionStorage` 不在登出清理范围内**：`clearClientData` 只处理 `localStorage` 的两个键与全部 Cache Storage，所以 `home_scroll_pos` 与 `qq_oauth_state` 会活到标签页关闭；如果用户在 QQ 授权中途放弃并换账号登录，残留的 `qq_oauth_state` 只会在下一次 QQ 登录时被覆盖，不会造成越权（`state` 不匹配只会报错）。
- **无测试防护网**：`package.json` 只有 `dev/build/lint/preview/generate-icons`，没有测试运行器。状态契约的验证只能靠 `npm run lint` 加手动场景：登出后刷新（`user` 已清）、断网评分后恢复网络（队列冲刷）、切换 `system` 主题后改系统外观（`matchMedia` 生效）、清空 `site_settings_cache` 后首帧（站点名回退）、以及应用主题后壁纸是否立即生效（`backgroundPrefs` 是否同步进 `user`）。
