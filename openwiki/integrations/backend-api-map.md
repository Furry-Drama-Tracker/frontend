---
type: reference
title: "后端契约地图（API 分组与错误语义）"
description: "以 src/utils/apiEndpoints.js 为索引的前端消费面清单：认证、剧集、用户内容库、通知 SSE、主题、站点内容、后台 Refine 资源映射与错误码语义，并标注 429 限流、剧集媒体开关与单集链接审核等 2026-12 新增契约。"
tags: [api-contract, endpoints, error-semantics, csrf, refine, media-review]
openwiki_generated: true
sources:
  - id: openwiki-source-b60ceaf48fd6cd2af5937725
    resource: repo://esa.jsonc
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-1fe4306a261748bda5b78973
    resource: repo://src/App.jsx
  - id: openwiki-source-58fe76657644a586e9a1d83d
    resource: repo://src/components/AccountSecurity.jsx
  - id: openwiki-source-0fe51cf87ce784a82297c756
    resource: repo://src/components/AdminApiUsage.jsx
  - id: openwiki-source-c9f5ee9572db408c5720db23
    resource: repo://src/components/AdminBackup.jsx
  - id: openwiki-source-23fd220365cc63dc831c29e4
    resource: repo://src/components/AdminEmailSettings.jsx
  - id: openwiki-source-602012ce5f31c1a198602c86
    resource: repo://src/components/AdminEpisodes.jsx
  - id: openwiki-source-d0c941a46f54372af2fc3ea2
    resource: repo://src/components/AdminFeedback.jsx
  - id: openwiki-source-11c92b2033df029713925335
    resource: repo://src/components/AdminLayout.jsx
  - id: openwiki-source-3739c7ad76ebd944dc04aa97
    resource: repo://src/components/AdminReview.jsx
  - id: openwiki-source-c4a2ade1820d6e35c826fcde
    resource: repo://src/components/AdminSiteContent.jsx
  - id: openwiki-source-90df6398a9bdee1975095452
    resource: repo://src/components/AdminUsers.jsx
  - id: openwiki-source-4e37b1e20cb72fa7128c5bba
    resource: repo://src/components/BannerCarousel.jsx
  - id: openwiki-source-285a5179c11e9744d8e7e9e1
    resource: repo://src/components/DeleteAccount.jsx
  - id: openwiki-source-8e2cf47532f4659008db992a
    resource: repo://src/components/EpisodeDetail.jsx
  - id: openwiki-source-a66c99cb4af007aef4a2b7ca
    resource: repo://src/components/FolderShareModal.jsx
  - id: openwiki-source-1d160b0a5a99aa918edefd21
    resource: repo://src/components/ForceEmailChange.jsx
  - id: openwiki-source-4fe1d4794a529775b2f37ec1
    resource: repo://src/components/Home.jsx
  - id: openwiki-source-0563314e4e01b2956353b034
    resource: repo://src/components/Login.jsx
  - id: openwiki-source-1da4a02941128bfa6b293d67
    resource: repo://src/components/Profile.jsx
  - id: openwiki-source-d3a55d81ddd0837a36ac0285
    resource: repo://src/components/SharedFolder.jsx
  - id: openwiki-source-30bd62f5fd6623d324513d0d
    resource: repo://src/components/SingleEpisodeManager.jsx
  - id: openwiki-source-7e928ce9bc440cb586b778ee
    resource: repo://src/components/ThemeColorPicker.jsx
  - id: openwiki-source-60afaaf20197f317d132c4b1
    resource: repo://src/components/ThemeEditorModal.jsx
  - id: openwiki-source-3613a5a0b10b3bb26c6d63a8
    resource: repo://src/components/ThemeWorkshop.jsx
  - id: openwiki-source-3e3cca2b994f3eee9e9afa07
    resource: repo://src/components/TranslatableText.jsx
  - id: openwiki-source-34d0caaf874aa56fa84329b1
    resource: repo://src/components/TwoFactorPage.jsx
  - id: openwiki-source-8648ccdfa2e22601aa1af4f4
    resource: repo://src/components/UpdateCalendar.jsx
  - id: openwiki-source-a43f536adabeb8d0bed5bda9
    resource: repo://src/components/UserDevices.jsx
  - id: openwiki-source-9793b3dd98a0e62ec68a07c3
    resource: repo://src/contexts/AuthContext.jsx
  - id: openwiki-source-52f73cb87517cf05f876b0b4
    resource: repo://src/contexts/SiteSettingsContext.jsx
  - id: openwiki-source-8a340c1c334700f536c603ec
    resource: repo://src/hooks/useNotifications.js
  - id: openwiki-source-a544d9175c9e4aab37a117b0
    resource: repo://src/hooks/usePushNotifications.js
  - id: openwiki-source-c2c0ea0f423d599c75fe6a63
    resource: repo://src/hooks/useTranslation.js
  - id: openwiki-source-6f6201efb098b41d8f54920f
    resource: repo://src/main.jsx
  - id: openwiki-source-254119f695d9c1c6bc387805
    resource: repo://src/utils/adminApi.js
  - id: openwiki-source-397248f5d0f5e1b6d6a02a0d
    resource: repo://src/utils/apiBase.js
  - id: openwiki-source-da4b9cb7c816d661a449ffcf
    resource: repo://src/utils/apiEndpoints.js
  - id: openwiki-source-37ca2d167bb7e856d4f1a11c
    resource: repo://src/utils/axiosConfig.js
  - id: openwiki-source-4846c3b27b770d3975fb2c4e
    resource: repo://src/utils/deviceInfo.js
  - id: openwiki-source-091078cd4f585582a9efba7a
    resource: repo://src/utils/offlineQueue.js
  - id: openwiki-source-56ece19ff58ff888bdcfad24
    resource: repo://src/utils/refineDataProvider.js
  - id: openwiki-source-581dc5746c844c4ee0b781c7
    resource: repo://vite.config.js
