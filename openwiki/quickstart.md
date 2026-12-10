---
type: guide
title: 快速上手与任务路由
description: 兽剧聚合追踪平台前端的入口页：说明仓库定位、必须先起的 5000 端口后端与 /api、/uploads 代理前提（旧文档里的 mock/server.mjs 已删除）、真实存在的 npm 脚本与 engines.node 约束、ESA 部署入口、boot.js 入口与 modern/classic 双前端版本（localStorage.homeLayout、/admin 强制 classic）、最近一轮改动速览（429 保留登录态与访客不刷新、CaptchaWidget statechange 监听下沉与换绑邮箱 altcha、AdminEpisodes 移除 ALTCHA、Apple 玻璃开关与液态导航、单集链接审核与媒体开关），并按“我要改什么”把读者路由到架构、子系统、工作流、后端契约、运维与验证页面。
tags: [quickstart, task-routing, vite-proxy, dev-environment, navigation, site-version]
sources:
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-276795f6d5ad19adb078c64e
    resource: repo://eslint.config.js
  - id: openwiki-source-3613fcf4b04de948a73045ad
    resource: repo://generate-icons.mjs
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-1fe4306a261748bda5b78973
    resource: repo://src/App.jsx
  - id: openwiki-source-34e81a228d138b9ac2735fbb
    resource: repo://src/boot.js
  - id: openwiki-source-602012ce5f31c1a198602c86
    resource: repo://src/components/AdminEpisodes.jsx
  - id: openwiki-source-0563314e4e01b2956353b034
    resource: repo://src/components/Login.jsx
  - id: openwiki-source-52f73cb87517cf05f876b0b4
    resource: repo://src/contexts/SiteSettingsContext.jsx
  - id: openwiki-source-ff495d7f24153076143f0ee8
    resource: repo://src/locales/zh.js
  - id: openwiki-source-6f6201efb098b41d8f54920f
    resource: repo://src/main.jsx
  - id: openwiki-source-7b0e677762ecd65be8cb58ff
    resource: repo://src/siteVersion.js
  - id: openwiki-source-397248f5d0f5e1b6d6a02a0d
    resource: repo://src/utils/apiBase.js
  - id: openwiki-source-37ca2d167bb7e856d4f1a11c
    resource: repo://src/utils/axiosConfig.js
  - id: openwiki-source-e51c4e3287513c0f08595c3f
    resource: repo://src/utils/errorMeta.js
  - id: openwiki-source-581dc5746c844c4ee0b781c7
    resource: repo://vite.config.js
