---
type: architecture
title: 路由分区与访问守卫
description: 归纳 App.jsx 中公共与后台两套 Routes 的分区判定、布局骨架、lazy+Suspense 边界、getRoutePageTitleKey 标题映射，无会话的 /auth/qq/callback OAuth 回落路由，以及 Admin 跳板、AdminLayout 与 AdminGuard 组成的 verify 校验链和 forceEmailChange 全局拦截层。
tags: [routing, access-control, admin, react-router, session, frontend]
sources:
  - id: openwiki-source-1fe4306a261748bda5b78973
    resource: repo://src/App.jsx
  - id: openwiki-source-67eb6f205e60105b7305086e
    resource: repo://src/components/Admin.jsx
  - id: openwiki-source-0fe51cf87ce784a82297c756
    resource: repo://src/components/AdminApiUsage.jsx
  - id: openwiki-source-a0e8087e81fad28f90591a7b
    resource: repo://src/components/AdminDashboard.jsx
  - id: openwiki-source-11c92b2033df029713925335
    resource: repo://src/components/AdminLayout.jsx
  - id: openwiki-source-a6b508e1bdcfdef16cfc9f21
    resource: repo://src/components/AdminSessions.jsx
  - id: openwiki-source-09bbd185c4ccfb145398eb16
    resource: repo://src/components/AdminThemeReview.jsx
  - id: openwiki-source-90df6398a9bdee1975095452
    resource: repo://src/components/AdminUsers.jsx
  - id: openwiki-source-796bf829c11f93de2a5a3aea
    resource: repo://src/components/Force2FASetup.jsx
  - id: openwiki-source-1d160b0a5a99aa918edefd21
    resource: repo://src/components/ForceEmailChange.jsx
  - id: openwiki-source-0563314e4e01b2956353b034
    resource: repo://src/components/Login.jsx
  - id: openwiki-source-6f51c679e7360abf0fd5f74e
    resource: repo://src/components/NavBar.jsx
  - id: openwiki-source-9793b3dd98a0e62ec68a07c3
    resource: repo://src/contexts/AuthContext.jsx
  - id: openwiki-source-7b0e677762ecd65be8cb58ff
    resource: repo://src/siteVersion.js
  - id: openwiki-source-254119f695d9c1c6bc387805
    resource: repo://src/utils/adminApi.js
  - id: openwiki-source-37ca2d167bb7e856d4f1a11c
    resource: repo://src/utils/axiosConfig.js
  - id: openwiki-source-0772ae522304487a6af3bee6
    resource: repo://src/utils/clearClientData.js