generated: { by: "workbuddy", at: "2026-12-09T18:11:17.720Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-09T18:11:17.720Z
---


# 后端契约地图（API 分组与错误语义）

本仓库只有前端，后端是独立的 [Furry-Drama-Tracker/backend](https://github.com/Furry-Drama-Tracker/backend)（Go + Gin，README 标注为 Express 后端的 Drop-In 重写）。前端从不引入后端 SDK、也没有 OpenAPI/类型定义：**后端契约完全由字符串 URL、请求体字段与状态码约定隐式表达**。[src/utils/apiEndpoints.js](../../src/utils/apiEndpoints.js) 是唯一集中登记的端点清单，也是本页的索引；但它只是"索引"，不是完整真源：注册表里有整组条目（`ADMIN`）从未被引用，而真正在用的后台端点和若干关键端点（`/api/auth/refresh`、`/api/auth/sse-ticket`、`/api/translate` 等）只以组件内字面量存在。

因此改动任何一端都要双向核对：注册表 ↔ 组件内字面量 ↔ 后端路由；本页无法从前端代码确认的后端行为一律标注"待后端核对"。HTTP 层的机制细节（CSRF 预热、双 token 刷新、并发合并）见[HTTP 层、CSRF 与双 Token 刷新](../architecture/http-and-session.md)，会话与账号流程见[认证与账号体系](../systems/auth-and-account.md)。

## 调用通道与拓扑

后端交互有三条通道，只有第一条经过拦截器链：

```mermaid
flowchart TD
  A["组件 / Hook / Context"] --> B["import API from utils/apiEndpoints"]
  A --> C["内联字面量 '/api/...'"]
  B --> D["全局 axios 单例 + 拦截器链"]
  C --> D
  A --> E["原生 fetch：数据导出"]
  A --> F["EventSource：通知流"]
  D -->|"开发：Vite proxy"| G["http://localhost:5000"]
  D -->|"生产同域：nginx 反代（空基址）"| H["同源 /api 与 /uploads"]
  D -->|"生产默认：直连后端源站"| I["https://fdt-api.xiedada.net（需 CORS 与跨站 cookie）"]
  E --> J["后端 /api/users/export-my-data"]
  F --> K["后端 /api/notifications/stream?ticket=..."]
```

该图说明：注册表与内联字符串最终汇入同一个 axios 单例（因此共享 CSRF 头、401/419 刷新与 5xx 提示），而 `fetch` 与 `EventSource` 两条通道必须自行承担这些职责。

两条例外通道的具体代价：

- **原生 `fetch`**（`AccountSecurity` 的数据导出）只显式传 `credentials: 'include'` 与 `getAuthHeaders()`（后者恒返回 `{}`），因此既没有 `X-XSRF-TOKEN`（GET 本不需要）、也没有 `X-Requested-With`，会话失效时不会触发自动刷新或跳转，失败只落到组件内的 `profile.exportDataFailed` 文案。
- **`EventSource`** 不受 axios 拦截器管辖，也无法自定义请求头，于是后端提供了 ticket 式鉴权（见[通知与 SSE](#通知与-sse-ticket)）。
- **整页跳转**（QQ 互联）严格说不是请求通道，但它是唯一会让浏览器离开 SPA 的契约面：`GET /api/auth/qq/start` 走 axios 拿 `authUrl`，随后 `window.location.assign` 直接跳到 QQ 授权域，回来时才由回调页 `POST /api/auth/qq/callback` 接上。跳出去的那一段既没有拦截器也没有 CSRF 头，跨域校验完全依赖由 `sessionStorage` 保管的 `state`。

## 部署拓扑：开发代理、同域反代与跨域直连

所有端点都以 `/` 开头的字面量书写，浏览器把它们解析为**同源路径**；各拓扑靠"谁来接管这些路径"区分：

| 拓扑 | 前端侧配置 | 浏览器看到的请求 | 要点 |
| --- | --- | --- | --- |
| 开发 | `vite.config.js` 的 `server.proxy`（端口 3000，被占用时 Vite 顺延到 3001/3002，后端默认 CORS 白名单已覆盖） | `http://localhost:3000/api/...`、`/uploads/...` | 代理到 `http://localhost:5000`，`changeOrigin: true`；dev 响应头 `Cache-Control: no-store`；PWA `devOptions.enabled: false`，开发期无 Service Worker 缓存 |
| 生产同域（自建推荐） | `VITE_API_BASE_URL=''` | `https://example.com/api/...` | nginx `location /api/` 与 `location /uploads/` 直接 `proxy_pass` 到后端，不做路径重写（后端必须自己吃掉 `/api` 前缀）；`location /` 用 `try_files $uri $uri/ /index.html` 做 SPA 回退 |
| 生产跨域（线上默认） | 不设变量，走 `DEFAULT_API_BASE_URL` | `https://fdt-api.xiedada.net/api/...` | `esa.jsonc` 只声明纯静态托管与 SPA 回退，**边缘函数反代已删除**（`edge/api-proxy.js` 不再存在）；后端需放行前端源的 CORS 与跨站 cookie（`SameSite=None; Secure`），`/uploads/...` 由 `assetUrl()` 补全为源站 |
| 指向测试后端 | `VITE_API_BASE_URL=https://fdt-api-test.xiedada.net` | 同上 | 只有 `VITE_` 前缀变量会进客户端产物；ESA 侧该变量配在控制台「函数变量」并需重新发布版本 |

**跨域已经不是「待接线」状态。** `axiosConfig.js` 在模块顶层判断 `API_BASE_URL` 非空就赋值 `axios.defaults.baseURL`，而 `API_BASE_URL` 本身在 `src/utils/apiBase.js` 里算：`VITE_API_BASE_URL` 显式设置就用它（空串 = 强制同源），未设置时生产环境取硬编码默认值 `https://fdt-api.xiedada.net`、开发环境留空走 Vite proxy。因此线上默认就是跨域直连，切换同域只需用空串构建。代价是**同一个默认值存在两处**（`vite.config.js` 的 `DEFAULT_API_BASE_URL` 与 `apiBase.js` 的同名常量，前者供 `index.html` 注入使用），改源站必须两处同改，否则 CSP 的 `connect-src`、RSS 链接与 axios 会指向不同域名。

`/uploads` 是独立的静态资源前缀，开发代理、nginx 与 Service Worker 三处都要单独记住它；跨域下它由 `assetUrl()` 补全，绕过 axios 的请求（SSE、Altcha 挑战、fetch 下载）由 `apiUrl()` 补全；两者都在 `apiBase.js`，任何新增的直连通道都要经过它们，否则请求会打到前端域名上。

## 注册表的形状

`src/utils/apiEndpoints.js` 默认导出一个 `API` 对象，按领域分组，两种取值形式：

- **字符串常量**：无路径参数的端点（`AUTH.LOGIN`、`EPISODES`、`NOTIFICATIONS.UNREAD_COUNT`）。
- **工厂函数**：带路径参数，调用方自己传 id（`THEMES.DETAIL(id)`、`NOTIFICATIONS.MARK_READ(id)`、`STATS.RECOMMENDATIONS(id)`、`USER_SESSIONS.UPDATE_NAME(id)`、`ADMIN.SITE_CONTENT(key)`）。

分组覆盖：`AUTH`、`TWOFACTOR`、`PASSKEYS`、`EPISODES`、`SERIES`、`USERS`、`WALLPAPERS`、`THEMES`、`FAVORITES`、`FOLLOWS`、`HISTORIES`、`RATINGS`、`FOLDERS`、`NOTIFICATIONS`、`ADMIN`、`STATS`、`USER_SESSIONS`，以及扁平常量 `TRANSLATE_BATCH`、`FEEDBACK`、`REPORTS`、`FRIEND_LINKS`、`CREATOR_PROFILES`、`HEALTH`。`AUTH` 这一轮新增了 `QQ_STATUS`、`QQ_START`、`QQ_CALLBACK` 三个 QQ 互联条目。

实际引用情况并不均衡，这决定了"改注册表是否安全"：

| 分组 | 引用现状 |
| --- | --- |
| `THEMES` / `WALLPAPERS` / `NOTIFICATIONS` / `AUTH` / `USERS` / `USER_SESSIONS` / `RATINGS` / `FOLDERS` / `EPISODES` / `STATS` | 主体端点被组件按需引用，但同组仍有空转条目（`THEMES.UPLOAD_WALLPAPER`、`THEMES.SET_DEFAULT`、`AUTH.CSRF_TOKEN`、`NOTIFICATIONS.LIST` 原样） |
| `ADMIN` | `ADMIN.LOGIN` 已删除；整组其余条目未被任何组件引用，后台实际用的是 `adminApi` + 内联字面量 |
| `FAVORITES` / `FOLLOWS` / `HISTORIES` / `SERIES` / `TRANSLATE_BATCH` / `FEEDBACK` / `REPORTS` / `FRIEND_LINKS` / `CREATOR_PROFILES` / `HEALTH` | 扁平常量基本空转，对应调用全部写在内联字符串里 |

`adminApi` 本身不是一套独立客户端：它只是把 `get/post/put/delete/patch` 转发给全局 `axios`，`getAdminToken()`/`getAdminData()` 恒返回 `null`：管理端鉴权同样只靠 httpOnly cookie，没有 `Authorization` 头可注入。

## 端点分组

以下表格按"前端实际发出的请求"整理：路径来自注册表或组件内字面量，方法取自调用点。未标方法的行表示只确认了路径、方法待后端核对。

### 认证、CSRF 与用户会话

| 端点 | 方法 | 消费方 | 说明 |
| --- | --- | --- | --- |
| `/api/auth/login` | POST | `Login` | 请求体含 `identifier`（用户名或邮箱，含 @ 按邮箱分流；兼容旧 `email` 字段）+ `deviceInfo` + `altcha`；响应分支见[错误与分支语义](#错误与分支语义) |
| `/api/auth/login-2fa` | POST | `Login`（`AUTH.LOGIN_2FA`） | 二步验证第二步，提交 `identifier`/`twoFactorToken`/`twoFactorChallenge`/`method`（`totp`/`emailOtp`） |
| `/api/auth/passkey/options`、`/api/auth/passkey/verify` | POST | `Login`（`AUTH.PASSKEY_OPTIONS/VERIFY`） | Passkey 单因素登录仪式：`identifier` 可空走可发现凭据模式；开 2FA 也不再挑战第二因素 |
| `/api/auth/qq/status`、`/api/auth/qq/start`、`/api/auth/qq/callback` | GET / GET / POST | `Login`（经 `QQLoginButton`）、`QQCallback` | QQ 互联三段式：`status` 供登录页判断是否显示按钮；`start` 返回 `{ authUrl }`，前端把其中的 `state` 存进 `sessionStorage.qq_oauth_state` 后整页跳转；`callback` 收 `{ code, state }` 换会话，返回登录响应体（与密码登录同构，直接喂给 `login()`）。后端未配置 `QQ_APPID`/`QQ_APPKEY` 时 `start`/`callback` 返回 **501**，前端把后端文案透出到登录页错误区 |
| `/api/auth/register` | POST | `Register` | 含 altcha 载荷 |
| `/api/auth/logout` | POST | `AuthContext.logout` | 失败被吞掉，前端仍清本地快照 |
| `/api/auth/me` | GET | `AuthContext` 启动与 `visibilitychange` | 带 `params._t = Date.now()` 破缓存与 `skipRedirect: true` |
| `/api/auth/verify-email`、`/api/auth/resend-verification`、`/api/auth/resend-verification-by-email` | POST | `Login`、`Register`、`VerifyEmail`、`Profile` | 后两个是"按当前用户"与"按邮箱（含 altcha）"两种重发 |
| `/api/auth/forgot-password`、`/api/auth/reset-password` | POST | `Login` | 重置用 `token` + `newPassword` |
| `/api/auth/change-password`、`/api/auth/change-email` | PUT | `ChangePassword`、`ForceEmailChange` | 改邮箱成功返回新 `email`，前端随后把 `isEmailVerified=false`、`forceEmailChange=false` |
| `/api/auth/request-email-change`、`/api/auth/verify-email-change` | POST | `ChangeEmail`、`VerifyEmailChange` | 双确认换邮箱流程 |
| `/api/auth/deletion-status`、`/api/auth/request-deletion`、`/api/auth/cancel-deletion` | GET / POST / POST | `DeleteAccount` | 注销申请与冷静期状态；request-deletion 请求体现在携带 `{ password }`，由服务端校验密码（前端已移除「先调 login 自验」的旧步骤，密码错误直接回退到输入步） |
| `/api/auth/email-notification-prefs` | PUT | `Settings` | 请求体是 `{ [偏好键]: 新值 }` 的单字段补丁 |
| `/api/auth/refresh`、`/api/auth/sse-ticket` | POST / GET | `axiosConfig`、`useNotifications` | **两者都不在注册表**；refresh 见 [HTTP 层](../architecture/http-and-session.md)，ticket 见下文 |
| `/api/csrf-token` | GET | `axiosConfig` 预热与 `fetchCsrfToken()` | 注册表登记为 `AUTH.CSRF_TOKEN` 但拦截器硬编码字面量；响应 `{ csrfToken }` |
| `/api/2fa/enable`、`/api/2fa/verify-enable`、`/api/2fa/disable`、`/api/2fa/verify` | POST | `TwoFactorPage`、`Force2FASetup`（注册表 `TWOFACTOR` 分组） | enable 响应含 `secret`/`secretBase32`/`backupCodes`/`otpauthUrl`；disable 角色门控（admin/superadmin 403） |
| `/api/auth/2fa/email-otp/send` | POST | `TwoFactorPage`、`Login`（`TWOFACTOR.EMAIL_OTP_SEND`） | 凭 `twoFactorChallenge` 发送邮箱 OTP 第二因素（仅已验证邮箱） |
| `/api/passkeys`、`/api/passkeys/register/options`、`/api/passkeys/register/verify?ceremonyKey=&name=`、`/api/passkeys/:id` | GET / POST / DELETE | `TwoFactorPage`（注册表 `PASSKEYS` 分组） | Passkey 凭据管理：注册仪式需 `currentPassword` 密码再认证 |
| `/api/users/login-name`、`/api/users/check-login-name?name=` | PUT / GET | `Profile`（`USERS.LOGIN_NAME/CHECK_LOGIN_NAME`） | 用户名改名（`newLoginName` + `currentPassword` 密码再认证，冷却/保留期由后端返回）与改名前预检 `{available, reason}` |

用户会话是 `AuthContext` 与后台共用的"在线设备"契约：

| 端点 | 方法 | 说明 |
| --- | --- | --- |
| `/api/user-sessions/create` | POST | 启动时 `/api/auth/me` 成功后立即创建，载荷 `{ screenWidth, screenHeight, language }`；失败重试一次（间隔 1s） |
| `/api/user-sessions/heartbeat` | POST | `AuthContext` 每 5 分钟一次且页面 `hidden` 时跳过；`AdminLayout` 也复用同一端点 |
| `/api/user-sessions/my`、`/api/user-sessions/my/all` | GET / DELETE | 我的设备列表 / 全部下线 |
| `/api/user-sessions/:id`、`/api/user-sessions/:id/name` | DELETE / PUT | 单设备下线、重命名（`{ deviceName }`） |
| `/api/user-sessions/all`、`/api/user-sessions/admin/:id`、`/api/user-sessions/admin/user/:userId/all` | GET / DELETE / DELETE | 后台会话管理（内联，未注册） |

### 剧集、单集与内容读取

内容侧路径层级值得记住，因为单集不是独立顶层资源：

| 端点 | 方法 | 说明 |
| --- | --- | --- |
| `/api/episodes` | GET / POST | 列表与创建共用；列表查询参数为 `search`、`category`、`sort`、`order`、`status`、`tag`、`minRating`、`year`、`page`、`limit` |
| `/api/episodes/:id` | GET / PUT / DELETE | 详情、更新、删除 |
| `/api/episodes/:id/user-status` | GET | 登录态聚合：`isFollowing`、`followedAtEpisodes`、`watchedEpisodes`、`score`、`isFavorite` |
| `/api/episodes/:id/view`、`/api/episodes/single/:id/view` | PUT | 播放量上报（详情页与点开播放各一次） |
| `/api/episodes/:id/episodes`、`/api/episodes/single/:id` | POST / PUT·DELETE | 在剧集下增删改单集 |
| `/api/episodes/upload` | POST | 图片上传（multipart），响应 `{ url }` |
| `/api/episodes/search`、`/api/episodes/search-suggestions`、`/api/episodes/popular-tags` | GET | 搜索框、搜索建议、标签云 |
| `/api/episodes/:id/resubmit` | POST | 被驳回后重新提交审核 |
| `/api/episode-trash`、`/api/episode-trash/:id/versions`、`/api/episode-trash/:id/restore`、`/api/episode-trash/:id` | GET / GET / PUT / DELETE | 回收站列表、版本、恢复、彻底清除（内联） |
| `/api/versions/:episodeId`、`/api/versions/:episodeId/diff/:v1/:v2`、`/api/versions/:episodeId/rollback/:version` | GET / GET / POST | 版本历史与回滚（内联） |
| `/api/series` | — | 注册表登记，组件未直接引用 |
| 分类与轮播 | 分类：`GET·POST /api/categories`、`PUT·DELETE /api/categories/:id`；轮播：`GET /api/banners`、`GET /api/banners/all`、`POST /api/banners`、`PUT·DELETE /api/banners/:id`（均内联） |
| `/api/activity`、`/api/activity/public` | GET | 动态时间线（我的 / 公开），回应 `{ activities, totalPages }` |
| `/api/stats/calendar?year=&month=` | GET | 更新日历；年视图省略 `month` |

`GET /api/episodes/:id` 还有一个**响应头契约**：待审核/未通过的剧集，后端返回 `X-Robots-Tag`，前端同时动态插入 `<meta name="robots" content="noindex, nofollow">` 作为 SPA 端兜底（`EpisodeDetail` 注释明确"后端同样对该情形返回响应头"）。

**剧集 / 单集写入已移除 Altcha 载荷，改为媒体开关与链接审核。** `POST /api/episodes`、`PUT /api/episodes/:id`、`POST /api/episodes/:id/episodes`、`PUT /api/episodes/single/:id` 的请求体不再带 `altcha`，`AdminEpisodes` 编辑页也不再挂载 `CaptchaWidget`；登录、注册、反馈、举报、换绑邮箱等表单仍保留 CAPTCHA。媒体写入受单集查询 `GET /api/episodes/:id?manage=1`（带 `viewer=admin._id`）返回的 `episodeMediaEnabled` 开关约束：为真才能写 `extraVideos`（花絮/预告）与单集 `coverImage`（16:9、960×540 上传），否则前端报 `adminEpisodes.mediaUnavailable`。

创作者提交单集播放链接或新封面走审核而非立即生效：请求体带 `linkReviewRevision`（取 `linkReview.revision`），新值进 `linkReview`（`revision`/`status`/`note`），由管理员通过新增的 Refine 资源 `review-single-links` 在「单集链接」页签审核（`PUT /api/review/single-links/:id`，体含 `mediaReview: true`、`revision`、`status`、`note`，驳回必须填 note）；服务端未返回 `singleLinkReviewEnabled` 时创作者带链接提交会被前端拦为 `adminEpisodes.linksReviewUnavailable`。管理员直接改链接立即生效，若该单集有 `linkReview` 会提示覆盖审核值。更新走 `$set` 语义，未变化的 `coverImage` / `platformLinks` 会被前端省略以保持原值。

### 用户内容库：收藏、文件夹、历史、关注、评分

| 端点 | 方法 | 说明 |
| --- | --- | --- |
| `/api/favorites/add`、`/api/favorites/remove` | POST | 体 `{ episodeId, folderId? }`；`folderId` 缺省即"未分类" |
| `/api/favorites/list`、`/api/favorites/counts` | GET | `list` 用 `folderId=null` 取未分类；`counts` 给侧栏计数 |
| `/api/folders?type=favorite`、`/api/folders` | GET / POST | 文件夹列表（按类型过滤）与新建（`{ name, type }`） |
| `/api/folders/:id`、`/api/folders/:id/items`、`/api/folders/:id/items/:episodeId` | PUT·DELETE / POST / DELETE | 重命名、加入条目、移出条目 |
| `/api/folders/:id/share`、`/api/folders/share-unclassified` | POST | 生成分享，响应 `{ shareToken }` |
| `/api/folders/shared/:shareToken` | GET | 公开读取分享内容；`404` 映射为"分享不存在"文案 |
| `/api/saved-folders`、`/api/saved-folders/:id` | GET·POST / DELETE | 保存他人分享的文件夹（内联，未注册） |
| `/api/histories/list`、`/api/histories/record`、`/api/histories/continue-watching`、`/api/histories/:episodeId` | GET / POST / GET / DELETE | `record` 体 `{ episodeId, episodeNumber }`；`continue-watching` 供首页"继续观看" |
| `/api/follows/add`、`/api/follows/remove`、`/api/follows/list` | POST / POST / GET | `add` 响应带 `followedAtEpisodes`，用于显示"从第几集开始追" |
| `/api/ratings`、`/api/ratings/:episodeId` | POST / DELETE | 打分与撤销；响应回 `{ averageRating, ratingCount }` 让详情页局部刷新 |

用户内容库还承载了唯一一处离线写操作：评分失败且 `navigator.onLine === false` 时把 `{ method: 'post', url: '/api/ratings', data }` 压入 `offline_queue`，联网后由 `AuthContext` 监听 `online` 事件回放。队列里存的是**字面量 URL**，改路径会让历史排队动作永久失败（重试 3 次后丢弃，24 小时过期）。

### 通知与 SSE ticket

通知是唯一一条长连接契约，也是唯一"鉴权不靠请求头"的地方：

```mermaid
sequenceDiagram
    participant Hook as useNotifications
    participant Ax as axios
    participant Srv as 后端 API
    participant ES as EventSource

    Hook->>Ax: GET /api/auth/sse-ticket
    Ax->>Srv: 自动携带 httpOnly cookie
    Srv-->>Ax: ticket 字符串
    Hook->>ES: new EventSource /api/notifications/stream?ticket=...
    ES->>Srv: 建立 SSE 连接
    Srv-->>ES: event notification 携带 unreadCount
    ES-->>Hook: 直接采用该未读数为准
    ES-->>Hook: onerror 关闭连接
    Hook->>Hook: 指数退避重连，最多 5 次
    Note over Hook,Ax: 同时每 60 秒 GET unread-count 兜底
```

该图刻画 ticket 换取与断线重连：ticket 由 cookie 认证换取，SSE 连接本身只带查询参数；重连复用同一个 `connectSSE`，因此每次重连都会重新取一枚 ticket，而 ticket 获取失败与 SSE 报错共用同一套退避计数（上限 5 次，延迟 `5s × 1.5^n` 封顶 60s）。

| 端点 | 方法 | 说明 |
| --- | --- | --- |
| `/api/auth/sse-ticket` | GET | 响应 `{ ticket }`；**未注册** |
| `/api/notifications/stream?ticket=...` | SSE | 事件名 `notification`，载荷 JSON 含 `unreadCount`（前端不再自增，避免虚增） |
| `/api/notifications/unread-count` | GET | 响应 `{ count }`，60 秒轮询兜底 |
| `/api/notifications/list` | GET | 实际路径是 `API.NOTIFICATIONS.LIST + '/list'`；响应 `{ list }` 或数组 |
| `/api/notifications/read/:id`、`/api/notifications/read-all` | PUT | 单条 / 全部已读 |
| `/api/notifications/read-episode/:episodeId` | PUT | 记录观看进度后顺带把该剧集相关通知置读 |
| `/api/notifications/:id` | DELETE | 删除单条 |
| `/api/notifications/clear-read` | DELETE | 批量清空已读（内联，未注册；`clearRead` 与 `deleteAllRead` 走同一端点） |
| `/api/notifications/subscribe-reminder` | POST | 更新日历里订阅单集提醒（体 `{ episodeId }`，内联） |
| `/api/notifications/vapid-public-key` | GET | Web Push 支持探测与订阅取钥；响应 `{ publicKey }`，为空或请求失败即视为浏览器不支持推送（`usePushNotifications` 启动时探测，订阅前再取一次） |

SSE 载荷里 `unreadCount` 是权威值这一点有代码注释背书（后端是实时 `countDocuments`），这属于必须保留的契约：若后端改成增量或省略该字段，徽标会与列表不一致，直到下一次 60 秒轮询。

### 主题与壁纸

主题是单壁纸槽模型：用户选择只写壁纸槽，站点默认主题只做兜底；原"壁纸槽 + 图标槽"与 `/api/icons/*` 契约已随自研图标引擎删除。

| 端点 | 方法 | 契约要点 |
| --- | --- | --- |
| `/api/themes/active` | GET | 站点默认主题，响应 `{ theme }`；未登录时的壁纸来源 |
| `/api/themes/list`、`/api/themes/my`、`/api/themes/all` | GET | 公开列表 / 我的（草稿与审核中）/ 后台全量 |
| `/api/themes/my/selection` | GET | 前端消费 `wallpaperTheme`、`wallpaperIsDefault`；`IsDefault` 为真表示回落站点默认，不算用户选择（响应中的 `iconsTheme`/`iconsIsDefault` 是历史遗留，前端不再读取） |
| `/api/themes/selection` | PUT | 前端只传 `{ wallpaperThemeId }`（传空串即清槽）；后端对缺失键保持原值；响应可带 `backgroundPrefs` 与 `accentColor`，前端据此同步 `localStorage.user` 与主题色 |
| `/api/themes/background-prefs` | PUT | 透明度/模糊/开关补丁，响应 `{ backgroundPrefs }` |
| `/api/themes/:id`、`/api/themes/:id/submit`、`/api/themes/:id/review`、`/api/themes/:id/admin` | PUT·DELETE / POST / POST / PUT | 编辑、提交审核、审核结论、后台改 `isDefault`/`enabled`/`isSystem` |
| `/api/wallpapers/system`、`/api/wallpapers/system/all`、`/api/wallpapers/system/:id` | GET·POST / GET / PUT·DELETE | 系统壁纸管理（后台） |
| `/api/wallpapers/personal` | GET / POST / DELETE | 个人壁纸；删除时用 `data: { url }` 传地址，后端同时删记录与 `/uploads` 下的文件 |

`POST /api/themes`（新建主题）没有注册表条目，`AdminThemes` 用 `API.THEMES.LIST.replace('/list', '')` 拼出来；这是把一个 GET 列表路径当字符串模板用，任何对 `THEMES.LIST` 的命名调整都会同时打断创建。

### 站点内容：一个前缀，多种语义

`/api/site-content` 同时是"键值文档存储"与"若干专用子资源"，这是整个契约里最容易踩错的一处。

```mermaid
flowchart LR
  A["GET /api/site-content/:key"] --> B["响应 title 与 content 字段"]
  B --> C["content 是 JSON 字符串"]
  C --> D["settings：站点名、Logo、PWA 字段、背景"]
  C --> E["about：备案号、版权、更新日志"]
  F["GET /api/site-content/"] --> G["全部键值文档列表"]
  H["PUT /api/site-content/:key"] --> I["{ title, content 序列化后的字符串 }"]
  J["专用子路径"] --> K["settings / about / pwa-manifest / email / test-email / upload"]
```

该图对照"通用键值读写"与"同前缀专用子路径"两类语义：键名与子路径共享同一命名空间。

| 端点 | 方法 | 说明 |
| --- | --- | --- |
| `/api/site-content/settings` | GET | 站点设置；响应 `{ content }`，前端 `JSON.parse` 后写 30 分钟 TTL 的 `site_settings_cache` 与 `SiteSettingsContext` |
| `/api/site-content/about`、`/api/site-content/:pageKey` | GET | 关于页/静态页；`SitePage` 用页面 key 直接拼路径 |
| `/api/site-content/` | GET | 后台列表（注意尾斜杠） |
| `/api/site-content/:key` | PUT | 体 `{ title, content }`，`content` 是序列化后的 JSON 字符串；保存 `settings` 后前端调 `refreshSettings()` 让导航/标题/PWA 立即生效 |
| `/api/site-content/pwa-manifest` | GET | 后端生成的动态 manifest；**前端已不再引用**（见下） |
| `/api/site-content/email` | GET | 只读邮件配置；`content` 内为 `host`/`port`/`user`/`fromName`/`enabled`，口令不回传。代码注释明确 `PUT /api/site-content/email` 已在后端禁用，配置改由服务端 env/ini 提供 |
| `/api/site-content/test-email` | POST | 诊断发信，前端**手动**提交 SMTP 参数 + `to`，响应 `{ message }` |
| `/api/site-content/upload` | POST | 通用图片上传默认端点（multipart），响应 `{ url }`；`ImageUploader` 支持 `uploadEndpoint` 覆盖 |

**运行时 manifest 已经收手。** 构建期 `vite-plugin-pwa` 按 `vite.config.js` 的 `manifest` 注入同源 `<link rel="manifest" href="/manifest.webmanifest">`；站点设置就绪后 `App` 只更新 `apple-touch-icon`、`apple-mobile-web-app-title`、`application-name`、`theme-color`、`msapplication-TileColor` 这些 meta，**不再把 manifest 的 `href` 改指 `/api/site-content/pwa-manifest`**。原因写在源码注释里：跨域部署下浏览器会以 API 域名解析动态 manifest 的 `start_url`/`scope`/`icons`，装出来的应用会指向 `fdt-api.xiedada.net`。后端的动态 manifest 端点仍然存在，但前端不使用它：排查「线上安装名/图标不对」时先看构建期 `vite.config.js` 的 `manifest` 字段与站点设置里的 PWA 字段，不要再期待动态 manifest 生效。构建侧细节见[构建、配置与部署](../operations/build-and-release.md)。

### 后台管理与审核

后台调用自 2026-11 起分两条通道：**15 个迁移页**经 `refineDataProvider.js` 的 RESOURCES 资源映射（仍通过 `adminApi`/全局 axios 发出），**8 个手写页**（Dashboard/统计/分析/API 用量/邮件设置/备份/我的主页/站点内容）继续走 `adminApi` + 内联字面量（`API.ADMIN` 整组无人引用）。dataProvider 资源映射一览：

| Refine 资源 | 端点 | 信封/分页 |
| --- | --- | --- |
| `admin-users` | `/api/admin/users` + `POST /api/admin/register`、`PUT /api/admin/role/:id`、`DELETE /api/admin/users/:id` | `{list,total,totalPages}`，fetchAll `limit=200`（后端上限 200），客户端过滤/分页 |
| `episodes` | `/api/episodes` CRUD | `{episodes,...}`，server 分页 `page/limit`（默认 20，`sort=latest/views/premiere/rating`），仅 approved |
| `my-episodes` | `/api/creator/my-episodes` | `{list,...}`，fetchAll `limit=200` |
| `episode-trash` | `/api/episode-trash` + `DELETE :id` | `{list,...}`，server 分页 |
| `review-pending` / `review-all` | `/api/review/pending|all` | `{list,...}`，server 分页 |
| `review-single-links` | `/api/review/single-links` | `{list,...}`，server 分页；供AdminReview「单集链接」页签审核创作者提交的单集封面与播放链接 |
| `review-all-full` | `/api/review/all` | 同上但 fetchAll，供权限分配下拉拉全量 |
| `friend-links` | `/api/friend-links(/all)` | 数组，client 过滤/分页 |
| `creators` | `/api/admin/creators` | 数组 |
| `categories` | `/api/categories` CRUD | 数组 |
| `banners` / `announcements` / `themes` | 各自 CRUD 端点 | 数组 |
| `reports` | `/api/reports/list` | **`{reports,...}`**（信封键特殊） |
| `feedback` | `/api/feedback` + `PUT :id` | `{list,...}`，server 分页 |
| `audit-logs` | `/api/audit-logs` | **`{logs,...}`**（信封键特殊） |
| `sessions` / `creator-profiles-admin` / `site-content` | 各自列表端点 | 数组，client |

其余手写调用分组如下：

| 领域 | 端点（方法） |
| --- | --- |
| 后台身份 | `GET /api/admin/verify`（响应 `{ admin }` 或 admin 对象本身，调用方两种都兼容）、`POST /api/admin/logout`、`POST /api/admin/verify-password`（敏感操作二次确认，`ConfirmModal`） |
| 待办 | `GET /api/admin/pending-counts` → `{ episodes, friendLinks, themes, feedbacks, reports }` 等徽标计数 |
| 用户 | `POST /api/admin/register`、`DELETE /api/admin/users/:id`、`PUT /api/admin/role/:id`、`PUT /api/admin/user-admin-access/:id`（迁移页的写操作经 `meta.endpoint` 直达） |
| 剧集与创作者 | `GET /api/admin/creators`、`POST /api/episodes/upload`、`PUT /api/admin/creator-profiles/:id/approve`、`PUT /api/admin/creator-profiles/:id/reject`、`GET·PUT /api/creator-profile/my-profile`、`GET /api/creator-profile/by-creator/:id` |
| 审核 | `PUT /api/review/approve/:id`（体 `{ mediaReview: true, note, expectedUpdatedAt? }`：`mediaReview` 用于含 `extraVideos` 的媒体审核，含媒体且未查看详情时前端先跳到详情再审批；`expectedUpdatedAt` 是审核人所看内容的 `updatedAt` 毫秒值，供后端做审批内容绑定校验，内容被改写时返回 409 REV0007）、`PUT /api/review/single-links/:id`（体 `{ mediaReview: true, revision, status, note }`，驳回必须填 note）、`PUT /api/review/reject/:id`（体 `{ note }`）、`PUT /api/review/assign-editor/:id`、`PUT /api/review/remove-editor/:id`（体 `{ editorId }`） |
| 分类/轮播 | 与"内容读取"一节同一组端点，后台以管理身份调用增删改接口 |
| 站点内容与邮件 | 见上一节；后台超管专属（非超管被 `navigate('/admin/dashboard')` 挡回） |
| 公告 | `GET·POST /api/announcements`、`PUT·DELETE /api/announcements/:id`、`POST /api/announcements/:id/send-email`、`POST /api/announcements/:id/send-notification`；用户侧读 `GET /api/announcements/active?channel=banner` 或 `?channel=popup` |
| 友链 | `GET·POST·PUT·DELETE /api/friend-links(/:id)`、`GET /api/friend-links/all`；用户侧 `GET /api/friend-links`、`GET /api/friend-links/my-applications`、`POST /api/friend-links/apply` |
| 反馈与举报 | `POST /api/feedback`（体含 `altcha`；缺校验或过期返回 `FBK0014`，24 小时内重复命中判重返回 `FBK0015`/409）；`GET /api/feedback?page=&limit=&status=` → `{ list, total }`；`PUT /api/feedback/:id`（`{ status: 'replied', reply }`）；`POST /api/reports`（体含 `altcha`，`RPT0007`；重复提交 `RPT0008`/409；判重键是「用户 + 目标类型 + 原因」，不含 `targetId`）；`GET /api/reports/list`、`PUT /api/reports/resolve/:id` |
| 会话 | `GET /api/user-sessions/all`、`DELETE /api/user-sessions/admin/:id`、`DELETE /api/user-sessions/admin/user/:userId/all` |
| 运维 | `GET /api/audit-logs?…`（审计，内联）、`GET /api/backup/export`、`POST /api/backup/import`、`GET /api/rss/api-usage?days=`、`POST /api/auto-status/auto-complete`、`POST /api/auto-status/check-premieres` |

注册表里有一处**与代码不一致**的端点对：注册表写的是 `ADMIN.BACKUP_EXPORT = '/api/admin/backup/export'`、`ADMIN.BACKUP_IMPORT = '/api/admin/backup/import'`，而 `AdminBackup` 实际请求 `/api/backup/export`、`/api/backup/import`；究竟哪一侧正确**待后端核对**，改动时先确认后端路由，再把两侧统一。

### 统计、翻译、RSS 与健康检查

| 端点 | 方法 | 说明 |
| --- | --- | --- |
| `/api/site-stats` | GET | 首页欢迎层三项站点统计 `{ users, episodes, online }`；请求写在 `Home.jsx` 内部（未注册到 `apiEndpoints`），成功与失败都会给出一组数字（失败回退 0），因此欢迎层不会因统计接口异常而卡住 |
| `/api/stats/overview`、`/api/stats/overview?period=` | GET | 后台概览，`period` 由分析页传入 |
| `/api/stats/realtime`、`/api/stats/activity-heatmap`、`/api/stats/episode-lifecycle` | GET | 实时在线、活动热力图、单集生命周期（内联，未注册） |
| `/api/stats/recommendations/:id` | GET | 详情页相关推荐；首页用魔法值 `personalized` 走同一路径 |
| `/api/translate` | POST | 单条翻译：体 `{ key, targetLang }` → `{ translation }`；**未注册**；前端有 6 并发上限 + 15s 超时 |
| `/api/translate/batch` | POST | 批量：体 `{ texts, targetLang }` → `{ translations }`（顺序与入参一一对应）；`useTranslation` 用 30s、`TranslatableText` 用 120s 超时，后者还额外用 130s `Promise.race` 兜底 |
| `/api/feedback`、`/api/reports`、`/api/friend-links`、`/api/creator-profiles` | 见上一节 | 前三个见"反馈与举报 / 友链"两行；`/api/creator-profiles`（注册表登记）在前端无调用点，实际用的是 `/api/creator-profile/my-profile`、`/api/creator-profile/by-creator/:id` 与后台的 `/api/admin/creator-profiles` |
| `/api/rss` | GET | 后端提供的 RSS feed；由 **`index.html` 静态链接**发现（`<link rel="alternate" type="application/rss+xml" href="/api/rss">`），前端运行时不请求 |
| `/api/health` | GET | 注册表登记 `HEALTH`，但全仓库无调用点（推测供反代/探活使用，**待后端核对**语义） |

## 响应形态：没有统一 envelope

后端逐端点返回"最自然"的形状，前端在若干处做双形态兼容，改契约时不要假设统一外壳：

| 响应 | 形状 | 证据 |
| --- | --- | --- |
| 剧集列表 | `{ episodes, total }` 或裸数组 | `Home` 对两种都做了分支，`hasMore` 依据 `total` 或"本页是否满 24 条" |
| 后台 verify | `{ admin }` 或 admin 对象本身 | `AdminLayout` 用 `res.data.admin \|\| res.data` |
| 通知列表 | `{ list }` 或数组 | `useNotifications` 用 `res.data.list \|\| res.data` |
| 站点内容 | `{ key, title, content }`，`content` 是 JSON **字符串** | `SiteSettingsContext`、`useTranslation.getLocalizedContent` 都显式 `JSON.parse` |
| 上传 | `{ url }` | `ImageUploader`、`AdminEpisodes` 上传分支 |
| 未读数 / ticket / 分享 | `{ count }` / `{ ticket }` / `{ shareToken }` | 对应 hook 与 `FolderShareModal` |
| 翻译 | `{ translation }` / `{ translations }` | `useTranslation`、`TranslatableText` |
| 审核与写操作 | 多为 `{ message }`（成功/失败文案） | 后台各处 `err.response?.data?.message` |

`content` 为"JSON 字符串"这一点尤其重要：任何在站点内容里新增字段的改动，前端都要跟着改解析分支（`settings` 与 `about` 各有独立的默认值表），并且这些字段名同时被 `App`（PWA/标题）、`NavBar`、`FooterBeian` 消费。

## 错误与分支语义

前端对后端的错误约定是硬依赖，直接驱动登出、刷新与全局提示：

| 状态 / 条件 | 归属 | 前台效果 |
| --- | --- | --- |
| `401` | 响应拦截器 1 | 先由 `hasSessionHint()` 判断本地有无 `localStorage.user`：访客直接 reject 不发 refresh（避免打穿出口 IP 配额，FDT-05）；有会话则 `POST /api/auth/refresh` 并重试一次原请求；刷新失败或命中跳过名单才清 `localStorage.user`、派发 `auth:session-expired`、必要时整页跳 `/login`。代码注释说明后端在 access cookie 被浏览器按 `maxAge` 丢弃时返回 `401(noToken)` |
| `429`（仅刷新端点） | `refreshAccessToken` | 刷新配额被同出口 IP 耗尽，**会话本身仍有效**：按 `Retry-After`（封顶 3 秒）等待并重试一次，仍限流返回 `rateLimited`，401/419 两条链据此保留登录态、只把错误交给调用方，不登出、不跳登录页（FDT-05） |
| `419` | 响应拦截器 3 | 视为 access token 过期，同样刷新并重试；失败时**自行**复制一份登出逻辑（链尾拿不到前一段收尾），并 `reject` 刷新请求的错误 |
| `403` + body `forceEmailChange` | 响应拦截器 1 | 不登出，只把 `forceEmailChange` 写入快照并派发 `auth:force-email-change`，`App` 弹出不可关闭的强制改邮箱 Modal（调用 `PUT /api/auth/change-email`，成功后建议登出） |
| `409`（仅刷新端点） | `refreshAccessToken` | 当作**成功**：另一标签页刚轮换了同一枚 refresh token，浏览器 cookie 已更新，直接重试原请求 |
| `>= 500` | 响应拦截器 2 | 派发 `api-error`，`AppContent` 用 `errorMeta` 拼成 `<错误码>: <文案> (<参考号>)` 后展示 **10 秒**并带一键复制；注意 refresh 返回 5xx 会同时被当成会话失效 |
| `404` | 组件自处理 | 例如分享文件夹 `404` → "分享不存在" |
| 其它 `4xx` | 组件走 `formatApiError(err, fallback)` | 统一出口在 `src/utils/errorMeta.js`：从 `err.response.data` 取 `message`/`error`/`ref`，剥离旧版内嵌的 ` [CODE·ref]` 后缀，再拼成 `USR0007: 该邮箱已注册 (000 123 456)` 形态。前端**不按错误码分支**（不做 `if (code === ...)`），但会把码原样展示给用户，作为报障时的定位锚点 |

错误信封本身是契约的一部分：后端 4xx/5xx 响应体为 `{ message, error, ref, status }`，`error` 是 `XXXYYYY`（三字母前缀 + 四位数字）形式的错误码，`ref` 是 0–999999999 的整数参考号。三个字段各有独立缺失语义：`error` 不合法（正则不匹配）时只显示文案；`error` 合法而 `ref` 非法时显示 `CODE: 文案`（不带宽号段）；`message` 缺失时用调用方传入的 fallback 文案。前端展示层把 `ref` 补零到 9 位并按三位一组空格分隔，所以 `ref = 123456` 会显示成 `000 123 456`，与服务端日志里的裸数字需要手动对齐。旧的 `formatErrorId` 已删除，新增组件不要再自己拼错误串。

请求侧的约定同样属于契约（后端必须接受）：认证只走 httpOnly cookie；所有非 GET 请求需要 `X-XSRF-TOKEN`（值来自 `GET /api/csrf-token`，或任一响应体里出现的 `csrfToken`；拦截器会自动替换内存值）；每个请求带 `X-Requested-With: XMLHttpRequest`；上传为 `multipart/form-data`。

登录是唯一"用响应体分支驱动 UI"的端点，标志位必须齐全：

| 响应 | 标志 | 前端行为 |
| --- | --- | --- |
| `2xx` | `need2FA`（+ `email`、`twoFactorChallenge`、`twoFactorMethods`：`totp`/`emailOtp`） | 切到二步验证视图（按 `twoFactorMethods` 渲染方法页签），再 `POST /api/auth/login-2fa` |
| `2xx` | 无标志 | `login(res.data)`，写 `localStorage.user` 快照并跳首页 |
| `4xx` | `needVerification` + `email` | 展示邮箱验证码表单 → `POST /api/auth/verify-email` |

| `4xx` | `accountNotFound` | 展示"去注册"引导 |
| `4xx` | 仅 `message` | 常规错误提示 |

同时 `POST /api/auth/login` 的请求体要求 `altcha`（altcha 由 `public/altcha.js` 本地提供，`main.jsx` 通过 `import 'altcha'` 注册）与 `deviceInfo`（`getDeviceInfo()` 给出 `browser`/`os`/`deviceType`/`screenWidth`/`language` 等）。缺少 `altcha` 时前端直接不提交，所以这是"前端强校验 + 后端应复核"的双重约定。

## 漂移风险清单

注册表与内联字符串并存是当前最大的结构性风险。以下清单按"改错会怎样"排序：

1. **注册表与代码互相矛盾**：`ADMIN.BACKUP_*` 指 `/api/admin/backup/*`，代码打 `/api/backup/*`；`NOTIFICATIONS.LIST` 是 `/api/notifications`，实际请求是 `${LIST}/list`；`ADMIN.SITE_CONTENT(key)` 与公开读取路径完全相同（同一个 URL 既当后台写入口又当公开读取，权限只能靠方法区分）。改任一侧前先用后端路由确认真实路径。
2. **注册表整组空转**：`API.ADMIN.*` 没有任何组件引用，后台 20+ 页全部用内联字面量；`THEMES.UPLOAD_WALLPAPER`、`THEMES.SET_DEFAULT`、`AUTH.CSRF_TOKEN`、`SERIES`、`FAVORITES`、`FOLLOWS`、`HISTORIES`、`TRANSLATE_BATCH`、`HEALTH` 等同样空转（`ICONS` 分组与 `THEMES.UPLOAD_ICON`、`ADMIN.LOGIN` 已随图标引擎移除与后台登录改版删除）。删条目不会破坏功能，但"改注册表 = 改接口"的假设不成立。
3. **关键端点未注册**：`/api/auth/refresh`（会话续命）、`/api/auth/sse-ticket`（实时通知）、`/api/translate`（运行时翻译）、`/api/notifications/clear-read`、`/api/announcements/*`、`/api/categories`、`/api/banners`、`/api/review/*`、`/api/version(s)/*`、`/api/episode-trash/*`、`/api/saved-folders`、`/api/activity/*`、`/api/stats/calendar|activity-heatmap|episode-lifecycle`、`/api/auto-status/*`、`/api/backup/*`、`/api/rss/api-usage`、`/api/admin/creators|register|role|user-admin-access|verify-password`。
4. **字符串模板被当路径工厂**：`API.STATS.RECOMMENDATIONS('personalized')` 把"id 参数"当魔法值用，首页用一个不存在的剧集 id 走同一条路径。（`API.THEMES.LIST.replace('/list', '')` 那处漂移已随 Refine 迁移消除：主题的增删改现在走 `refineDataProvider` 的 `themes` 资源，`create: '/api/themes'` 是显式声明的。）
5. **路径前缀与缓存耦合（已反转）**：`vite.config.js` 的 workbox `runtimeCaching` 已被刻意清空：出于隐私考虑（API 响应含个人追番/历史/通知与站点配置，登出后 Cache Storage 不自动清理）不再缓存任何 `/api/` 或 `/uploads/` 响应，另用 `navigateFallbackDenylist` 排除这两个前缀；离线读取完全依赖应用层缓存（`site_settings_cache`、`translation_cache_v2`、`offline_queue`）。若未来要恢复运行时缓存，必须同时评估登出清理（`clearClientData` 会删除全部 Cache Storage）。
6. **URL 字面量会长期存活**：`offline_queue` 存 `{ method, url, data }`；`index.html` 静态写死 `/api/rss`；`ThemeEditorModal` 用 `/^(\/uploads\/|https?:\/\/)/` 校验壁纸地址，只接受 `/uploads/...` 或绝对 http(s) 地址；后端若把上传目录改名或返回相对无前缀路径，主题壁纸会静默失效。
7. **站点内容键与子路径同命名空间**：新增一个名为 `email`、`settings`、`upload`、`test-email`、`pwa-manifest` 的内容键会与专用子路径冲突；新增专用子路径也可能遮蔽同名键。
8. **同一源站常量写了两处**：`DEFAULT_API_BASE_URL` 同时存在于 `src/utils/apiBase.js` 与 `vite.config.js`（后者供 `index.html` 的 `__API_BASE_URL__` 注入），改源站只能两处同改；漏改一处会让 CSP `connect-src`、RSS 订阅链接与 axios 的 `baseURL` 指向不同域名，表现为「页面能开、接口全挂」或「接口通、图片 404」。同理，任何新增的直连通道（不走 axios）必须用 `apiUrl()`/`assetUrl()` 补全，否则在跨域默认部署下会打到前端域名。

## 改动端点时的检查清单

- **新增**：优先登记到 `API`（按领域分组，带参数用工厂函数），再在组件里引用；不要把新字面量写进组件，除非它确实是特殊通道（如 `EventSource`）。
- **改路径**：全仓库搜索字面量（含模板字符串）与注册表两侧；同时检查第 5、6 条的耦合点（缓存正则、离线队列、静态 `index.html`、`/uploads` 校验）。
- **改响应**：先确认前端是否有双形态兼容分支（列表、verify、通知列表），再决定是否保留旧字段；`content` 是 JSON 字符串的端点要同时改 `JSON.parse` 一侧。
- **改状态码语义**：`401`/`419`/`429`/`409`/`403+forceEmailChange`/`5xx` 六个语义点是被拦截器写死的，改动会直接影响登录态存续与全局提示；`429` 表示限流而非会话失效，必须保留登录态；相关流程细节见[HTTP 层、CSRF 与双 Token 刷新](../architecture/http-and-session.md)。
- **新增后台页**：沿用 `adminApi` + `GET /api/admin/verify` 的鉴权模型（cookie），不要引入 `Authorization` 头；角色可见性仍由后端最终判定，前端只做体验层，详见[管理后台：布局、角色可见性与待办](../systems/admin-console.md)。

## 验证

仓库没有自动化测试（`package.json` 只有 `dev`/`build`/`lint`/`preview`/`generate-icons`），因此契约改动只能靠质量门禁 + 手动冒烟：`npm run lint`、`npm run build`，再对着一台真实后端跑关键路径（登录/刷新、通知 SSE、站点内容保存后 PWA 生效、上传回显）。质量门禁的完整清单见[验证与质量门禁](../testing/verification-and-quality-gates.md)；构建与部署细节见[构建、配置与部署](../operations/build-and-release.md)。
