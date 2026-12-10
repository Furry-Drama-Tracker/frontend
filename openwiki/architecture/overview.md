---
type: architecture
title: 架构总览：浏览器侧分层与后端边界
description: 把兽剧前端 SPA 按职责切成启动脚本、入口副作用、全局 Provider、路由分区、领域组件、传输缓存六层，标注与 Furry-Drama-Tracker/backend 的 HTTP 契约边界、boot.js 的 modern/classic 双模块图，并解释无外部状态库、纯 CSS 变量、纯 JSX 的架构取舍。
tags: [architecture, spa-layering, backend-boundary, react-context, css-variables]
sources:
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-b60ceaf48fd6cd2af5937725
    resource: repo://esa.jsonc
  - id: openwiki-source-276795f6d5ad19adb078c64e
    resource: repo://eslint.config.js
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-1fe4306a261748bda5b78973
    resource: repo://src/App.jsx
  - id: openwiki-source-34e81a228d138b9ac2735fbb
    resource: repo://src/boot.js
  - id: openwiki-source-d0c941a46f54372af2fc3ea2
    resource: repo://src/components/AdminFeedback.jsx
  - id: openwiki-source-11c92b2033df029713925335
    resource: repo://src/components/AdminLayout.jsx
  - id: openwiki-source-9793b3dd98a0e62ec68a07c3
    resource: repo://src/contexts/AuthContext.jsx
  - id: openwiki-source-7898acfb0042c03f592a292f
    resource: repo://src/contexts/I18nContext.jsx
  - id: openwiki-source-52f73cb87517cf05f876b0b4
    resource: repo://src/contexts/SiteSettingsContext.jsx
  - id: openwiki-source-a179f998ae5318f35e50729c
    resource: repo://src/contexts/ThemeContext.jsx
  - id: openwiki-source-db9545db1db6a07d2bbbc612
    resource: repo://src/hooks/useEpisodes.js
  - id: openwiki-source-a86d1bac36bce13e7dd195ac
    resource: repo://src/hooks/useImageUpload.js
  - id: openwiki-source-8a340c1c334700f536c603ec
    resource: repo://src/hooks/useNotifications.js
  - id: openwiki-source-c2c0ea0f423d599c75fe6a63
    resource: repo://src/hooks/useTranslation.js
  - id: openwiki-source-7c8446b7383bfa65b6d9e1b7
    resource: repo://src/index.css
  - id: openwiki-source-6f6201efb098b41d8f54920f
    resource: repo://src/main.jsx
  - id: openwiki-source-7b0e677762ecd65be8cb58ff
    resource: repo://src/siteVersion.js
  - id: openwiki-source-1f1e9939b4dd090e1a4276f8
    resource: repo://src/styles/admin.css
  - id: openwiki-source-254119f695d9c1c6bc387805
    resource: repo://src/utils/adminApi.js
  - id: openwiki-source-397248f5d0f5e1b6d6a02a0d
    resource: repo://src/utils/apiBase.js
  - id: openwiki-source-da4b9cb7c816d661a449ffcf
    resource: repo://src/utils/apiEndpoints.js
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
  - id: openwiki-source-581dc5746c844c4ee0b781c7
    resource: repo://vite.config.js