generated: { by: "workbuddy", at: "2026-12-09T18:11:17.720Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-09T18:11:17.720Z
---

# 路由分区与访问守卫

前端只有一个路由装配点：`src/App.jsx`。`App()` 只负责套 Provider 与全局 `ErrorBoundary`（见[启动与 Provider 栈](boot-and-providers.md)），真正的路由表在 `AppContent` 里。它先做一次 **渲染前二分**，再在两条互斥的 `<Routes>` 里分别声明页面；后台页面因此完全脱离前台骨架。

理解这一页要注意的核心立场：**这些守卫只负责体验与导航，不构成授权**。所有 `/api/admin/*` 数据的放行由后端根据 httpOnly cookie 会话与角色决定（详见[HTTP 请求与会话生命周期](http-and-session.md)与[管理后台](../systems/admin-console.md)）。绕过前端守卫只能拿到一个空壳页面，拿不到数据。

## 分区：一次前缀判断，两棵互斥的路由树

`AppContent` 从 `useAuth()` 取 `initializing`，从 `useLocation()` 取 `location`，用 `location.pathname.startsWith('/admin')` 得出 `isAdminRoute`：

| 分区 | 判定 | 骨架 | 路由声明 | 兜底 |
| --- | --- | --- | --- | --- |
| 公共树 | `pathname` 不以 `/admin` 开头 | `skip-link` → `AnnouncementBanner` → `NavBarErrorBoundary`/`NavBar` → `.container#main-content` → `.page-enter`（`key={location.pathname}`）→ `Suspense` → `Routes` | 26 条扁平路由（含 `*` 兜底） | `path="*"` → `NotFound` |
| 后台树 | `pathname` 以 `/admin` 开头 | 无前台骨架，只有 `Suspense` → 后台 `Routes` | `/admin` 跳板 + `/admin` 布局路由及其 23 个子路径 | **无** `*` 兜底 |

两个分区之前还有一道共同前置：`initializing || needsReload` 为真时直接返回一个 `common.loading` 占位页，所以后台页面同样要等 `AuthContext` 的 `GET /api/auth/me` 初始化结束（无论用户是否登录），并且站点版本与路由不匹配时会先整页 reload 再渲染路由。`needsReload` 由 `AppContent` 比较 `document.documentElement.dataset.siteVersion` 与路由应有的版本得出：`/admin` 期望 `classic`、公共页期望首次读取的 `publicVersion`；`publicVersion` 用 `useState` 只读一次，避免其他标签页切换版本时把本页正在填的表单重载掉。`FooterBeian` 与一批全局浮层（`FeedbackModal`、`ThemeColorPicker`、`OfflineIndicator`、`InstallPrompt`、`AnnouncementPopup`、`ForceEmailChange`、`Force2FASetup`、`apiError` 提示条）都只出现在公共分支的返回值里，后台分支一条都不渲染。这个不对称有实际后果，见后文「forceEmailChange 拦截层」。

`.page-enter` 的 `key={location.pathname}` 意味着前台每次换路径都会重新挂载页面组件、重置页面内 state 并重放进入动画；后台分支没有这层包装。

公共分区在 `.container#main-content` 内、`.page-enter` 之前还渲染一个 **站点版本切换器**（`.site-version`）：两个按钮对应 `classic` / `modern`，`aria-pressed` 取自当前 `data-site-version`，点击调用 `switchVersion(name)`（写 `localStorage.homeLayout` 后整页 reload）。后台分支不渲染它，`/admin` 始终走 classic。相关分流机制见[启动链与全局 Provider 树](./boot-and-providers.md)与[架构总览](./overview.md)。

## 公共路由树

公开页面（`/`、`/episode/:id`、`/login`、`/register`、`/reset-password`、`/verify-email`、`/verify-email-change`、`/auth/qq/callback`、`/shared-folder/:shareToken`、`/calendar`、`/timeline`、`/creator/:id`、`/privacy`、`/terms`、`/about`、`/friend-links`、`/license`）直接渲染。（原 `/verify-device` 路由已随设备验证码链移除：新设备登录不再拦截，只发提醒邮件，登录页不再有跨设备确认流程。）

需要登录的页面用统一的**内联判空**写法，而不引入独立守卫组件：

```jsx
<Route path="/profile" element={user ? <Profile user={user} setUser={updateUser} logout={logout} /> : <Navigate to="/login" />} />
```

覆盖 `/profile`、`/devices`、`/change-password`、`/change-email`、`/account-security`、`/two-factor`（`TwoFactorPage`：2FA 方法页签 + Passkey 凭据管理）、`/delete-account`、`/settings`。两条边界：

- 这里用的是 `<Navigate to="/login" />`（不带 `replace`），而后台守卫用的是 `replace`。未登录访问受保护前台页会在历史栈压入新条目。
- `Login` 不读取 `location.state`/`from`，登录成功后固定 `navigate('/')`，因此**没有「登录后回到原页面」**的体验；深链被踢到登录页后只能自己再点回去。

### 唯一的 OAuth 回落路由：`/auth/qq/callback`

这是公共树里唯一**既不判 `user`、也不属于常规页面**的路由：它是 QQ 互联授权完成后浏览器整页跳回来的落点，此刻会话还不存在，所以套 `user ? … : <Navigate>` 只会把刚拿到的 `code` 丢掉。`QQCallback` 用 `useEffect` 完成一次性的换取，并用 `exchangedRef` 顶住 React StrictMode 的双跑（否则同一个 `code` 会被提交两次）。

分支判定按顺序是：URL 带 `error`/`error_description` → `auth.qqLoginCancelled`；缺 `code` → `auth.qqCallbackInvalid`；`sessionStorage.qq_oauth_state` 与回跳 `state` 都存在但不相等 → `auth.qqStateMismatch`（防 CSRF，`QQLoginButton` 在跳转前把 `start` 返回的 `authUrl` 里的 `state` 存进这个键）；以上都过则 `POST /api/auth/qq/callback` 交 `{code, state}`，成功 `login(res.data)` 后 `navigate('/', { replace: true })`：`replace` 的作用是把带 `code` 的历史条目换掉，避免用户回退或刷新时重放一个已被消费的授权码。失败只把 `formatApiError` 的结果渲染成 `error-message` 并给一个回 `/login` 的链接，不会自动跳转。

两个容易踩空的前置条件：

- 这条路由仍然排在 `initializing` 门禁之后。`AuthContext` 的 `GET /api/auth/me` 没返回前页面只是一片 `common.loading`，所以「回调页看起来卡了几秒才换会话」是正常的；如果 `/me` 自己挂了，回调页会一直停在这个加载态。
- 部署侧必须把 `https://<前端域名>/auth/qq/callback` 登记为后端 `QQ_APPID` 配置里的 `redirect_uri`，否则 QQ 会带着错误码回到别的地址；`/api/auth/qq/start` 与 `/api/auth/qq/callback` 在后端未配置 `QQ_APPID`/`QQ_APPKEY` 时返回 501，`QQLoginButton` 会把后端文案透出到登录页错误区。

## 后台路由树

后台分支里有两条同路径 `/admin` 的声明，职责不同：

- `/admin` **跳板** `Admin`（`components/Admin.jsx`）：不渲染 UI，仅 `GET /api/admin/verify`，成功后 `navigate('/admin/dashboard', { replace: true })`，失败则 `navigate('/login', { replace: true })`。
- `/admin` **布局路由** `AdminLayout`：为 23 个子路径提供外壳（顶栏、返回、回到前台首页、登出）与 `Outlet`。

子路径按能力大致分四组，便于定位新增页面的位置：

| 分组 | 典型路径 | 路由级角色 |
| --- | --- | --- |
| 审核与内容 | `/admin/review`、`/admin/episode-trash`、`/admin/episodes`、`/admin/creator-profile` | `review`/`episode-trash` 为 `UP`，`episodes`/`creator-profile` 为 `ALL` |
| 内容与站点配置 | `/admin/categories`、`/admin/banners`、`/admin/announcements`、`/admin/site-content`、`/admin/friend-links` | 前两者 `UP`，其余 `SUPER` |
| 账号与安全运维 | `/admin/users`、`/admin/sessions`、`/admin/audit-logs`、`/admin/backup`、`/admin/email-settings`、`/admin/api-usage` | `SUPER` |
| 统计与主题 | `/admin/stats`、`/admin/analytics`、`/admin/themes`、`/admin/theme-review` | 统计/分析 `UP`，主题 `SUPER` |

后台树没有 `path="*"`，`NotFound` 只注册在公共树里；因此未声明的 `/admin/...` 路径不会显示 404 页，也不会渲染任何后台内容（`isAdminRoute` 已把公共树挡在门外）。

## 守卫链：三次 verify 与一层角色过滤

后台访问的校验被拆成若干层，每层都独立请求后端：

| 层 | 位置 | 触发 | 判定 | 失败行为 |
| --- | --- | --- | --- | --- |
| 会话初始化 | `AuthContext` | 任意路由、启动时 | `GET /api/auth/me` | `user=null`，`initializing=false`，页面照常渲染 |
| 入口跳板 | `Admin` | 精确访问 `/admin` | `GET /api/admin/verify` | `replace` 到 `/login` |
| 布局校验 | `AdminLayout` | 挂载时一次 | `GET /api/admin/verify`（`adminApi`） | `replace` 到 `/login`，`loading`/无 `admin` 时返回 `null` |
| 页面守卫 | `AdminGuard` | 每个子路由各包一个，`useEffect` 依赖 `location.pathname` 与 `roles` | `GET /api/admin/verify`（`skipRedirect: true`） | 未登录/无后台权限 → `<Navigate to="/login" replace />`；角色不足 → `<Navigate to="/admin/dashboard" replace />`；校验期间 `LoadingFallback` |
| 路由级角色 | `AdminGuard` 的 `roles` 参数 | 与上一步同一次 verify | 路由声明处传入 `ADMIN_ROLES_ALL` / `ADMIN_ROLES_UP` / `ADMIN_ROLES_SUPER` | 命中不足即回仪表盘 |
| 角色细分 | 各后台页面 | 挂载后 `useEffect` | 页面内再判 `admin.role !== 'superadmin'` | 静默改道 |
| 真实授权 | 后端 | 每个 `/api/admin/*` | cookie 会话 + 角色 | 401/403 |

因此首次进入 `/admin/dashboard` 会连续发生两次 `verify`（`AdminLayout` 先挂载并返回 `null`，成功后才渲染 `Outlet`，`AdminGuard` 随后才挂载），此后每切换一个后台子页面再由新的 `AdminGuard` 追加一次。守卫请求本身没有取消逻辑，快速连点会叠加多次 `verify`。

```mermaid
sequenceDiagram
    participant U as 浏览器
    participant AL as AdminLayout
    participant AG as AdminGuard
    participant BE as 后端 admin API
    U->>AL: 打开 /admin/dashboard
    AL->>BE: GET /api/admin/verify
    alt 校验通过
        BE-->>AL: 200 与 admin 对象
        AL->>AG: 通过 Outlet 渲染子路由
        AG->>BE: GET /api/admin/verify
        BE-->>AG: 200
        AG-->>U: 渲染 AdminDashboard
    else 校验失败
        BE-->>AL: 401 或 403
        AL->>U: navigate 到 /login 且 replace
    end
```

首次进入后台页面的校验顺序：布局先验一次，页面守卫再验一次，全部通过才渲染内容。

`AdminGuard` 的 `catch` 是无差别捕获：网络失败、离线、`/api/admin/verify` 5xx 与 401 走同一条路径，都会把用户送到 `/login`。对离线可用的 PWA 场景，这等于「断网即掉出后台」。verify 请求带 `skipRedirect: true`，避免拦截器的 401 整页跳转先于守卫自己的 `Navigate` 生效。

### 路由级角色矩阵

`AdminGuard` 接受 `roles` 数组，`App.jsx` 顶部用三个常量表达角色集合：`ADMIN_ROLES_ALL = ['creator','admin','superadmin']`、`ADMIN_ROLES_UP = ['admin','superadmin']`、`ADMIN_ROLES_SUPER = ['superadmin']`。verify 成功后被验者的 `role` 不在 `roles` 内即进入 `denied` 状态并 `replace` 回 `/admin/dashboard`，因此创作者不会看到用户管理、站点配置等超管页面的空壳。

| 角色集合 | 后台路由 |
| --- | --- |
| `ADMIN_ROLES_ALL` | `dashboard`、`episodes`、`creator-profile` |
| `ADMIN_ROLES_UP` | `categories`、`banners`、`review`、`episode-trash`、`reports`、`stats`、`feedback`、`analytics` |
| `ADMIN_ROLES_SUPER` | `users`、`creator-profiles`、`announcements`、`site-content`、`email-settings`、`audit-logs`、`backup`、`api-usage`、`friend-links`、`sessions`、`themes`、`theme-review` |

`roles` 以 `roles.join(',')` 的字符串作为 effect 依赖，避免调用方传入的数组字面量导致反复 verify；effect 内用 `cancelled` 标志阻止卸载后的 setState。路由级判定只减少一次无意义的页面挂载，后端仍然是最终授权方。

### AdminLayout 的额外职责

除布局与守卫，`AdminLayout` 还承担五件事，构成后台页面的隐式契约：

1. 通过 `<Outlet context={{ admin }} />` 把 `verify` 返回的 admin 对象下发给所有子页面。**所有后台页面都用 `useOutletContext()` 读取 `admin`**，因此新页面必须声明为布局路由的子路由，否则解构 `null` 会直接抛错。
2. 每 5 分钟 `POST /api/user-sessions/heartbeat`，让后台常驻标签页不会因会话闲置被判失效。
3. 登出：`POST /api/admin/logout` 后清空 `admin`，经 `clearClientData()` 清掉 `localStorage` 快照与全部 Cache Storage（与前台 `AuthContext.logout` 共用同一工具），再 `replace` 到 `/login`。
4. 角色化侧栏：`NAV_GROUPS` 把入口分成概览、内容管理、审核与治理、用户管理、主题外观、数据与系统六组，每项标注允许角色，渲染前按当前 `admin.role` 过滤掉无权项与空组。
5. 后台画布：挂载时给 `document.body` 加 `admin-light` 类（后台固定浅色主题，让 Arco 组件与 portal 继承同一套变量），同时把 `document.body` 的底部内边距临时置 0，避免前台为固定页脚预留的空白在后台露出；样式来自按需导入的 Arco 组件 CSS 与项目自有 `src/styles/admin.css`（旧的 `src/admin-kit/` 已整体删除）。

角色差异同时体现在导航层：`NavBar` 的「更多」菜单只在 `user.role` ∈ `{admin, superadmin, creator}` 时给出 `/admin/dashboard` 入口，`AdminDashboard` 再按 `admin.role` 决定展示哪些卡片（审核管理/剧集回收站等 ADMIN_UP 卡片对创作者隐藏，与侧栏口径一致），`AdminLayout` 侧栏按同一套角色集合过滤。角色显示名约定：superadmin=站点管理员（Site Admin）、admin=内容管理员（Content Admin）。这些是可见性过滤，不是安全边界。

## 守卫与后端授权的关系

前端的三层 `verify` 与逐页 `superadmin` 判定，只决定「是否渲染界面」。真正拦截在服务端，配合 `axiosConfig.js` 的全局拦截器：

- `axios.defaults.withCredentials = true`，认证靠 httpOnly cookie；`adminApi` 只是一层透传封装，不附加额外 header（仅请求拦截器为非 GET 补 `X-XSRF-TOKEN`）。
- 401：若当前 `pathname` 以 `/admin` 开头则无条件整页跳 `/login`；前台路径在 `/login`、`/register`、`/reset-password` 上不跳。期间会清空 `localStorage.user` 并派发 `auth:session-expired`。
- 419 走 refresh-token 重试，失败后同样落到登出与跳转逻辑。
- 403 且响应体带 `forceEmailChange` 时，不做跳转，而是标记用户并派发 `auth:force-email-change`。
- 5xx 派发 `api-error` 事件。

因此「守卫失效」的最坏后果是看到一个空列表或错误提示，拿不到越权数据。修改访问控制的正确落点是后端角色判定；前端只需保持与之一致的导航体验。

## 页面标题：getRoutePageTitleKey

`getRoutePageTitleKey(pathname)` 是一个模块内的纯映射函数，把路径翻译成 i18n key，供 `AppContent` 的 effect 设置 `document.title`（`${页面标题} - ${站点名}`，无匹配时只写站点名），同一 effect 里还会同步 favicon。它依赖 `siteSettingsData`，设置未加载时直接跳过。

映射规则：

| 规则 | 例子 | 说明 |
| --- | --- | --- |
| 后台按前缀匹配 | `/admin/creator-profiles/x` → `pageTitle.adminCreatorProfiles` | 子路径继承列表页标题 |
| 公共多为精确匹配 | `/settings` → `pageTitle.settings` | 少一个字符就落到 `null` |
| 参数化路径用前缀 | `/episode/`、`/shared-folder/`、`/creator/` | 预留子路径 |
| 声明顺序即优先级 | `creator-profiles` 先于 `creator-profile`；`theme-review` 先于 `themes` | 更具体的前缀必须写在更宽前缀之前 |
| 共用标题 | `/login` 独占 `pageTitle.login`（原 `/verify-device` 路由已移除） | —— |

它是与路由表**完全独立的第二份清单**，两者没有共享常量，所以新增页面时最容易漏的就是这里：漏了不报错，只是浏览器标签显示站点名。

## lazy 与 Suspense 边界

除首页、`EpisodeDetail`、`Login`、`Register`、`NotFound` 等少量首屏组件外，页面全部用 `React.lazy(() => import(...))` 动态加载；`SitePage` 是命名导出模块，通过 `.then(m => ({ default: m.PrivacyPage }))` 之类的映射转成默认导出后再 lazy。

两条 Suspense 边界各自包住自己的 `Routes`，`fallback` 都是 `LoadingFallback`（内部用 `useI18n` 读取 `common.loading`，因此必须在 `I18nProvider` 之下）。`NavBar`、`AnnouncementBanner`、`FooterBeian`、浮层都不在 Suspense 内，所以切页时只有内容区回退到加载态，外壳保持稳定；后台树没有外壳，加载态占满整页。

## forceEmailChange 与 force2FASetup 全局拦截层

这是把「会话状态」和「路由分区」耦合在一起的机制，链路分三段：

1. 后端在写操作上返回 `403` 且响应体含 `forceEmailChange`。`axiosConfig` 的响应拦截器把 `localStorage.user.forceEmailChange` 置真并派发 `auth:force-email-change`。
2. `AuthContext` 监听该事件，把 `user.forceEmailChange` 置真；同型的 `force2FASetup` 标记来自登录/`/me` 响应（admin/superadmin 未开启 2FA），由 `AuthContext` 快照与刷新合并携带。
3. `AppContent` 的公共分支据此渲染两个互斥优先级的阻断浮层：`user?.forceEmailChange && <ForceEmailChange />`（不可关闭的 `Modal`，强制提交 `PUT /api/auth/change-email`，成功后解除拦截）；`user?.force2FASetup && !user?.forceEmailChange && <Force2FASetup />`（强制 TOTP 注册模态，后端 force2FASetup 门禁同步拦截其余写操作）。**邮箱优先于 2FA**，两者同时命中时只显示改邮箱。

关键限制：`ForceEmailChange`、`Force2FASetup` 与 `apiError` 提示条都写在公共分支的返回值里，后台分支提前 `return` 了。所以超管在 `/admin/*` 上被后端拦截时，**弹窗和 5xx 提示都不会显示**，只有写操作失败；要等回到前台页面才会看到强制改邮箱/强制设置 2FA 对话框。修改这段渲染位置时务必同步考虑后台树。

## 新增页面时的同步清单

添加一个页面要同时改动四处，缺一处就是静默降级：

| 步骤 | 位置 | 遗漏后果 |
| --- | --- | --- |
| 1. `lazy` 引入 | `App.jsx` 顶部 | —— |
| 2. 声明 `<Route>` | 公共树扁平声明；后台树加在 `/admin` 布局路由的子路径下并包 `AdminGuard` | 直接 404 或进入后台后空屏 |
| 3. 补 `getRoutePageTitleKey` | `App.jsx` 的映射函数，顺序靠前放更具体的规则 | 标签页标题退化为站点名 |
| 4. 加入口 | 前台 `NavBar` 菜单或 `AdminDashboard` 卡片 | 页面存在但无人可达 |
| 5. 外部回跳（仅 OAuth 类） | 路由本身 + `sessionStorage` 里的 `state` 键 | 后端 `redirect_uri` 未登记则回不到本页；缺 `state` 比对则失去 CSRF 防护 |

受保护的前台页面沿用 `user ? <Page /> : <Navigate to="/login" />`；后台页面在路由声明处给 `AdminGuard` 传 `roles`（`ADMIN_ROLES_ALL` / `ADMIN_ROLES_UP` / `ADMIN_ROLES_SUPER`），与后端 handler 的角色要求保持一致，页面内再保留既有的 `admin.role !== 'superadmin'` 兜底（`AdminUsers`、`AdminBackup`、`AdminApiUsage`、`AdminThemeReview`）。新增页面还要在 `src/locales` 中补 `pageTitle.*` 与页面文案 key，并在 `AdminLayout` 的 `NAV_GROUPS` 里登记入口与角色。

## 已知边界与粗糙处

- `App.jsx` 导入了 `AdminErrorBoundary`，但两棵路由树都没有用它包裹；后台页面异常仍由 `App()` 根部的全局 `ErrorBoundary` 兜底，刷新即整页重载。
- `/auth/qq/callback` 没有进 `getRoutePageTitleKey`，所以回调页的标签标题是站点名，这正是「新增路由要补映射」那条规则的一次现成遗漏。
- 后台树缺少 `*` 兜底路由，未知 `/admin/...` 表现为空白而非 404。
- 页面内 `superadmin` 判定读的是 `verify` 返回的 admin 快照。后台期间角色被改动，要等下一次 `verify`（即下一次后台导航或刷新）才会生效。
- 后台页面无法假设 `AnnouncementBanner`、`InstallPrompt`、离线指示等前台浮层存在；需要这类能力时要显式在后台树补挂。

进一步阅读：后台各页职责见[管理后台](../systems/admin-console.md)，登录、双因子与设备信任流程见[认证与账号](../systems/auth-and-account.md)，cookie 刷新与 CSRF 细节见[HTTP 请求与会话生命周期](http-and-session.md)。
