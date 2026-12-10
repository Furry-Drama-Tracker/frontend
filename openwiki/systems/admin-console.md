---
type: system
title: 管理后台：布局、角色可见性与待办
description: 归纳 /admin/* 管理后台的外壳与校验链（AdminLayout 二次 verify、心跳、登出、useOutletContext 传 admin）、仪表盘按 creator/admin/superadmin 分层的入口与 pending-counts 红色 Tag 徽章、各管理页按职责域的边界，以及 adminApi + Refine（含 review-single-links 单集链接审核）+ AdminResponsiveTable（桌面表格／移动卡片）的共用模式与新增后台页的同步清单。
tags: [admin-console, role-visibility, pending-counts, admin-layout, react-router]
sources:
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-1fe4306a261748bda5b78973
    resource: repo://src/App.jsx
  - id: openwiki-source-67eb6f205e60105b7305086e
    resource: repo://src/components/Admin.jsx
  - id: openwiki-source-2a89f27357bbcd94be240412
    resource: repo://src/components/AdminAnalytics.jsx
  - id: openwiki-source-f87fff3c9d53ef52a2353951
    resource: repo://src/components/AdminAnnouncements.jsx
  - id: openwiki-source-0fe51cf87ce784a82297c756
    resource: repo://src/components/AdminApiUsage.jsx
  - id: openwiki-source-5c3dc65a0d96e5c28f808ee1
    resource: repo://src/components/AdminAuditLogs.jsx
  - id: openwiki-source-c9f5ee9572db408c5720db23
    resource: repo://src/components/AdminBackup.jsx
  - id: openwiki-source-f2dabbba57c4ee466cff3075
    resource: repo://src/components/AdminBanners.jsx
  - id: openwiki-source-634e6e1c63f46460ed4dbee0
    resource: repo://src/components/AdminCategories.jsx
  - id: openwiki-source-024d2b5c7de8c2dbb25fe843
    resource: repo://src/components/AdminCreatorProfiles.jsx
  - id: openwiki-source-a0e8087e81fad28f90591a7b
    resource: repo://src/components/AdminDashboard.jsx
  - id: openwiki-source-23fd220365cc63dc831c29e4
    resource: repo://src/components/AdminEmailSettings.jsx
  - id: openwiki-source-602012ce5f31c1a198602c86
    resource: repo://src/components/AdminEpisodes.jsx
  - id: openwiki-source-05007d2cfef63d4d4aef807e
    resource: repo://src/components/AdminEpisodeTrash.jsx
  - id: openwiki-source-ded5eacfdbb89c136cf4740d
    resource: repo://src/components/AdminErrorBoundary.jsx
  - id: openwiki-source-d0c941a46f54372af2fc3ea2
    resource: repo://src/components/AdminFeedback.jsx
  - id: openwiki-source-8a260e85efcc2abc18ae333d
    resource: repo://src/components/AdminFriendLinks.jsx
  - id: openwiki-source-11c92b2033df029713925335
    resource: repo://src/components/AdminLayout.jsx
  - id: openwiki-source-a2fbda6af56a057c4be24847
    resource: repo://src/components/AdminReports.jsx
  - id: openwiki-source-3739c7ad76ebd944dc04aa97
    resource: repo://src/components/AdminReview.jsx
  - id: openwiki-source-a6b508e1bdcfdef16cfc9f21
    resource: repo://src/components/AdminSessions.jsx
  - id: openwiki-source-c4a2ade1820d6e35c826fcde
    resource: repo://src/components/AdminSiteContent.jsx
  - id: openwiki-source-2ea65aa83904cddc18b75953
    resource: repo://src/components/AdminStats.jsx
  - id: openwiki-source-09bbd185c4ccfb145398eb16
    resource: repo://src/components/AdminThemeReview.jsx
  - id: openwiki-source-95f0291f29cd95f8dfdca78e
    resource: repo://src/components/AdminThemes.jsx
  - id: openwiki-source-90df6398a9bdee1975095452
    resource: repo://src/components/AdminUsers.jsx
  - id: openwiki-source-ff495d7f24153076143f0ee8
    resource: repo://src/locales/zh.js
  - id: openwiki-source-1f1e9939b4dd090e1a4276f8
    resource: repo://src/styles/admin.css
  - id: openwiki-source-254119f695d9c1c6bc387805
    resource: repo://src/utils/adminApi.js
  - id: openwiki-source-37ca2d167bb7e856d4f1a11c
    resource: repo://src/utils/axiosConfig.js
  - id: openwiki-source-0772ae522304487a6af3bee6
    resource: repo://src/utils/clearClientData.js
  - id: openwiki-source-56ece19ff58ff888bdcfad24
    resource: repo://src/utils/refineDataProvider.js
generated: { by: "workbuddy", at: "2026-12-09T18:11:17.720Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-09T18:11:17.720Z
---

# 管理后台：布局、角色可见性与待办

管理后台是同一份前端 SPA 内的第二棵路由树：只要 `location.pathname` 以 `/admin` 开头，`AppContent` 就切到后台的 `<Routes>`，不渲染 `NavBar`、`AnnouncementBanner`、`FooterBeian` 等前台组件。它没有独立的构建产物、没有第二套登录体系，视觉上是一套与前台隔离的后台画布：`AdminLayout` 用 Arco Design React（MIT）的 `Layout`/`Menu` 外壳、按需导入 Arco 组件 CSS，加上项目自有 `src/styles/admin.css`（基于 Arco token），挂载时给 `body` 加 `admin-light` 类锁定浅色（旧的 `src/admin-kit/`「源力」样式已整体删除）。数据层自 2026-11 起由 Refine（headless）承担：15 个列表/CRUD 页经 `src/utils/refineDataProvider.js` 的资源映射读写，其余 8 个非列表页保持手写 fetch。页面入口由**按角色过滤的侧边栏**与仪表盘卡片共同提供。

整体结构、`verify` 校验链与标题映射已在 [路由与守卫](../architecture/routing-and-guards.md) 中详述，本文只补齐后台自身的分工：外壳负责"谁是 admin"与"你能去哪"，仪表盘负责"今天有什么待办"，各管理页负责"这件事怎么做"，`adminApi` + 全局 axios 拦截器负责"请求怎么发出去"。

## 进入链路：跳板、外壳、守卫的三次 verify

```mermaid
sequenceDiagram
  participant U as 浏览器
  participant P as Admin 跳板
  participant L as AdminLayout
  participant G as AdminGuard
  participant B as 后端 verify
  U->>P: 打开 /admin
  P->>B: GET /api/admin/verify
  B-->>P: 200 表示拥有后台身份
  P-->>U: replace 到 /admin/dashboard
  U->>L: 挂载布局路由
  L->>B: GET /api/admin/verify
  B-->>L: admin 对象
  Note over L: 挂载时启动 5 分钟 heartbeat 定时器
  L->>G: Outlet context 传入 admin
  G->>B: GET /api/admin/verify
  B-->>G: 200
  G-->>U: 渲染管理页
```

从 `/admin` 跳板到具体管理页之间的三次校验，以及外壳持有的心跳定时器。

链路中的三段职责各不相同：

- **`src/components/Admin.jsx`（`/admin` 跳板）**：只做一次 `GET /api/admin/verify`，成功则 `navigate('/admin/dashboard', { replace: true })`，失败跳 `/login`；不渲染任何 UI。它使 `/admin` 成为一个永远不停留的中转页。
- **`AdminLayout`（布局路由）**：挂载即再校验一次，成功后用 `<Outlet context={{ admin }} />` 把 admin 对象下发给所有子页。这是后台唯一的"当前操作者"来源。注意它在 `loading` 与 `!admin` 两种状态下都 `return null`，所以校验期间后台呈现**纯白屏**，没有骨架屏等加载指示。
- **`AdminGuard`（每个子路由各包一层）**：依赖 `location.pathname` 与 `roles` 重新校验，未登录/无后台权限则 `<Navigate to="/login" replace />`，角色不足则 `<Navigate to="/admin/dashboard" replace />`。

因此冷启动直接打开 `/admin/dashboard` 会连续发生两次 `verify`（Layout + Guard），而经由 `/admin` 跳板进入则是三次。这段重复校验的开销与叠加行为见 [路由与守卫](../architecture/routing-and-guards.md)。

### 外壳：顶栏 + 角色化侧栏

`AdminLayout` 现在是「顶栏 + 可折叠侧栏」两段式布局，顶栏动作按左（折叠 + 品牌）右（站点链接、用户名、控制台按钮、窄屏更多、登出）分布：

| 动作 | 实现 | 说明 |
| --- | --- | --- |
| 折叠侧栏 | `setCollapsed(v => !v)` | 控制 `<aside>` 是否渲染，状态不持久化 |
| 品牌（回仪表盘） | `<Link className="admin-brand" to="/admin/dashboard">` | **已从原生 `<a href="/">` 改为 react-router `Link`**，点击回到仪表盘，不再整页跳出后台；品牌图读 `useSiteSettings().settings.navLogo`（无则回退默认「兽」字），站点名读 `getLocalizedContent(settings, 'siteName')` 再回退 `t('site.defaultName')`，副标题固定 `t('adminLayout.adminBackend')`，后台品牌随站点设置变化 |
| 网站首页 | `<a className="admin-topbar-link" href="/">` | 仍然是原生锚点（整页跳转、离开后台路由树），桌面宽度下直接可见 |
| 控制台首页 | `Button type="primary"` → `navigate('/admin/dashboard')` | 后台的"总入口"，与品牌链接殊途同归 |
| 更多（窄屏下拉） | Arco `Dropdown`（`trigger="click"`、`position="br"`）+ `faEllipsis` 图标按钮 | 两项菜单：`site` → `navigate('/')`、`console` → `navigate('/admin/dashboard')`；由 `admin-mobile-more` 等类名在窄屏显出，把上面两个链接收进抽屉，`Dropdown/style/index.css` 因此进入后台 chunk |
| 退出登录 | `POST /api/admin/logout` → `clearClientData()` → `navigate('/login', { replace: true })` | 即使接口失败也会清空本地 `admin` 状态；`clearClientData` 清掉 `localStorage` 快照（`user`/`offline_queue`）与全部 Cache Storage 后再跳转 |

侧栏由 `NAV_GROUPS` 驱动，按「概览 / 内容管理 / 审核与治理 / 用户管理 / 主题外观 / 数据与系统」六组渲染，每个条目自带 `roles` 数组；渲染前用 `admin.role` 过滤掉无权条目与空组。**审核与单集回收站已收紧为 admin/superadmin（`ADMIN_UP`）**，所以创作者现在只会看到概览、剧集、创作者主页三个入口。侧栏用 Arco `Menu`（`selectedKeys` 绑定当前路径），内容区 `<Layout.Content key={location.pathname}>` 在换页时重挂载。窄屏（≤900px）下侧栏自动收起，展开时叠加全屏遮罩，点击遮罩或路由跳转后收回。

除校验外，外壳还持有一个 **5 分钟间隔的心跳**：`POST /api/user-sessions/heartbeat`，失败静默吞掉（`.catch(() => {})`）。它刻意不依赖 `AuthContext` 的 `user` 状态，后台只持有 admin 会话 cookie 时也要维持设备会话记录，`AdminSessions`（设备管理）里的在线设备列表才能反映后台操作者。若同一浏览器同时存在登录用户，`AuthContext` 的心跳会并行打同一个端点，二者并不互斥。挂载时还会把 `document.body` 的底部内边距临时置 0，卸载时恢复，避免前台为页脚预留的空白在浅色后台画布底部留下一道空带。

## 仪表盘：角色分层入口与待办徽章

`AdminDashboard` 从 `useOutletContext()` 取 `admin`，做两件事：按 `admin.role` 渲染卡片集合，以及把 `/api/admin/pending-counts` 的计数渲染成卡片右上角的红色徽章。

### 角色分层

卡片集合由 `cards` 数组 + `isCreator`/`isAdmin`/`isSuper` 三个布尔统一驱动，不再是散落的 `admin.role === ... &&` 分支：

- **creator**：剧集管理（文案切换为"创建和管理我的剧集"）+ 创作者主页。审核管理与剧集回收站卡片已收紧为 `show: isAdmin`，与路由层口径一致，创作者不再看到点击即被弹回的无效入口。
- **admin**：剧集管理、分类、轮播图、审核管理、回收站、举报、反馈、数据分析，以及自动状态流转面板。
- **superadmin**：以上全部，外加用户管理、创作者主页管理、公告通知、网站内容、邮件服务、操作日志、数据备份、友链、设备、API 用量、主题、主题审批。

注意 `/admin/stats` 仍然没有卡片入口，`/admin/feedback` 与 `/admin/theme-review` 则各自补上了卡片与徽章。卡片视觉是 Arco `Card` 配项目自有 `admin.css` 类名（`admin-dashboard-*`），不再使用源力类名。

自动状态流转面板是仪表盘上唯一的写操作入口，两个按钮分别 `POST /api/auto-status/auto-complete`（自动标记已完结）与 `POST /api/auto-status/check-premieres`（发布到期预告），返回的 `message` 显示在面板下方，并由 `clearStatusMsg` 在 3 秒后清空；失败的文案统一为 `adminDashboard.operationFailed`。

### 待办徽章

`pending-counts` 返回的对象被整体塞进 `pendingCounts` state，字段名与消费点如下：

| 字段 | 消费卡片 | 徽章语义 |
| --- | --- | --- |
| `episodes` | 剧集管理、审核管理 | 待审剧集；**同一数值挂在两张卡片上** |
| `reports` | 举报管理 | 待处理举报 |
| `feedbacks` | 用户反馈 | 待回复反馈（注意是复数 `feedbacks`） |
| `friendLinks` | 友链管理 | 待审友链 |
| `themes` | 主题审批 | 待审投稿主题 |

徽章由 `<Tag color="red" className="admin-card-badge">` 渲染，条件是 `card.badge > 0`，所以"没有待办"与"接口失败"在界面上无法区分。`pending-counts` 的 `.catch(() => {})` 会把错误也压成"无徽章"，而 `pendingCounts` 的初值是显式的 `{ episodes: 0, reports: 0, feedbacks: 0, friendLinks: 0, themes: 0 }`，因此首帧不会出现 `undefined > 0` 的假象。徽章只在仪表盘挂载（或 `admin` 变化）时拉取一次，没有轮询；停留在仪表盘不会自动更新，离开再回来才会重新请求。

### 角色 × 功能可见性矩阵

下表合并四层信息：路由层 `AdminGuard` 的角色集合（决定直连 URL 是否被送回仪表盘）、仪表盘卡片条件、页面内是否还有二次角色重定向、以及是否带待办徽章。

| 功能（路由） | 路由角色集合 | 卡片 | 页面内角色门 | 直连越权行为 | 徽章 |
| --- | --- | --- | --- | --- | --- |
| 剧集管理 `/admin/episodes` | ALL | creator/admin/super | 按角色切数据源 | 正常渲染 | `episodes` |
| 创作者主页 `/admin/creator-profile` | ALL | 仅 creator | 页面内允许三种角色 | 正常渲染 | — |
| 审核管理 `/admin/review` | UP | 全部 | 页面内要求 admin/super | creator 被 AdminGuard 送回仪表盘 | `episodes` |
| 剧集回收站 `/admin/episode-trash` | UP | 全部 | 无 | creator 被 AdminGuard 送回仪表盘 | — |
| 分类 `/admin/categories` | UP | 非 creator | 无 | 被 AdminGuard 送回仪表盘 | — |
| 轮播图 `/admin/banners` | UP | 非 creator | 无 | 被 AdminGuard 送回仪表盘 | — |
| 举报 `/admin/reports` | UP | admin/super | 无 | 被 AdminGuard 送回仪表盘 | `reports` |
| 用户反馈 `/admin/feedback` | UP | admin/super | 无 | 被 AdminGuard 送回仪表盘 | `feedbacks` |
| 数据分析 `/admin/analytics` | UP | admin/super | 无 | 被 AdminGuard 送回仪表盘 | — |
| 数据统计 `/admin/stats` | UP | **无卡片** | 无 | 可直达，但无入口 | — |
| 用户管理 `/admin/users` | SUPER | super | 页面内再判一次 | 被 AdminGuard 送回仪表盘 | — |
| 创作者主页管理 `/admin/creator-profiles` | SUPER | super | 页面内再判一次 | 被 AdminGuard 送回仪表盘 | — |
| 公告通知 `/admin/announcements` | SUPER | super | 无 | 被 AdminGuard 送回仪表盘 | — |
| 网站内容 `/admin/site-content` | SUPER | super | 页面内再判一次 | 被 AdminGuard 送回仪表盘 | — |
| 邮件服务 `/admin/email-settings` | SUPER | super | 页面内再判一次 | 被 AdminGuard 送回仪表盘 | — |
| 操作日志 `/admin/audit-logs` | SUPER | super | 页面内再判一次 | 被 AdminGuard 送回仪表盘 | — |
| 数据备份 `/admin/backup` | SUPER | super | 页面内再判一次 | 被 AdminGuard 送回仪表盘 | — |
| 友链 `/admin/friend-links` | SUPER | super | 无 | 被 AdminGuard 送回仪表盘 | `friendLinks` |
| 设备 `/admin/sessions` | SUPER | super | 页面内再判一次 | 被 AdminGuard 送回仪表盘 | — |
| API 用量 `/admin/api-usage` | SUPER | super | 页面内再判一次 | 被 AdminGuard 送回仪表盘 | — |
| 主题 `/admin/themes` | SUPER | super | 页面内使用 isSuper 决定系统级开关 | 被 AdminGuard 送回仪表盘 | — |
| 主题审批 `/admin/theme-review` | SUPER | super | 页面内再判一次 | 被 AdminGuard 送回仪表盘 | `themes` |

`ALL` = `ADMIN_ROLES_ALL`（creator/admin/superadmin），`UP` = `ADMIN_ROLES_UP`（admin/superadmin），`SUPER` = `ADMIN_ROLES_SUPER`。路由层集合与后端 handler 的角色要求一致，因此「直连越权」从以前的"页面照常渲染、数据靠后端兜底"变成"前端先送回仪表盘"。但这仍不是授权，只是少一次注定失败的请求。

## 两道可见性防线

后台的角色控制是"路由层 `roles` + 入口过滤 + 页面重定向"三道**前端体验层**，第四道始终是后端接口授权。下图展示一次直连 URL 的完整判定：

```mermaid
flowchart TD
  A["访问 /admin/xxx"] --> B["AdminGuard 调用 GET /api/admin/verify"]
  B -->|失败| C["整树跳转 /login"]
  B -->|角色不在 roles| D["replace 到 /admin/dashboard"]
  B -->|200 且角色匹配| E["AdminLayout 二次 verify 并下发 admin"]
  E --> F{"侧栏或卡片是否给出入口"}
  F -->|无入口| G["仍可直连 URL"]
  F -->|有入口| H["点击进入页面"]
  G --> I{"页面内 useEffect 角色门"}
  H --> I
  I -->|不通过| D
  I -->|通过| J["adminApi 发起业务请求"]
  J --> K["后端授权决定数据返回"]
```

一次直连 URL 时的完整可见性判定：AdminGuard 先按路由角色集合拦截，仪表盘卡片与侧栏过滤入口，页面内角色门兜底，最终由后端授权决定数据。

由此得出两条改动时必须遵守的不变量：

1. **入口现在有两处**：`AdminLayout` 的 `NAV_GROUPS` 与 `AdminDashboard` 的 `cards`。新增页面若两处都忘，仍可手输 URL 抵达（`/admin/stats` 就是这种状态：路由、标题、页面组件齐全，但没有侧栏项也没有卡片）。
2. **页面内角色门只覆盖一部分页面**。仍在 `useEffect` 里主动 `navigate('/admin/dashboard', { replace: true })` 的页面是 `AdminUsers`、`AdminSessions`、`AdminApiUsage`、`AdminAuditLogs`、`AdminBackup`、`AdminSiteContent`、`AdminEmailSettings`、`AdminCreatorProfiles`、`AdminThemeReview`，外加条件放行的 `AdminReview`（admin/super）与 `AdminCreatorProfile`（三种角色）。其余页面依赖路由层 `roles` 兜底；两层都只是体验层，真正的授权始终在后端。

## 管理页职责边界（按职责域分组）

后台 23 个子路由按职责可以收敛成四组。每组的共同点是：一个页面 = 一类资源 + 一组 CRUD/处置接口，页面自身不缓存跨页状态，切页即重新拉取。

### 内容生产与审核

| 页面 | 职责 | 主要接口 |
| --- | --- | --- |
| `AdminEpisodes` | 剧集与单集的全量增删改、封面/图片上传、版本历史 | `/api/episodes`、`/api/episodes/single/*`、`/api/episodes/upload`、`/api/episodes/:id/resubmit` |
| `AdminReview` | 待审队列、剧集与媒体（extraVideos）审批/驳回、单集封面与播放链接审核、授权编辑人 | `/api/review/pending`、`/api/review/all`、`/api/review/single-links`、`/api/review/approve/:id`、`/api/review/single-links/:id`、`/api/review/reject/:id`、`/api/review/assign-editor/:id` |
| `AdminEpisodeTrash` | 被删除/被拒剧集的收容、版本快照、恢复与彻底删除 | `/api/episode-trash`、`/api/episode-trash/:id/versions`、`/api/episode-trash/:id/restore` |
| `AdminCreatorProfile` | 创作者编辑自己的展示主页（含待审内容回填） | `/api/creator-profile/my-profile` |
| `AdminCreatorProfiles` | 超管管理所有创作者主页并审批其修改 | `/api/admin/creator-profiles`、`/:id/approve`、`/:id/reject` |

这一组的分工对应剧集从创作、送审、上架到删除的生命周期；审核状态语义（`pending`/`approved`/`rejected`）通过共享的 `ReviewStatusBadge` 组件统一呈现。`AdminReview` 的审批请求自 2026-11 起携带**乐观并发绑定**：approve 请求体带上审核人所看内容的 `updatedAt` 毫秒值（`expectedUpdatedAt`，非法输入在序列化时剔除）与 `mediaReview: true`；含 `extraVideos` 的剧集需先查看详情再审批，送审内容在查看后被创作者改写时后端回 409 REV0007，前端失败路径也会刷新表格让审核人看到新内容。新增的「单集链接」页签用 `review-single-links` 资源列出待审的封面/链接变更，通过 `PUT /api/review/single-links/:id` 审批（驳回必须填 note）。剧集审核与版本变更的完整流程见 [剧集发布与审核](../workflows/episode-publishing-and-review.md)。

`AdminEpisodes` 是唯一按角色分裂数据源与列的页面：creator 走 refine 资源 `my-episodes`（`GET /api/creator/my-episodes`，fetchAll `limit=200` 循环拉全量）、其他角色走资源 `episodes`（`GET /api/episodes`，server 分页 `page/limit=20`、`sort=latest`，仅返回 approved），搜索为客户端过滤（creator 视图）或服务端 `search` 参数（admin 视图）；creator 视图把"审核状态"列换入、隐藏"创建者"与"授权编辑"列、没有删除按钮，且仅在 `reviewStatus === 'rejected'` 时出现"重新提交"按钮（`POST /api/episodes/:id/resubmit`）。单集管理表单的「显示序号」字段（`episodeLabel`）改为**必填并自动预填「第N集」**（`formatEpisodeLabel(n)`，空提交被 `episodeLabelRequired` 拦截），编辑读取回退链 `episodeLabelCustom ?? episodeLabel ?? formatEpisodeLabel(episodeNumber)`；单集「标题」同样是提交前手动校验的必填项：`Form.Item` 的 `required` 只渲染星号、没有 `rules`，空标题会被 `titleRequired` 在后端 400 之前拦下。创作者的**单集封面与播放链接走审核而非角色门禁**：表单现在允许 creator 编辑 `platformLinks` 与 `coverImage`，提交时附加 `linkReviewRevision`（取 `linkReview.revision`），新值进 `linkReview` 待管理员在「单集链接」页签审核（若服务端未返回 `singleLinkReviewEnabled` 则前端拦为 `linksReviewUnavailable`）；管理员编辑页若遇到 `linkReview` 会提示覆盖审核值。更新仍走 `$set` 语义，未变化的 `coverImage` / `platformLinks` 会被前端剔除以保持原值。剧集编辑页还新增 `extraVideos`（花絮/预告，最多 50 条，含封面上传）与单集预览封面，写入受 `episodeMediaEnabled` 开关约束；剧集编辑页的 CAPTCHA 已移除。单集列表新增**排序序号列**（按当前数组顺序渲染 `index + 1`，与 `episodeLabel` 的显示序号解耦），排序有两条入口、共用同一段保存逻辑：桌面是**拖拽**（`handleSingleDrop` 用 `dataTransfer` 里的 id 定位源行与目标行），窄屏（`useMediaQuery('(max-width: 768px)')` 命中）时在每张卡片操作列渲染「上移 / 下移」按钮（`moveSingleEpisode(id, ±1)`，首行禁用上移、末行禁用下移），两者都先在前端数组内 splice 重排、再交给 `persistSingleEpisodeOrder` 重排 `episodeNumber` 并按并发 5 批量保存（只提交有变化的行，携带未改动的 `episodeLabel`，因此自定义显示序号不随排序漂移）；列表下方的提示文案也随之切换 `adminEpisodes.mobileReorderHint` / `reorderHint`。剧集标签输入支持中英文逗号混排（`split(/[,，]/)` 后逐项 trim 去空）。删除操作本身是软删除，记录进入回收站，由 `AdminEpisodeTrash` 承接恢复或彻底清除。

### 站点外观与内容

| 页面 | 职责 | 主要接口 |
| --- | --- | --- |
| `AdminCategories` | 分类树/列表的增删改 | `/api/categories` |
| `AdminBanners` | 首页轮播图增删改与启用开关 | `/api/banners`、`/api/banners/all` |
| `AdminSiteContent` | 以 key 为单位的站点文案：`about`、`settings`（站点名/欢迎语/PWA/背景）与隐私政策、用户协议等页面 | `/api/site-content/`、`PUT /api/site-content/:key` |
| `AdminThemes` | 壁纸主题管理：系统/个人、启用停用、默认主题、JSON 导入导出 | refine 资源 `themes`（`/api/themes/all`、`POST /api/themes`、`PUT·DELETE /api/themes/:id`） |
| `AdminThemeReview` | 主题投稿三档审批（`pending`/`approved`/`rejected`），通过即上架为系统主题 | refine 资源 `themes` + `useCustomMutation` 打 `POST /api/themes/:id/review` |
| `AdminAnnouncements` | 公告的发布/编辑/删除，以及横幅、弹窗、站内通知、邮件推送开关 | `/api/announcements`、`/api/announcements/:id/send-email`、`/api/announcements/:id/send-notification` |

`AdminSiteContent` 的保存是"读全量 → 按 key 拼 JSON → 回写"的模式，且当 `editingKey === 'settings'` 时会调用 `SiteSettingsContext` 的 `refreshSettings()`，让站点名、欢迎语、PWA 图标等立即在全站生效，无需刷新页面。写入 `settings` 与 `about` 的连带影响见 [站点设置与公告](./site-settings-and-announcements.md)。

主题两个页面的分工：`AdminThemes` 是"素材与上架状态的家"，`AdminThemeReview` 是"投稿的审批台"。前者用 `isSuper` 决定新建主题是否直接标为系统主题（`isSystem: isSuper`），并承载 `isDefault`/`enabled`/`isSystem` 三个开关；后者只做审批动作并通知作者。主题渲染机制见 [主题与外观](./theming-and-icons.md)。两页都不再直接引用 `API.THEMES.*` 常量，它们已被 Refine 资源 `themes` 取代（`create` 显式声明为 `/api/themes`），`apiEndpoints.js` 里的 `THEMES` 分组如今只剩前台与主题工坊在用。

### 运营处置

| 页面 | 职责 | 主要接口 |
| --- | --- | --- |
| `AdminReports` | 举报分档（`pending`/`resolved`/`dismissed`）与处理备注 | `/api/reports/list`、`/api/reports/resolve/:id` |
| `AdminFeedback` | 用户反馈的状态流转（`pending`/`read`/`replied`）与回复 | `/api/feedback`（`GET`/`PUT`） |
| `AdminFriendLinks` | 友链增删改与申请审批（`approved`/`rejected`） | `/api/friend-links/all`、`PUT /api/friend-links/:id` |
| `AdminAnalytics` | 实时在线、周期概览、活跃热力图、剧集生命周期，30 秒轮询实时数据 | `/api/stats/realtime`、`/api/stats/overview?period=`、`/api/stats/activity-heatmap`、`/api/stats/episode-lifecycle` |
| `AdminStats` | 聚合指标卡（总剧集/待审/总用户/关注/评分/待处理举报/30 天新增/7 天与 30 天活跃）与分布图 | `/api/stats/overview` |

这一组大多是"列表 + 状态按钮"的形态，写操作集中在一个 `PUT` 上，因此页面代码量与状态机都比较小。`AdminAnalytics` 与 `AdminStats` 数据源重叠（都读 `/api/stats/overview`），区别是前者带 `period` 参数与多张图表、后者是一次性快照且没有入口卡片。

### 账号与平台运维

| 页面 | 职责 | 主要接口 |
| --- | --- | --- |
| `AdminUsers` | 账号列表、搜索/角色筛选、新建后台账号、改角色、删除 | `/api/admin/users`、`/api/admin/register`、`/api/admin/role/:id`、`/api/admin/user-admin-access/:id` |
| `AdminSessions` | 全站登录设备列表，踢单个设备或某用户全部设备 | `/api/user-sessions/all`、`/api/user-sessions/admin/:id`、`/api/user-sessions/admin/user/:userId/all` |
| `AdminAuditLogs` | 管理员操作流水，按动作/管理员过滤，30 条分页 | `/api/audit-logs` |
| `AdminBackup` | 数据库 JSON 导出下载与导入（可选 `overwrite`） | `/api/backup/export`、`/api/backup/import` |
| `AdminEmailSettings` | SMTP 配置读写与测试发信 | `/api/site-content/email`、`/api/site-content/test-email` |
| `AdminApiUsage` | RSS/接口调用量按天聚合与热点端点排行 | `/api/rss/api-usage?days=` |

`AdminUsers` 是后台唯一的角色写入口，其改角色逻辑按目标角色分流：涉及 `superadmin` 或 `creator` 的升降级走 `PUT /api/admin/role/:id`，普通用户与管理员之间的切换走 `PUT /api/admin/user-admin-access/:id`（`adminAccess: true/false`）。当前登录账号自身那一行不渲染选择器与删除按钮，`handleDeleteUser` 也会先拦截"删除自己"。新建账号只允许 `admin` / `creator` 两种角色，因此**新增超管无法通过界面完成**，只能由既有超管走角色变更接口授予。

## 共用模式

后台页面在实现上高度同构，改动时按这些共同点定位能少走很多弯路：

- **传输层：`adminApi`**。`src/utils/adminApi.js` 只是 `axios` 的五个方法别名，刻意不加任何 `Authorization` 头，认证完全依赖 httpOnly cookie。因此所有后台请求都会经过 `src/utils/axiosConfig.js` 的全局拦截器：请求侧为写操作挂 `X-XSRF-TOKEN`；响应侧遇到 `401` 先尝试 `/api/auth/refresh` 再重试，最终失败时因为路径以 `/admin` 开头会**整页跳转** `/login`；遇到 `419` 走同一套刷新逻辑；遇到 `403` 且带 `forceEmailChange` 则触发强制改邮箱流程。对后台的直接后果是：任何一次权限失效都会导致整页卸载重载，页面上未提交的编辑内容随之丢失。
- **列表与数据层**：15 个列表/CRUD 页走 Refine（`useTable`/`useList`/`useCreate`/`useUpdate`/`useDelete`/`useCustomMutation`），表格用 Arco `Table`（**必须用 `columns` props 传列，`<Table.Column>` children API 在当前版本渲染为空**），分页条用 Arco `Pagination` 且渲染条件按 `result.total > 0`（按当前页数据判空会让空页的分页条消失、把用户卡死）。分页模式：client（`AdminUsers`、`AdminFriendLinks`、`AdminEpisodes` creator 视图；provider 返回全量、refine 内部切片，**dataProvider 不得再切片，否则双重分页第 2 页起为空**）与 server（`episodes`/`episode-trash`/`review-*`/`reports`/`feedback`/`audit-logs`）并存；fetchAll 类资源（`admin-users`/`my-episodes`/`review-all-full`）按 `limit=200` 循环依赖 `totalPages`；新增的 `review-single-links` 走 server 分页。其余 8 个手写页保持 `adminApi` + 原生按钮组。
- **窄屏列表：`AdminResponsiveTable`**。它是 Arco `Table` 的响应式包装：桌面直接透传 `columns`/`data`/`rowKey`/`expandedRowRender` 等全部 props，移动端（`useMediaQuery('(max-width: 768px)')`）把每行渲染成一张卡片：第一个数据列当卡片标题、最后一列当操作行、其余列变成「标签 / 值」对，空值显示 `-`。列可用 `mobile: 'title' | 'actions' | 'hidden'` 覆盖默认分派，`mobileActions={false}` 可关掉「末列即操作行」的推断；加载态是一个居中的 `<Spin>`，空态优先用调用方传入的 `noDataElement`。当前 **7 个页面**用了它：`AdminEpisodes`、`AdminUsers`、`AdminCategories`、`AdminReview`、`AdminEpisodeTrash`、`AdminAuditLogs`、`AdminFriendLinks`；样式在 `src/styles/admin.css` 的 `.admin-mobile-card*` 一组，断点 768px 在 JS 常量与 CSS `@media` 两处各写一遍，改一处不会带动另一处。其余后台页仍在用裸 `Table`，所以后台的移动端体验并不统一，新增列表页应直接用 `AdminResponsiveTable`。**移动端专属操作**的现成范例是 `AdminEpisodes` 单集卡片上的「上移 / 下移」（`isMobile &&` 条件渲染在操作列里），因为 HTML5 拖拽在触摸设备上不可用，这类交互必须另给按钮。
- **页面头部**。规范是项目自有 `admin.css` 的 `.admin-page-header`（左 `.admin-page-title`/`.admin-page-desc`、右 `.admin-page-actions`）骨架，覆盖全部后台页面：标题不带 emoji、配色走 CSS 变量。新后台页直接沿用该骨架，不要再手写 flex + `<h2>` 头部。
- **内容编辑表单**。剧集新增/编辑与管理员新增账号是整页表单；迁移后的分类、轮播图、友链、创作者主页等用 Arco `Modal` + Arco `Form`（layout vertical，提交走 refine mutations）。两种形态并存：重表单（多字段+上传+裁剪）用整页，轻表单用 Modal。
- **搜索**：列表页用后台专用的 `AdminSearchInput`（`AdminEpisodes`、`AdminUsers`），它在本地 `data` 上按 `searchKey` 过滤并给出最多 8 条候选，支持上下键与回车选中；公开站的 `SearchInput` 与它完全独立，两者不要混用。空列表用 `EmptyState`（可带插画变体与行动按钮）。
- **弹窗与确认**：仍在用项目自有 `Modal` 的是版本历史（`EpisodeVersionHistory`）与少数只读详情；破坏性/敏感操作统一走 Arco `Popconfirm`（删除、恢复、强制下线、审批）或项目自有 `ConfirmModal`（版本回滚需要更醒目的确认）。**`window.confirm`/`alert` 已全部清除**。原生对话框样式与后台不一致且会阻塞页面（曾弹到操作者脸上）。
- **提示**：没有全局 toast。每个页面自管 `error` / `success`（或 `message`）state，渲染成 `.error-message` / `.success-message` 区块，成功文案多用 3 秒定时器自动清除。
- **i18n**：所有可见文案走 `useI18n()` 的 `t()`，日期用 `new Date(...).toLocaleDateString(locale)` 适配中英格式。核心命名空间为 `adminDashboard`（卡片标签与描述）、`pageTitle`（浏览器标题）与各页自己的命名空间（`adminEpisodes`、`adminUsers`、`adminThemeReview`…）。
- **错误边界**：`src/components/AdminErrorBoundary.jsx` 实现了后台专用的错误面板（⚠️ + 错误信息 + 刷新按钮，通过 `static contextType = I18nContext` 取文案），但 `App.jsx` 只 `import` 了它、**从未挂载**；后台实际由 `App.jsx` 底部的通用 `ErrorBoundary` 包裹。也就是说当前后台任何一个页面抛错都会让整棵 App 树落到通用错误页。若需要"后台单页崩溃不影响外壳"，必须显式把 `AdminErrorBoundary` 包到 `AdminLayout` 的 `Outlet` 外层。
- **路径常量**：`src/utils/apiEndpoints.js` 里有完整的 `ADMIN` 区块，但后台页面基本都直接写 `/api/...` 字面量，列表/CRUD 页则走 `refineDataProvider` 的资源映射；同一能力可能有两套前缀（例如 API 用量走 `/api/rss/api-usage`）。改接口路径时需要全局搜索，不能只改常量表。

## 新增后台页的同步清单

后台的"一个功能"分散在五个位置，漏一处就会出现孤立页面或缺失文案。按顺序核对：

1. **`src/App.jsx`**：用 `lazy(() => import('./components/AdminXxx'))` 声明，并在 `/admin` 布局路由下加 `<Route path="xxx" element={<AdminGuard roles={ADMIN_ROLES_XXX}><AdminXxx /></AdminGuard>} />`。角色集合必须与后端 handler 的 `Protect` 要求一致（`ALL`/`UP`/`SUPER`）。
2. **`src/App.jsx` 的 `getRoutePageTitleKey`**：加 `if (pathname.startsWith('/admin/xxx')) return 'pageTitle.adminXxx';`，否则浏览器标题会回落到默认值。注意该函数用 `startsWith`，`/admin/creator-profile` 与 `/admin/creator-profiles` 这类前缀重叠的路径必须把更长的写在前面。
3. **`AdminLayout` 的 `NAV_GROUPS`**：在合适的组里加 `{ to: '/admin/xxx', key: 'pageTitle.adminXxx', roles: [...] }`，否则侧栏没有入口。
4. **`src/components/AdminDashboard.jsx`**：在 `cards` 数组里加一项，用 `show: isSuper` / `isAdmin` / `isCreator` / `true` 决定可见性，有待办队列的再填 `badge: pendingCounts.xxx`。
5. **页面自身的角色门（可选）**：若页面还要做二次限制，在 `useEffect` 里 `if (admin.role !== 'superadmin') navigate('/admin/dashboard', { replace: true })`，与现有 9 个页面保持一致。
6. **`src/locales/zh.js` 与 `src/locales/en.js` 同步**：`adminDashboard.*`（卡片标题与描述）、`pageTitle.adminXxx`、以及页面自己的文案命名空间。项目约定新字符串必须同时加到两个语言文件，缺英文键会回退到中文文案。
7. **（可选）`/api/admin/pending-counts` 消费**：若新页承接一种待办，需要后端在该响应里加字段，并在 `pendingCounts` 初值对象里补上默认 `0`，否则首帧渲染会取到 `undefined`（徽章条件是 `card.badge > 0`，会静默隐藏）。
8. **列表/CRUD 页（Refine）**：在 `src/utils/refineDataProvider.js` 的 `RESOURCES` 里登记资源（list/create/update/deleteOne/listKey/clientSide/serverPagination/fetchAll），页面用 refine hooks、表格用 `AdminResponsiveTable`（自动获得移动卡片布局，并在列上按需写 `mobile`）；**server 模式**页记得让后端返回 `total`；**下拉选择器需要全量时**用 `fetchAll` 资源 + `useList({ pagination: { mode: 'off' } })`（分页 useTable 只给当前页）。`useCustomMutation` 成功后要手动 `refetch()`（不带 resource 不会自动失效列表缓存）。

## 已知陷阱

| 现象 | 原因 | 影响 |
| --- | --- | --- |
| 进入后台白屏一小段 | `AdminLayout` 在 `loading`/`!admin` 时 `return null` | 无 loading 指示，弱网下像卡死 |
| 一次进入触发 2–3 次 `verify` | 跳板 + Layout + Guard 各校验一次，且都是新请求 | 后端 verify 压力与延迟叠加 |
| `/admin/stats` 无人可达 | 仪表盘没有对应卡片，其他页面也无链接 | 数据统计页形同隐藏功能 |
| 直连 URL 被送回仪表盘 | 路由层 `AdminGuard roles` 已覆盖全部后台页；角色不足即 `replace` 到仪表盘 | 这是体验层拦截，安全边界仍在后端 |
| 待办徽章不消失 | 徽章只在仪表盘挂载时拉一次，无轮询 | 处理完待办后需离开并回到仪表盘才更新 |
| 后台单页报错导致整块界面消失 | `AdminErrorBoundary` 已实现但未挂载，实际由通用 `ErrorBoundary` 兜底 | 后台丢失外壳与返回入口 |
| 列表页接口报错直接崩进 ErrorBoundary | 曾把独立函数写成 `tableQuery.formatApiError(...)`（非方法） | 已修正为 `formatApiError(tableQuery.error, ...)`；同类误用会抛 TypeError |
| Arco Table 整块不渲染 | `<Table.Column>` children API 在当前版本输出为空 | 一律用 `columns` props 传列 |
| 主题审批/举报处理成功但列表不更新 | `useCustomMutation` 不带 `resource` 不会自动失效列表缓存 | mutation 成功后手动 `tableQuery.refetch()`/`listQuery.refetch()` |
| 角色筛选/统计只覆盖前 20 条 | `useList({ pagination: { mode: 'off' } })` 打到默认 `limit=20` 的分页端点 | 全量需求用 `fetchAll` 资源（如 `review-all-full`）或自带全量语义的端点 |

## 验证与运维

仓库没有配置测试运行器（`AGENTS.md` 明确"No test runner is configured"），后台改动的验证依赖 `npm run lint`（`--max-warnings 0`）、`npm run build` 与手工走查。手工走查最小路径：用三种角色分别登录后台，确认仪表盘卡片集合与上表一致；对每个组件内角色门页面直接输入 URL，确认重定向到 `/admin/dashboard`；确认 `pending-counts` 各字段为 0 时无徽章、非 0 时红色徽章出现在正确卡片上。本地联调必须接真实后端（Vite 将 `/api` 与 `/uploads` 代理到 `localhost:5000`）；旧文档提到的仓库根 `mock/server.mjs` 已删除（`mock/` 目录整体不存在），不要再按旧说明去 `node mock/server.mjs`。

相关阅读：[路由与守卫](../architecture/routing-and-guards.md)、[后端接口地图](../integrations/backend-api-map.md)、[剧集发布与审核](../workflows/episode-publishing-and-review.md)、[站点设置与公告](./site-settings-and-announcements.md)、[主题与图标](./theming-and-icons.md)。