generated: { by: "workbuddy", at: "2026-12-09T18:11:17.720Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-09T18:11:17.720Z
---

# 架构总览：浏览器侧分层与后端边界

这是一个纯浏览器侧 SPA：没有服务端渲染、没有路由级数据加载器、没有 BFF，仓库里除 `index.html`、`vite.config.js` 与静态资源外没有一行服务端代码。后端 [Furry-Drama-Tracker/backend](https://github.com/Furry-Drama-Tracker/backend)（Go + Gin，`README.md` 说明它是原 Express 后端的 drop-in 重写）是独立仓库，前端对它的全部认知收束为一条 HTTP 契约。因此任何一次改动要么落在浏览器侧的某一层内，要么就是在改这条契约，两者都不是「随手加个文件」。

阅读这份代码库时**不要按 `src/` 目录镜像理解**：`src/components` 下 92 个文件全部平铺（其中 28 个以 `Admin` 开头），它们在分层图上分属「通用 UI」「领域页面」「后台页面」三种职务；`src/utils` 里既有传输层（`axiosConfig.js`）也有端点注册表（`apiEndpoints.js`）与浏览器持久化（`offlineQueue.js`、`translationCache.js`）。按职责分层才是它们真正的组织方式。

## 浏览器侧分层

```mermaid
flowchart TD
  subgraph L0["L0 启动脚本 · index.html + src/boot.js"]
    S1["早期语言检测：写 html lang 与 language meta"]
    S2["ES5 兜底脚本：IE / 旧 Edge 遮罩，CSP meta 锁定资源白名单"]
    S3["boot.js：按路径与 localStorage.homeLayout 选 modern / classic，写 data-site-version，动态 import 对应入口"]
  end
  subgraph L1["L1 入口副作用 · src/main.jsx"]
    E1["react-19-adapter、polyfills、index.css、appleGlass.css 副作用导入"]
    E2["axiosConfig 副作用导入：全局 axios 单例与拦截器"]
    E3["altcha 注册与 Cupcake 主题、Service Worker、beforeinstallprompt、原生表单校验拦截"]
  end
  subgraph L2["L2 全局状态 · Provider 树"]
    G1["ThemeProvider 到 SiteSettingsProvider"]
    G2["AuthProvider"]
    G3["ErrorBoundary 到 BrowserCompat"]
  end
  subgraph L3["L3 路由与布局 · App.jsx"]
    R0["isAdminRoute 分流"]
    R1["公共分区：NavBar 加 container 加 Routes"]
    R2["后台分区：AdminLayout 加 Outlet 加 AdminGuard"]
  end
  subgraph L4["L4 领域组件与 hooks"]
    D1["平铺页面组件：Home / EpisodeDetail / Profile / SitePage"]
    D2["Admin 前缀后台组件"]
    D3["hooks：useNotifications / useEpisodes / useTranslation"]
  end
  subgraph L5["L5 传输与缓存"]
    T1["axios 单例加三段响应拦截器"]
    T2["apiEndpoints 注册表，adminApi 直通"]
    T3["localStorage 缓存、离线队列；SW 运行时缓存已清空"]
  end
  subgraph BE["后端边界 · Furry-Drama-Tracker/backend"]
    B1["/api 业务与认证"]
    B2["/api/notifications/stream SSE"]
    B3["/uploads 静态媒体"]
  end
  S1 --> S2 --> E1
  E1 --> E2 --> E3 --> G1
  G1 --> G2 --> G3 --> R0
  R0 --> R1
  R0 --> R2
  R1 --> D1
  R2 --> D2
  D1 --> D3
  D2 --> D3
  D3 --> T1
  D1 --> T2
  T1 --> B1
  D1 -- "img src 指向 /uploads" --> B3
  D3 --> B2
  T3 --> B1
```

图注：从 `index.html` 早期脚本到后端 HTTP 契约的六层职责链；箭头是依赖方向，右侧唯一跨出浏览器的边就是契约边界。

| 层 | 代表实现 | 职责 | 不该放进这一层的东西 |
| --- | --- | --- | --- |
| L0 启动脚本 | `index.html` 两段内联脚本、CSP meta、`src/boot.js` | 在打包产物下载前确定语言、拦住不兼容浏览器、锁定资源白名单，并选择 modern/classic 站点版本 | 业务逻辑、新的外链依赖 |
| L1 入口副作用 | `src/main.jsx` | react-19-adapter、polyfills、全局样式（含 `appleGlass.css`）、全局 axios 配置、Web Component 注册、SW 注册、文档级事件 | 依赖 React 状态的逻辑、按路由才需要的能力 |
| L2 全局状态 | `src/contexts/*` 四个 Context、`App.jsx` 的两个错误边界与 `BrowserCompat` | 跨路由共享的少量状态与文档级副作用（`document.title`、manifest、壁纸 CSS 变量） | 页面级状态、服务端列表数据 |
| L3 路由与布局 | `src/App.jsx` 的两张 `<Routes>`、`AdminLayout`、`AdminGuard`、`getRoutePageTitleKey` | 分区、懒加载边界、标题映射、体验层拦截 | 真正的授权判定 |
| L4 领域组件与 hooks | `src/components/*`、`src/hooks/*` | 业务 UI、交互、取数与组件内状态 | 全局副作用、直接改写主题之外的 DOM 全局样式 |
| L5 传输与缓存 | `axiosConfig.js`、`apiEndpoints.js`、`adminApi.js`、`offlineQueue.js`、`translationCache.js`、SW workbox 配置 | 一套凭据模型、端点地址、错误事件、离线与缓存策略 | 业务判断与界面文案 |
| 后端 | `Furry-Drama-Tracker/backend` | 认证授权、数据读写、文件存储、SSE 推送、动态 manifest 与 RSS | —— |

## L0–L1：启动与入口副作用

这两层是「React 挂载之前」的世界，细节集中在[启动链与全局 Provider 树](./boot-and-providers.md)，这里只保留与分层相关的判断：

- **为什么存在**：早期语言检测必须在浏览器做首次语言判定之前完成；`boot.js` 必须在 React 挂载前定好站点版本，否则两张模块图的 CSS preload 与 `AppContent` 的版本校验无从对齐；`axiosConfig` 必须在任何 Provider 的 effect 发请求之前注册拦截器；`altcha` 的 Web Component 必须早于懒加载路由注册。
- **不变量**：`src/main.jsx` 里 `import './utils/axiosConfig'` 是裸副作用导入，删掉或挪进懒加载 chunk 会同时失去 CSRF 注入、自动刷新与 401 跳转；`import 'altcha/themes/cupcake.css'` 也是入口级副作用：该样式表按 `[data-altcha-theme]` 容器选择器生效，所以 `CaptchaWidget` 用 `<div data-altcha-theme="cupcake">` 包裹 `<altcha-widget>`，主题选择器落在容器上（altcha v3 启动时会清空组件自身属性），把它挪进懒加载 chunk 会让登录页的人机校验瞬间失去主题配色；`index.html` 的 CSP meta 是前端唯一的运行期安全策略（`default-src 'self'` 兜底、逐项白名单、`base-uri 'self'` 与 `form-action 'self'` 收尾，并配套 `referrer=no-referrer` 与 `permissions-policy` meta），新增第三方脚本、接口或播放器域名必须同步改对应指令（`frame-src` 已含 B 站 `player.bilibili.com` 与手机端站内播放用的 `www.bilibili.com/blackboard/webplayer/mbplayer.html`），图片已由 `img-src` 的 `https:` 通配放开。

### 站点版本：两张并存的模块图

2026-12 起公共前台有 **modern / classic 两个版本**，这不是同一棵组件树换皮肤，而是 Vite 构建期生成的两张模块图。`src/boot.js` 在挂载前按路径与 `localStorage.homeLayout` 决定版本（`/admin` 强制 classic），写 `document.documentElement.dataset.siteVersion` 后动态 `import('./main.jsx')` 或 `import('./main.jsx?classic')`。`vite.config.js` 的 `classicGraph()` 插件对以 `?classic` 结尾的 importer 把相对 import 改写为带 `?classic` 后缀的模块 ID，并从 `classic/` 目录加载存在的分歧文件（`classic/index.css` 覆盖 `src/index.css`），未分歧的模块仍从 `src/` 复用但带独立 ID；这样两个入口各自得到独立的 CSS preload 列表。`AppContent` 读 `data-site-version`，版本与路由不一致时 `needsReload` 触发整页 reload，公共分支还渲染 classic/modern 切换按钮（`switchVersion()` 写 `homeLayout` 后 reload），且只在文档首次渲染时读取一次偏好以免跨标签页打断表单。详见[启动链与全局 Provider 树](./boot-and-providers.md)与[构建、配置与部署](../operations/build-and-release.md)。

## L2：全局状态只有四个 Context 加一组 window 事件

前台没有任何全局状态库：`package.json` 的运行时依赖除 `react`、`react-dom`、`react-router-dom`、`axios`、`altcha`、`qrcode` 与图标库（`@fortawesome/*`、`@icons-pack/react-simple-icons`、`simple-icons`）外，新增了 `@refinedev/core`（MIT，headless 用法）与其依赖 `@tanstack/react-query`，**它们只服务于后台数据层**：`<Refine>` 在 `AdminLayout` 内挂载，dataProvider/authProvider 复用全局 axios（`src/utils/refineDataProvider.js`、`src/utils/refineAuthProvider.js`），前台公共页面完全不接触 Refine。全局状态仍由 `App.jsx` 里嵌套的四个 Provider 承担：

| Context | 提供 | 数据来源与持久化 |
| --- | --- | --- |
| `ThemeContext` | `theme` / `themeMode` / `accentColor` / `setAccentColor` | `localStorage` 的 `theme`、`accent_color`，写入 `document.documentElement` 的 CSS 变量 |
| `I18nContext` | `lang` / `t` / `switchLang` | `localStorage.lang` + `src/locales/zh.js`、`en.js`；切换语言会整页 reload |
| `SiteSettingsContext` | 运行时站点配置（名称、Logo、PWA、favicon 等） | `GET /api/site-content/settings`，`localStorage.site_settings_cache` 缓存 30 分钟 |
| `AuthContext` | `user` / `initializing` / `login` / `logout` / `updateUser` | `GET /api/auth/me` 校验 httpOnly cookie 会话，`localStorage.user` 只是界面快照 |

UI 图标不再是运行时资源：原 `IconContext`/`IconProvider` 图标引擎（`/api/icons/*`、`sanitizeSvg`、主题图标槽）已整体删除，组件直接导入 Font Awesome 图标常量（`@fortawesome/free-solid-svg-icons` 等）与 Simple Icons 品牌组件（GitHub、Bilibili、YouTube、Niconico、X、微信、QQ、微博）在编译期绑定。

**跨层同步不走状态库，走 `window` 自定义事件。** 传输层（L5）无法 import React 状态，于是派发事件、由 Context 或 `AppContent` 订阅：`auth:session-expired`、`auth:token-refreshed`、`auth:force-email-change`、`api-error` 四个由拦截器派发，`pwa-install-available` 由业务侧派发（应用/取消主题后刷新图标的 `theme-selection-changed` 已随图标引擎删除）。`api-error` 的 `detail` 是 `{message, code, ref}`（或本地文案用的 `messageKey`），`AppContent` 收到后交给 `errorMeta` 拼成统一串，并以 10 秒自动消失、可一键复制的浮层呈现：事件的字段形状就是后端错误信封的形状，两者不能各改一半。这套事件的语义与消费方见[状态管理与浏览器持久化契约](./state-and-persistence.md)与 [HTTP 层、CSRF 与双 Token 刷新](./http-and-session.md)。

**服务端状态不属于这一层。** 列表、详情、通知这类数据由 L4 的组件与 hooks 自己持有（见下文），因此「全局状态」与「服务端数据」是两套互不相通的缓存，别在 Context 里塞业务列表。

## L3：一次路径判断劈出两套路由树

`AppContent` 在渲染路由之前先算 `isAdminRoute = location.pathname.startsWith('/admin')`，随后走两条互不相交的返回分支：

- **公共分区**：`skip-link`、`AnnouncementBanner`、`NavBar`（包在 `NavBarErrorBoundary` 里）、`div.container#main-content` 内的路由树，以及 `FooterBeian`、`FeedbackModal`、`ThemeColorPicker`、`OfflineIndicator`、`InstallPrompt`、`AnnouncementPopup`、强制改邮箱浮层与 `api-error` 提示条。
- **后台分区**：只有 `<Routes>`（`/admin` 入口组件 + `AdminLayout` 下的 `Outlet` 子路由）；不渲染 `NavBar`，也不渲染 `FooterBeian` 与前台浮层，外壳由 `AdminLayout` 自己提供（Arco `Layout` 顶栏、角色化侧栏、登出、心跳），样式来自它按需导入的 Arco 组件 CSS 与项目自有 `src/styles/admin.css`（基于 Arco token），并在挂载时给 `body` 加 `admin-light` 类锁定后台为固定浅色画布。后台登出与前台 `AuthContext.logout` 都统一调用新工具 `src/utils/clearClientData.js`：清除 `localStorage` 的 `user`/`offline_queue` 并删除全部 Cache Storage 条目，防止上一用户的追番、历史、通知与站点配置残留在共享设备上。

这带来三个直接后果，改路由时必须一并考虑：后台页面拿不到 `NavBar` 提供的任何上下文 UI；所有后台子路由都被 `AdminGuard` 逐条包裹（再叠加 `AdminLayout` 自身的 `/api/admin/verify`），即同一个校验会触发两次；两套树共享同一个全局 `ErrorBoundary`，没有后台专属边界：`src/components/AdminErrorBoundary.jsx` 虽然存在且被 `App.jsx` 同步导入，但从未挂载到任何路由上，属于未接线的遗留代码。

**懒加载边界是这一层的第二职责。** 同步导入的只有外壳与首屏：`NavBar`、`Modal`、`Home`、`EpisodeDetail`、`Login`、`Register`、`NotFound`、`BrowserCompat`、`AnnouncementBanner`、`AnnouncementPopup`、`OfflineIndicator`、`InstallPrompt`、`ForceEmailChange`、`Force2FASetup` 与未被使用的 `AdminErrorBoundary`（`FooterBeian`、`AdminGuard`、两个错误边界等则定义在 `App.jsx` 内部）；其余 48 个路由页面、弹窗与编辑器用 `React.lazy` + 单个 `<Suspense fallback={<LoadingFallback />}>` 切成独立 chunk（`App.jsx` 里 48 处 `lazy(() =>` 是这条边界的唯一清单），后台页面整体在首屏 bundle 之外。

**公共路由树里有一条与登录态无关的 OAuth 回落路径。** `/auth/qq/callback` 指向懒加载的 `QQCallback`，是 QQ 互联授权完成后浏览器整页跳回的落点（`?code=…&state=…`，用户取消时带 `error`）。它不套 `user ? … : <Navigate>`，因为此刻还没有会话：页面先校验 `sessionStorage.qq_oauth_state` 与回跳 `state` 是否一致（防 CSRF），再 `POST /api/auth/qq/callback` 换会话并 `login(data)`。这就是「新增路由要同时改 `getRoutePageTitleKey`」之外的第二个同步项：部署侧还必须把该地址登记为后端 `QQ_APPID` 配置里的 `redirect_uri`。

**页面标题依赖一张硬编码的路径映射。** `getRoutePageTitleKey(pathname)` 用前缀匹配把路径映射成 i18n key，再由 `AppContent` 的 effect 拼成 `${pageTitle} - ${siteName}` 写入 `document.title`。新增路由若不同步这个函数，标题会静默退化成站点名。分区、守卫与标题映射的完整规则见[路由分区与访问守卫](./routing-and-guards.md)。

## L4：领域组件平铺，取数逻辑在 hooks 里

`src/components` 是平铺的单文件组件目录（无 folder-per-component），命名前缀是唯一的分组手段：`Admin*` 一律是后台页面或后台外壳，其余按领域命名（`Home`、`EpisodeDetail`、`Profile`、`UpdateCalendar`、`CreatorPage`、`ThemeWorkshop`…），少数是跨领域原语（`Modal`、`ConfirmModal`、`CustomSelect`、`Skeleton`、`SearchInput`、`ImageUploader`、`PasswordToggle`，以及后来的 `EmptyState`、`AdminSearchInput`、`ScrollProgress`、`AdminResponsiveTable`、`QQLoginButton`）。后台专属样式在 `src/styles/admin.css`（基于 Arco token 的项目自有样式）；旧的 `src/admin-kit/`（「源力」专有 token）已整体删除，新后台 UI 一律用 Arco 组件实现，因此任何仍写着「后台样式来自 `admin-kit`」的旧描述都已失效。

**后台列表有第四种形态：桌面表格 / 移动卡片。** `AdminResponsiveTable` 用 `useMediaQuery('(max-width: 768px)')` 在 768px 处切换：宽屏直接透传给 Arco `Table`（`columns`/`data`/`rowKey`/`expandedRowRender` 等原样转发），窄屏则把每行渲染成 `.admin-mobile-card`，第一列作卡片标题、最后一列作操作行、其余列变成「标签 / 值」对，空值统一显示 `-`；列可以用 `mobile: 'title' | 'actions' | 'hidden'` 覆盖默认分派，加载态给 `.admin-mobile-loading` 的 `<Spin>`，空态优先用调用方传入的 `noDataElement`。目前 7 个后台页（`AdminEpisodes`、`AdminUsers`、`AdminCategories`、`AdminReview`、`AdminEpisodeTrash`、`AdminAuditLogs`、`AdminFriendLinks`）改用了它，样式在 `src/styles/admin.css` 的 `.admin-mobile-card*` 一组；其余后台页仍是裸 `Table`，所以后台的移动端体验目前并不统一。断点 768px 是 JS 常量与 CSS `@media` 的两处硬编码，改一处不会带动另一处。

**数据层分两套。** 前台仍是「取数 hooks」：`src/hooks` 里的 `useEpisodes`、`useCategories`、`useEpisodeForm`、`useImageUpload`、`useNotifications`、`useTranslation`、`usePushNotifications` 都是「用 `useState` 装数据 + 用 `axios`/`adminApi` 拉取」，写操作后的刷新是手写的（`useEpisodes` 成功后再调 `fetchEpisodes()`），组件之间不会自动共享数据。后台 15 个列表/CRUD 页已迁移到 Refine（`AdminEpisodes`、`AdminUsers`、`AdminCategories`、`AdminBanners`、`AdminReview`、`AdminEpisodeTrash`、`AdminReports`、`AdminFeedback`、`AdminAnnouncements`、`AdminAuditLogs`、`AdminFriendLinks`、`AdminSessions`、`AdminCreatorProfiles`、`AdminThemes`、`AdminThemeReview`）：`useTable`/`useList`/`useCreate`/`useUpdate`/`useDelete`/`useCustomMutation` 经 `@tanstack/react-query` 持有列表缓存，mutation 后靠 `refetch()`/失效同步；分页/筛选参数由 `refineDataProvider.js` 统一映射到后端各异的信封（详见[后台控制台](../systems/admin-console.md)）。其余 8 个后台页（Dashboard/统计/分析/API 用量/邮件设置/备份/我的主页/站点内容）保持手写。

**惯例与代价**：新页面通常「组件 + 路由 + `getRoutePageTitleKey` + 导航入口 + zh/en 文案」五处同改；纯展示组件允许内联 `style` 对象（仓库里大量存在），所以视觉一致性靠 CSS 变量与设计 token 而不是样式封装。

## L5：一个 axios 单例、一张端点注册表、两层浏览器缓存

- **唯一客户端**：`axiosConfig.js` 在模块顶层改写全局 axios 默认值（`baseURL = API_BASE_URL`（来自 `apiBase.js`：`VITE_API_BASE_URL` 或生产默认 `https://fdt-api.xiedada.net`）、`timeout = 15000`、`withCredentials = true`）并注册拦截器，全仓库没有 `axios.create()`。`adminApi.js` 只是对同一实例的转调，因此管理端与前台共享 CSRF 注入、401/419 刷新重试与 `api-error` 提示；给它单独建实例会立刻丢掉这一整套行为。
- **端点注册表**：`apiEndpoints.js` 以分组对象列出认证、会话、剧集、主题、壁纸、通知、管理、统计、翻译等路径（含 `:id` 风格的函数式端点；`ICONS` 分组与 `THEMES.UPLOAD_ICON`、`ADMIN.LOGIN` 已随图标引擎移除而删除）。`AUTH` 分组这一轮新增 QQ 互联三端点 `QQ_STATUS` / `QQ_START` / `QQ_CALLBACK`（`/api/auth/qq/{status,start,callback}`，后端未配置 `QQ_APPID`/`QQ_APPKEY` 时后两者返回 501）。它是导航索引而非唯一真源；仍有调用点内联字符串（如 `useTranslation` 的 `/api/translate`、`useNotifications` 的 `/api/auth/sse-ticket`、`useImageUpload` 的 `/api/episodes/upload`，以及 `axiosConfig` 里三处 `/api/auth/refresh`，刷新端点至今没有注册表条目），改动路径时要全仓搜索。
- **两层缓存**：(1) 应用层：`SiteSettingsContext` 的 30 分钟站点配置缓存、`translationCache` 的 `localStorage` 机器翻译缓存（上限 2000 条、24 小时 TTL）、`offlineQueue` 的离线写操作队列（24 小时、单动作最多重试 3 次）、`Home` 的 `sessionStorage` 滚动位置（`home_scroll_pos`）；(2) 浏览器层：`vite-plugin-pwa` 生成的 Service Worker，但 `workbox.runtimeCaching` 已被刻意清空：API 响应可能包含当前用户的追番、历史、通知状态甚至超管的站点配置，登出后 Cache Storage 不会被自动清理，会构成共享设备上的隐私泄露，因此不再缓存任何 `/api/` 或 `/uploads/` 响应，并以 `navigateFallbackDenylist` 排除这两个前缀；离线数据一律由应用层（localStorage/离线队列）承担，登出时由 `clearClientData` 兜底清空。
- **绕过 axios 的通道**：`EventSource`（通知流）、Altcha 挑战地址与个别原生 `fetch`（导出个人数据）不经过拦截器，必须自行处理 CSRF 与会话失效。既有做法是 SSE 先 `GET /api/auth/sse-ticket` 换一次性 ticket，再用 `new EventSource(apiUrl(API.NOTIFICATIONS.STREAM) + '?ticket=…')` 连接（URL 经 `apiUrl()` 补全为后端源站），失败后指数退避最多重连 5 次，并以 60 秒轮询 `unread-count` 兜底；`Login`/`Register` 的 Altcha 挑战地址同样经 `apiUrl('/api/auth/captcha')` 显式指向后端源站。QQ 登录则是唯一一条**整页离开 SPA** 的通道：`QQLoginButton` 先用 axios `GET /api/auth/qq/start` 取回 `authUrl` 并把其中的 `state` 存进 `sessionStorage.qq_oauth_state`，再 `window.location.assign(authUrl)` 跳到 QQ 授权域：这段跳转不经 axios、不受 CSP `connect-src` 约束，回跳后由 `QQCallback` 用 axios 完成换取；`state` 是跨页面存活的唯一凭据，任何清理 `sessionStorage` 的逻辑都可能把它清掉而导致回调页报「state 不一致」。

## 与 Furry-Drama-Tracker/backend 的契约边界

前端对后端只有一种依赖形式：**HTTP**。全部调用都是根相对路径 `GET/POST/PUT/DELETE /api/...`，静态媒体引用 `/uploads/...`，实时推送走 SSE，站点品牌与 RSS 由后端动态提供。

| 契约面 | 前端调用点 | 后端承担 |
| --- | --- | --- |
| JSON API `/api/*` | 组件与 hooks 里的 axios / `adminApi`，路径集中在 `apiEndpoints.js` | 认证授权、数据读写、校验、错误码 |
| CSRF | `axiosConfig` 预热 `GET /api/csrf-token`，非 GET 带 `X-XSRF-TOKEN`，并在响应体回传 `csrfToken` 时续期 | 签发与校验 token |
| 会话 | 凭据只在 httpOnly cookie；`localStorage.user` 是快照 | access / refresh cookie 与 `/api/auth/refresh`、`419`、`409` 语义 |
| SSE | `useNotifications`：ticket + `/api/notifications/stream` | 一次性 ticket 端点与事件流 |
| 静态媒体 | `<img>`、壁纸、头像直接引用 `/uploads/...`；上传走 multipart POST（`/api/episodes/upload`、`/api/wallpapers/personal`、`/api/site-content/upload`、`/api/users/avatar`） | 接收文件、落盘并返回 `/uploads/...` URL |
| 站点品牌与分发 | `AppContent` 运行时只更新 apple-touch-icon 与 theme-color 等 meta（manifest 不再改向，保持构建期同源 manifest）；`index.html` 声明 `__API_BASE_URL__/api/rss` 订阅链接 | RSS、`/api/site-content/settings` 与 `/api/site-content/about`；动态 manifest 端点仍存在但前端不再使用 |
| 第三方登录 | `QQLoginButton` 经 `GET /api/auth/qq/start` 取 `authUrl` 后整页跳转；`QQCallback` 用回跳的 `code`/`state` `POST /api/auth/qq/callback` 换会话 | 生成带 `state` 的授权地址、校验 `state`、发放与普通登录同构的 cookie 会话；未配置 `QQ_APPID`/`QQ_APPKEY` 时对 start/callback 返回 501 |
| 错误语义 | 拦截器把 `401`/`403 + forceEmailChange`/`419`/`409`/`5xx` 翻译成登出、打标、刷新、事件提示；`api-error` 事件携带 `{message, error, ref}`，由 `errorMeta.formatErrorMessage` 统一拼成 `<错误码>: <文案> (<参考号>)` | 稳定使用这套状态码约定，并在 4xx/5xx 响应体里提供 `message` / `error`（`XXXYYYY`）/ `ref`（0–999999999 整数）三字段 |

**跨域直连是默认部署形态（2026-11 起）。** `src/utils/apiBase.js` 的 `API_BASE_URL` 来自构建期环境变量 `VITE_API_BASE_URL`，生产未设置时默认直连后端源站 `https://fdt-api.xiedada.net`；`axiosConfig` 把它设为 `axios.defaults.baseURL`，`index.html` 里的 `__API_BASE_URL__` 占位符（CSP `connect-src`、RSS 订阅链接、启动遮罩备案号请求）由构建期 `htmlApiBasePlugin` 替换，后端返回的 `/uploads/...` 资源渲染前经 `assetUrl()` 补全源站，绕过 axios 的请求（SSE、Altcha 挑战、fetch 下载）经 `apiUrl()` 补全。设 `VITE_API_BASE_URL=''` 可退回同源相对路径（nginx 反代部署）。开发期由 `vite.config.js` 在 3000 端口把 `/api` 与 `/uploads` 代理到 `http://localhost:5000`。生产另有两条路径：同域 nginx（`try_files $uri $uri/ /index.html` 做 SPA 回退，`/api/` 与 `/uploads/` 反代后端，需配合空基址构建），或阿里云 ESA 纯静态托管：`esa.jsonc` 只声明构建与 SPA 回退，边缘函数反代（`edge/api-proxy.js`）已移除，API 由前端直连（细节见[构建、配置与部署](../operations/build-and-release.md)）。

```mermaid
flowchart LR
  Browser["浏览器：React SPA 与 Service Worker"]
  subgraph Same["同域部署（README 推荐）"]
    Proxy["nginx 或 Caddy：SPA 回退与反向代理"]
    Dist["dist 静态资源"]
  end
  subgraph Backend["Furry-Drama-Tracker/backend（Go 加 Gin）"]
    Api["/api 业务与认证"]
    Sse["/api/notifications/stream"]
    Files["/uploads 静态文件"]
    Pwa["/api/site-content/pwa-manifest 与 /api/rss"]
  end
  Browser -- "HTML / JS / CSS" --> Proxy
  Proxy --> Dist
  Browser -- "axios：cookie 与 CSRF 头" --> Proxy
  Proxy -- "proxy_pass /api/" --> Api
  Proxy -- "proxy_pass /uploads/" --> Files
  Browser -- "EventSource 携带一次性 ticket" --> Sse
  Browser -- "manifest 与 RSS 链接" --> Pwa
```

图注：开发期把 `Proxy` 换成 Vite dev server 的代理即可；浏览器从不直连后端以外的第三方（CSP 白名单除外）。

契约的逐项清单、字段待核对项与内联端点漂移风险见[后端契约地图](../integrations/backend-api-map.md)；代理、CSP、`__APP_VERSION__`、PWA 产物等发布面见[构建、配置与部署](../operations/build-and-release.md)。

## 架构取舍

**没有外部状态库，也没有服务端状态缓存，后台除外。** 前台的取舍仍是「零额外抽象 + 显式刷新」：四个 Context 覆盖真正全局的东西，其余数据留在组件与 hooks 里；跨层同步靠 `window` 自定义事件。后台自 2026-11 起通过 Refine（headless）引入 `@tanstack/react-query` 作为列表数据层，这是既定的跨层决策（`AGENTS.md` 的后台迁移方向）：新增后台列表页应使用 refine hooks 获取列表数据；前台公共页面保持「无缓存 + 显式刷新」，引入 Redux/Zustand 或把 TanStack Query 泛化到前台仍属跨层决策。

**样式是纯 CSS 变量，没有 CSS-in-JS 也没有预处理器。** `src/index.css` 的 `:root` 声明间距、圆角、字号、阴影、动效曲线与 z-index 的设计 token；颜色 token 由 `ThemeContext` 的 effect 逐条 `setProperty` 到 `document.documentElement` 并附 `data-theme`，accent 色再由 `applyAccentColor` 派生十余个色调变量；壁纸额外写入 `--bg-image` / `--bg-opacity` / `--bg-blur` 与 `data-custom-bg`。因此切主题是「改自定义属性」，不重挂组件树、也没有主题加载态。代价是全局命名空间无隔离（token 名必须守规范）、`index.css` 是单文件大样式表，而组件内联 `style` 对象与 CSS 变量混用需要靠约定维持一致。

**纯 JSX，无 TypeScript。** 全仓只有 `.js`/`.jsx`，约束靠 ESLint 9 flat config（`npm run lint` 带 `--max-warnings 0`）与人工评审；但 lint 的规则面已刻意放宽：react-hooks 插件的实验性规则、`no-unused-vars`、`no-empty`、`no-useless-escape`、`react-refresh/only-export-components` 等均被关闭（既有代码大量依赖空 catch 的静默失败语义），所以 lint 只拦截语法与基础规则问题，风格一致性完全靠人工评审。直接后果是前后端字段契约没有编译期校验，字段改名只能靠搜索与冒烟。

**i18n 有两条独立路径。** UI 文案走 `src/locales/zh.js` / `en.js` 的静态字典与 `t('key.path')`（缺失时回退中文，再缺失就返回 key 本身，新文案必须两份都加）；数据库内容的多语言走另一条：`useTranslation` 先读 `field + Lang` 后缀字段，缺失时调 `/api/translate`（6 并发、15 秒超时）并写入 24 小时本地缓存，失败则展示原文。

**质量门只有静态检查与手工冒烟。** 仓库没有测试运行器（`package.json` 只有 `dev`/`build`/`lint`/`preview`/`generate-icons`，`AGENTS.md` 也写明 "No test runner is configured"），所以回归靠 `npm run lint`、`npm run build`、`npm run preview` 加手工冒烟：硬刷新看首帧加载文案、`/admin` 直接访问看分区与守卫、断网看 SW 与离线提示、切主题看 CSS 变量、上传看 `/uploads` 回读。

## 扩展点：新东西该落在哪一层

| 你要做的事 | 落点 | 同步项 |
| --- | --- | --- |
| 新增公共/后台页面 | `src/components` 平铺新文件（后台用 `Admin*` 前缀） | `App.jsx` 对应分区的路由、`getRoutePageTitleKey`、导航或侧栏入口、`zh`/`en` 文案；受保护页面用 `user` 判空 `Navigate` |
| 新增后台列表页 | Refine `useTable` + `AdminResponsiveTable`（而不是裸 Arco `Table`） | `refineDataProvider` 的信封映射、列上的 `mobile: 'title' \| 'actions' \| 'hidden'`、`src/styles/admin.css` 的卡片样式；断点 768px 与 `useMediaQuery` 参数两处对齐 |
| 新增数据请求 | 优先在 `apiEndpoints.js` 加路径，走全局 axios | 不要 `axios.create()` 绕过拦截器；非 axios 客户端自理 CSRF 与 401 |
| 新增第三方登录/外部跳转 | 沿用 QQ 的「start 取地址 → 整页跳转 → 回调页换取」三段式 | 后端 `redirect_uri` 登记、`sessionStorage` 里的 `state` 键、回调路由与 `getRoutePageTitleKey`、`apiEndpoints.js` 三端点 |
| 新增全局状态 | 现有四个 Context 之一，或新增 Context（须插在依赖它的 hook 之内） | 跨传输层的同步用 `window` 自定义事件 |
| 新增颜色/主题变量 | `ThemeContext` 的 `themes.dark` / `themes.light` 与 `applyAccentColor` | 在 `index.css` 中以 `var(--token, 兜底值)` 消费 |
| 新增第三方域名或资源 | `index.html` 的 CSP meta | `img-src` 已放开 `https:` 通配，脚本/接口/iframe 域名需加对应指令；SW 运行时缓存当前为空且出于隐私考虑刻意不缓存 `/api/`、`/uploads/`（另有 `navigateFallbackDenylist` 兜底），如确需缓存须连同 `clearClientData` 的登出清理一起评估 |
| 新增运行时文案 | `src/locales/zh.js` 与 `en.js` | `main.jsx` 里的原生表单校验文案表是独立的第二套字典，需要单独补 |

## 相关页面

- [启动链与全局 Provider 树](./boot-and-providers.md)：L0–L2 的执行顺序、错误边界与不可改动的约束。
- [HTTP 层、CSRF 与双 Token 刷新](./http-and-session.md)：L5 的拦截器链与会话语义。
- [路由分区与访问守卫](./routing-and-guards.md)：L3 的完整规则与「守卫只是体验层」。
- [状态管理与浏览器持久化契约](./state-and-persistence.md)：Context、localStorage 键与事件总线。
- [后端契约地图](../integrations/backend-api-map.md)：端点分组与错误语义索引。
- [构建、配置与部署](../operations/build-and-release.md)：代理、CSP、PWA 产物与发布流程。