generated: { by: "workbuddy", at: "2026-12-09T18:11:17.720Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-09T18:11:17.720Z
---

# 快速上手与任务路由

这是**兽剧聚合追踪平台**的前端：一个纯浏览器侧的 React 单页应用，负责剧集发现与追踪、评分与收藏、更新日历、账号体系、实时通知，以及一整套带角色分层的管理后台。它本身不含任何服务端代码，除入口 HTML、构建配置、图标生成脚本之外全是浏览器侧代码；所有数据都来自独立仓库的后端 [Furry-Drama-Tracker/backend](https://github.com/Furry-Drama-Tracker/backend)（Go + Gin，原 Express 后端的 drop-in 重写）。技术栈为 React 19 + Vite 8 + react-router-dom v7 + axios，样式是纯 CSS 变量，没有 TypeScript、没有外部状态库、没有测试运行器。

因此本仓库的每一次改动都落在两件事之一上：浏览器侧某一层的行为，或者与后端之间的那条 HTTP 契约。这份页面只做两件事：**把本地跑起来**，以及**告诉你下一步该读哪一页**。

## 起跑前提：先起后端

前端 dev server 固定监听 `http://localhost:3000`，并把 `/api` 与 `/uploads` 代理到 `http://localhost:5000`（`vite.config.js` 的 `server.proxy`，`changeOrigin: true`、`secure: false`），dev 响应头还强制 `Cache-Control: no-store`。

```js
// vite.config.js —— 换后端地址改这里的 target
server: {
  port: 3000,
  proxy: {
    '/api':     { target: 'http://localhost:5000', changeOrigin: true, secure: false },
    '/uploads': { target: 'http://localhost:5000', changeOrigin: true, secure: false }
  }
}
```

**关键前提：没有独立运行的后端时，所有 API 调用都会失败或挂起。** 后果是整个应用起不来：入口副作用一加载就 `GET /api/csrf-token` 预热 CSRF，`SiteSettingsProvider` 拉 `/api/site-content/settings`，`AuthProvider` 拉 `/api/auth/me`（`skipRedirect`），`AppContent` 再拉 `/api/themes/active`，页脚 `FooterBeian` 又拉 `/api/site-content/about`。后端缺席时这些请求超时或静默失败（`console.error` 级别的 `Failed to fetch`），界面表现为长期 loading 空壳或功能静默缺省，不会出现显式报错页。**做全栈调试必须先把后端起在 5000 端口**。遇到"页面空白/一直在转/点了没反应"先确认后端进程还活着，再去读前端代码。（生产形态不同：构建后前端以 `API_BASE_URL` 直连后端源站，不再有代理；同域反代部署需以 `VITE_API_BASE_URL=''` 构建。）

> 历史提示：早先文档提到的仓库根 `mock/server.mjs` 同契约 mock **已不存在**（目录与文件都已删除）。现在只有"起真后端"一条路，别再按旧文档去 `node mock/server.mjs`。

## 关键命令

`package.json` 与 `AGENTS.md` 中真实存在的脚本只有下面五个：

| 命令 | 实际行为 | 何时用 |
|---|---|---|
| `npm run dev` | `vite`，dev server 跑在 `http://localhost:3000`，带 `/api`、`/uploads` 代理与 `no-store` 响应头 | 日常开发（依赖 5000 端口后端） |
| `npm run build` | `vite build` → `dist/`，`build.target: es2019`，生产环境 `oxc.drop` 去掉 `console`/`debugger` | 发布前、需要真实 Service Worker 行为时 |
| `npm run preview` | `vite preview`，本地预览 `dist/` 产物 | 冒烟生产构建 |
| `npm run lint` | `eslint . --ext js,jsx --max-warnings 0` | 提交前唯一自动化门禁（规则面已放宽，见下） |
| `npm run generate-icons` | `node generate-icons.mjs`：用 `sharp` 从 `public/icon.svg` 生成 `icon-192x192.png`、`icon-512x512.png`、`apple-touch-icon.png`（PWA 应用图标栅格化，与 UI 图标引擎无关：UI 图标已是 Font Awesome/Simple Icons 编译期组件） | 改了应用图标之后 |

环境要求 Node.js >= 20.19（`README.md:48` 与 `package.json` 的 `engines.node` 已对齐，Vite 8 要求，ESA 构建优先读取）。**没有 `npm test`**：`package.json` 不存在 test 脚本，`AGENTS.md` 明确写了 "No test runner is configured"；`playwright` 虽然躺在 `devDependencies` 里，但没有任何脚本或源码引用它。验证策略见[验证与质量门禁](testing/verification-and-quality-gates.md)。

`npm run lint` 使用 ESLint 9 flat config（`eslint.config.js`，忽略 `dist`、`dev-dist`、`node_modules`、`public`），并且带 `--max-warnings 0`，任何 warning 都会以非零码退出。但规则面已刻意放宽：`no-unused-vars`、`react-hooks` 的实验性诊断（`set-state-in-effect` 等）、`exhaustive-deps`、`no-empty`、`no-useless-escape`、`react-refresh/only-export-components` 全部关闭，lint 只拦截语法、`no-undef` 与 react 基础正确性（如 `jsx-key`）问题；风格一致性靠人工评审，完整语义见[验证与质量门禁](testing/verification-and-quality-gates.md)。

## 五分钟心内模型

启动链是固定的三段，任何"页面为什么这样渲染"的问题都能沿它回溯：

```text
index.html
  └─ 早期语言脚本写 <html lang> · ES5 兜底遮罩拦截 IE/旧 Edge · CSP meta 锁定资源白名单
     └─ module 入口是 /src/boot.js（不再是 main.jsx）
src/boot.js
  └─ versionFor(pathname) 算站点版本（/admin 强制 classic，否则读 localStorage.homeLayout）
     → 写 documentElement.dataset.siteVersion → 动态 import main.jsx 或 main.jsx?classic
src/main.jsx
  └─ 副作用导入：react-19-adapter → polyfills → index.css → appleGlass.css
     → utils/axiosConfig → altcha → Argon2id worker 注册
     → Service Worker 注册（virtual:pwa-register, autoUpdate）
     → 捕获 beforeinstallprompt · 全局拦截原生表单校验提示
src/App.jsx
  └─ Provider 树：ThemeProvider → I18nProvider → SiteSettingsProvider
                 → AuthProvider → ErrorBoundary → BrowserCompat → AppContent
     └─ AppContent 用 location.pathname.startsWith('/admin') 分成两套 Routes
```

三条最容易踩碎的不变量：

1. **`import './utils/axiosConfig'` 是纯副作用导入**，它在模块加载时安装全局拦截器并预热 CSRF token。删掉它，所有非 GET 请求都不会带 `X-XSRF-TOKEN`，后端会直接拒；用 `fetch` 绕过 axios 时，CSRF 也必须自己处理。刷新链路还有两条 2026 新语义：429 限流按 `Retry-After`（上限 3000ms）重试一次、仍限流则以 `rateLimited` 保留登录态不跳登录页；无 `localStorage.user` 的访客 401 直接 reject，不发无效刷新。
2. **`/admin` 前缀是一次硬分流**，不是在同一个布局里换皮肤：公共分区是 `NavBar` + `container` 包裹的 Routes，后台分区是 `/admin` 登录页加 `AdminLayout` 嵌套的 23 条子路由，每条子路由再包一层 `AdminGuard`（每次路径变化重新 `GET /api/admin/verify`，非 200 就 `Navigate to="/login"`）。`/admin` 同时强制 classic 站点版本、且不渲染站点版本切换器。
3. **站点有 modern / classic 两个前端版本**：默认 modern（`src/`），classic 分歧文件在 `classic/`，由 `boot.js` 按路径与 `localStorage.homeLayout` 选择（`/admin` 强制 classic）；公共分支的 `.site-version` 切换按钮写 `homeLayout` 后整页 reload。Vite 用 `classicGraph()` 插件以 `?classic` 后缀分离两个模块图。`publicVersion` 一次性读取使另一标签页切版本不打断本页表单。
4. **全局状态没有状态库**：`Auth`、`Theme`、`I18n`、`SiteSettings` 四个 Context 承担全部全局状态（原第五个 `Icon` 图标引擎已随 ac3e6c8 删除，UI 图标改为 Font Awesome/Simple Icons 编译期组件），跨组件的状态同步靠 `window` 自定义事件（`auth:session-expired`、`auth:token-refreshed`、`api-error`、`pwa-install-available` 等）。加一个"全局变量"意味着加一层 Context 或一个事件；`import` 一个模块级对象承担不了这个角色。

两条曾经的"文档与实现漂移"已在 2026-11 修复，现在的现实是：

- 会话走 httpOnly cookie（`axios.defaults.withCredentials = true`），`localStorage` 里只有 `user` 快照；`AGENTS.md` 已改为正确表述。细节见 [HTTP 层、CSRF 与双 Token 刷新](architecture/http-and-session.md)。
- 跨域直连现在是**内置默认**：`src/utils/apiBase.js` 的 `API_BASE_URL` 读 `VITE_API_BASE_URL`，生产未设置时默认 `https://fdt-api.xiedada.net`，`axiosConfig` 把它设为 `axios.defaults.baseURL`；`index.html` 里的 `__API_BASE_URL__` 占位符（CSP `connect-src`、RSS 链接、启动遮罩备案号请求）由构建期 `htmlApiBasePlugin` 替换，后端返回的 `/uploads/...` 资源渲染前经 `assetUrl()` 补全源站。ESA 托管已改为纯静态（边缘函数反代已移除）。见[构建、配置与部署](operations/build-and-release.md)。

补充一条构建期事实：`__APP_VERSION__` 由 `vite.config.js` 读 `.git/HEAD` 解析出的 8 位 commit sha 注入（读取失败回落 `'dev'`），页脚与后台页脚展示它；生产构建同时 drop `console`/`debugger`，所以**只在 dev 可见的日志断言不会出现在 preview/生产产物里**。

## 最近一轮改动速览（2026-12）

下列变化会直接影响你读代码时的预期，先在这里对齐，细节都在各自页面：

| 变化 | 表现 | 深入 |
| --- | --- | --- |
| **modern / classic 双前端版本** | HTML 入口改为 `/src/boot.js`，按路径与 `localStorage.homeLayout` 动态 import `main.jsx` 或 `main.jsx?classic`（`/admin` 强制 classic）；公共分支有 `.site-version` 切换按钮，Vite 用 `classicGraph()` 分离两个模块图与 CSS preload 列表 | [启动链](architecture/boot-and-providers.md)、[构建与发布](operations/build-and-release.md) |
| **刷新 429 保留登录态 / 访客不刷新** | refresh 返回 429 时按 `Retry-After`（上限 3000ms）重试一次、仍限流以 `rateLimited` 保留登录态；无 `localStorage.user` 的访客 401 直接 reject 不发刷新 | [HTTP 层、CSRF 与双 Token 刷新](architecture/http-and-session.md) |
| **CaptchaWidget 监听下沉 / 换绑邮箱接入** | `CaptchaWidget` 自带 `statechange` 监听与 `onPayload` 回调（FDT-08），父组件无需挂载时绑监听；换绑邮箱表单接入 altcha payload（FDT-04） | [认证与账号体系](systems/auth-and-account.md)、[HTTP 层](architecture/http-and-session.md) |
| **剧集写入移除 ALTCHA** | `AdminEpisodes` 不再挂 `CaptchaWidget`、写入不带 `altcha`；改为 `episodeMediaEnabled`/`singleLinkReviewEnabled` 开关 + `linkReview` 审核；`AdminReview` 新增「单集链接」审核页签 | [剧集创作与审核](workflows/episode-publishing-and-review.md)、[领域模型](concepts/domain-model.md) |
| **Apple 玻璃与液态导航** | 外观 tab 新增 Apple 玻璃（Beta，`data-apple-glass` + `appleGlass.css`）与液态导航（`liquidNav.css`）开关；`main.jsx` 全局引入 `appleGlass.css` | [主题与外观](systems/theming-and-icons.md) |
| **QQ 互联登录** | 登录页出现「QQ登录」按钮，走 `GET /api/auth/qq/start` → 整页跳转到腾讯授权页 → 回到 `/auth/qq/callback` 再 `POST /api/auth/qq/callback` 换会话。这是全站唯一一条「OAuth 回落路由」，也是唯一一次整页跳转换来的登录 | [认证与账号体系](systems/auth-and-account.md)、[路由分区与访问守卫](architecture/routing-and-guards.md) |
| **ALTCHA 浮动气泡 + Argon2id** | 人机校验从内联方块变成浮动气泡（`floating="auto"`，聚焦/提交时弹出），主题靠 `<div data-altcha-theme="cupcake">` 容器承载；`main.jsx` 在渲染前注册 Argon2id hash-wasm worker（独立 chunk、不依赖 `crypto.subtle`，非 HTTPS/老设备也能求解，与后端 ADR-026 配套） | [启动链](architecture/boot-and-providers.md)、[PWA 与兼容](systems/pwa-offline-and-compat.md) |
| **错误展示统一信封** | 所有 4xx/5xx 提示变成 `码: 文案 (参考号)`（如 `FBK0014: 提交过于频繁 (000012345)`），`api-error` 浮层停留 10 秒且可一键复制。看到裸文案说明该调用点还没接 `formatApiError` | [HTTP 层、CSRF 与双 Token 刷新](architecture/http-and-session.md) |
| **后台窄屏卡片表格、顶栏与触屏排序** | 后台列表在 ≤768px 宽时从表格切成卡片（首列作标题、末列作操作），新增列要标 `mobile: 'title' \| 'actions' \| 'hidden'`；顶栏品牌改 `<Link to="/admin/dashboard">`，窄屏收进 `faEllipsis` 下拉；单集排序在窄屏改用「上移/下移」按钮 | [管理后台](systems/admin-console.md)、[剧集创作与审核](workflows/episode-publishing-and-review.md) |

## 任务路由：我要改什么，读哪页

先按"我处在哪一层"选入口，再进具体页面。每条都标注了该页真正解决的问题，避免无谓通读。

### 先建立全局视角

| 我要… | 读这页 | 为什么是它 |
|---|---|---|
| 理解整体分层、与后端的契约边界、无状态库/纯 CSS 变量的取舍 | [架构总览：浏览器侧分层与后端边界](architecture/overview.md) | 六层视图（启动脚本→入口副作用→Provider→路由分区→领域组件→传输缓存），任何跨层改动的起点 |
| 弄清启动顺序、polyfill、SW 注册、Provider 嵌套与两层 ErrorBoundary 的失败表现 | [启动链与全局 Provider 树](architecture/boot-and-providers.md) | 白屏、初始化卡死、错误兜底不生效一类问题都在这里 |

### 按机制改

| 我要… | 读这页 | 为什么是它 |
|---|---|---|
| 动 axios 拦截器、CSRF 预热、401/419 双条刷新路径、并发合并、登录过期跳转 | [HTTP 层、CSRF 与双 Token 刷新](architecture/http-and-session.md) | 唯一讲清 `isRefreshing`/订阅者、409 并发语义、`403` 重取 CSRF 后重试的地方 |
| 加/改页面路由、`AdminGuard`、页面标题、`/admin` 入口跳转 | [路由分区与访问守卫](architecture/routing-and-guards.md) | 两套 Routes、`lazy` + `Suspense` 边界、`getRoutePageTitleKey` 的路径前缀映射 |
| 加一个全局状态、改 `localStorage`/`sessionStorage` 键或缓存 TTL | [状态管理与浏览器持久化契约](architecture/state-and-persistence.md) | 四个 Context 的职责与生命周期事件，所有持久化键的写入/清理时机 |
| 查某个字段名、`reviewStatus` 审核态、收藏夹与文件夹、角色权限含义 | [领域模型与术语表](concepts/domain-model.md) | 前端可见实体与命名约定的字典，先对齐术语再改代码 |

### 按子系统改

| 我要… | 读这页 | 为什么是它 |
|---|---|---|
| 改注册/登录（双标识 + Passkey + QQ 互联）/2FA 方法页签（TOTP/邮箱 OTP）/Passkey 凭据管理/用户名改名/找回密码/强制改邮箱与强制设置 2FA/会话心跳/Altcha 人机校验 | [认证与账号体系](systems/auth-and-account.md) | 登录的多分支状态、`AuthContext` 初始化时序、QQ 整页跳转与回调页的 state 校验、`CaptchaWidget` 的主题容器与 payload 提取都在这里 |
| 改首页筛选排序分页、详情页装配、收藏/文件夹/历史/关注 | [内容发现、剧集详情与用户内容库](systems/content-catalog.md) | URL 查询参数作为单一真源、无限滚动与滚动位置恢复 |
| 加 UI 文案、切换语言，或改后端内容的按需机器翻译 | [界面国际化与运行时内容翻译](systems/i18n-and-translation.md) | 静态 `locales` 文案与 `getLocalized*` 运行时翻译是两条独立路径 |
| 改图片上传与裁剪、头像/封面/壁纸的上传参数 | [图片上传与裁剪管线](systems/media-upload.md) | `ImageUploader` 的双模式与裁剪坐标、各调用点的端点/字段名/输出尺寸；注意 5MB 白名单只活在一个无人调用的 hook 里 |
| 改通知面板、SSE 连接、轮询兜底、Web Push 订阅 | [通知投递：SSE、轮询与 Web Push](systems/notifications.md) | sse-ticket 换取、指数退避、未读数写 PWA 角标 |
| 改 PWA 缓存、离线队列、安装提示、浏览器兼容遮罩 | [PWA、离线缓存与浏览器兼容](systems/pwa-offline-and-compat.md) | workbox 运行时缓存白名单、`offlineQueue` 重放、双层兼容检测 |
| 改站点名称/Logo/favicon/公告/隐私条款等静态页 | [运行时站点配置、公告与静态页](systems/site-settings-and-announcements.md) | 站点配置 30 分钟 TTL 缓存；manifest 已固定为构建期同源版本（运行时只更新 meta） |
| 改暗/亮主题、强调色、壁纸、Apple 玻璃/液态导航开关、主题工坊与主题审核 | [主题与外观（壁纸与主题色）](systems/theming-and-icons.md) | CSS 变量派生、壁纸注入优先级、单壁纸槽主题包、`data-apple-glass` 与玻璃色板 |
| 改后台外壳、角色可见性、待办徽章、任一管理页 | [管理后台：布局、角色可见性与待办](systems/admin-console.md) | `AdminLayout` 二次 verify、creator/admin/superadmin 三档入口（显示名：站点管理员=superadmin、内容管理员=admin）；审核 `/admin/review` 与单集回收站 `/admin/episode-trash` 已收紧为 admin/superadmin（`ADMIN_ROLES_UP`）；15 个列表/CRUD 页走 Refine（`src/utils/refineDataProvider.js` 资源映射），新增列表页先登记资源再写页面；窄屏卡片表格由 `AdminResponsiveTable` 统一切换 |
| 改错误提示文案或排查某个报错码 | [HTTP 层、CSRF 与双 Token 刷新](architecture/http-and-session.md) | `errorMeta.js` 的 `formatErrorMessage` / `formatApiError` / `stripEmbeddedSuffix` 与 `api-error` 浮层；码表本身在后端 |

### 按流程、契约与运维改

| 我要… | 读这页 | 为什么是它 |
|---|---|---|
| 走通剧集创建 → 送审 → 通过/驳回 → 版本与回收站，含 extraVideos 媒体审核与单集链接审核 | [剧集创作、审核与版本流转](workflows/episode-publishing-and-review.md) | `reviewStatus` 流转与 `changeSummary` 版本语义、`mediaReview` 与 `linkReview` 审核的端到端串联 |
| 找某个后端端点、错误码（401/403/409/419/5xx）的语义 | [后端契约地图（API 分组与错误语义）](integrations/backend-api-map.md) | 以 `apiEndpoints.js` 为索引的前端消费面清单 |
| 改构建产物、代理、CSP、部署拓扑（ESA 纯静态直连 / 同域 nginx / 跨域自管）、`VITE_API_BASE_URL`、图标生成、CI 工作流 | [构建、配置与部署](operations/build-and-release.md) | Vite 函数式配置与 `htmlApiBasePlugin` 占位符注入、apiBase 三个取值分支、esa.jsonc 纯静态声明 |
| 手头改动不知道算不算验证过 | [验证与质量门禁（无测试框架）](testing/verification-and-quality-gates.md) | 没有测试运行器时的验证阶梯与手工回归清单 |

## 最短起跑路径

1. 后端起在 `http://localhost:5000`（本仓库不含后端；代理目标在 `vite.config.js` 可改）。
2. `npm run dev` → 打开 `http://localhost:3000`。首屏即会打 CSRF、站点设置、`auth/me`、主题四组请求（图标映射请求已随图标引擎移除），Open devtools 的 Network 面板确认它们都是 200 而不是 pending。
3. 改完跑 `npm run lint`（`--max-warnings 0`，warning 也算失败）。
4. 需要验证生产形态：`npm run build` 之后再 `npm run preview`。注意生产产物已 drop `console`/`debugger`，调试输出会消失。
5. 改过 `public/icon.svg` 记得 `npm run generate-icons`，否则 PWA 与 iOS 图标还是旧的。

相关源码入口：[`index.html`](../index.html)、[`src/boot.js`](../src/boot.js)（版本选择入口）、[`src/siteVersion.js`](../src/siteVersion.js)、[`src/main.jsx`](../src/main.jsx)、[`src/App.jsx`](../src/App.jsx)、[`vite.config.js`](../vite.config.js)、[`AGENTS.md`](../AGENTS.md)、[`README.md`](../README.md)。
