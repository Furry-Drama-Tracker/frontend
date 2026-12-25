# admin-ng 独立后台 SPA

> 状态：初版可用；页面数据层已完成从 Refine 到 TanStack Query 的迁移，纯表单页已迁到 Arco Form（2026-12-25，`admin-ng` 分支）
> 范围：`/admin-ng/*` 独立构建与部署、现有认证/RBAC 复用、现有后台页面迁入、公共 PWA 隔离。
> 硬约束：现有 `/admin/*` 保持不动；既有后台外观、菜单文案/位置与主要操作路径不变。

## 与既定计划的关系

`docs/admin-multi-spa-arco-pro-plan.md` 中的 `/admin/` 挂载点按最新约束改为 `/admin-ng/`，原 `/admin` 完全保留、不迁移、不修改业务源码。本次沿用计划中的这些目标：

- 独立入口、独立样式/Context/PWA 生命周期；
- 唯一登录页仍在公共前台，后台没有登录页、登录接口或独立会话；
- 单一角色/权限清单驱动路由、菜单与页面守卫；
- PWA 不预缓存、不回退拦截 `/admin-ng/`，后台不注册 Service Worker；
- 构建期生成后台路由静态壳；
- 外观冻结：不采用 Arco Pro 默认主题，沿用现有 `admin.css` token 与中文文案。

本次没有把前台迁入 `apps/public` 的完整 monorepo 结构；`frontend/` 仍是前台根包并充当 npm workspace 根，`admin-ng/` 是独立 workspace 包。这样迁移风险最小，等新后台验收后再做 Phase 1 的整体目录搬迁。

## 目录与入口

```text
frontend/
├── package.json                 # workspaces: ["admin-ng"]；统一 build/dev 脚本
├── vite.config.js               # 公共前台；PWA 排除 /admin-ng
├── admin-ng/                    # 独立后台 SPA（@fdt/admin-ng）
│   ├── index.html               # 独立 HTML（CSP meta，不加载公共 index.css/PWA）
│   ├── vite.config.ts           # base=/admin-ng/，端口 3001，outDir=../dist/admin-ng
│   └── src/
│       ├── main.tsx             # React 19 adapter、axios 拦截器、polyfill、表单校验
│       ├── App.tsx              # basename 显式前缀路由、Gate、角色守卫、全局错误 toast
│       ├── routes/catalog.ts    # 菜单/路由/角色的单一来源
│       ├── api/                 # http.ts 类型化请求封装、queryClient.ts
│       ├── features/            # 领域模块：types/schemas/api/queries/mutations
│       ├── layout/AdminLayout.tsx
│       ├── auth/AdminSessionContext.tsx
│       ├── auth/ForceSetupNotice.tsx
│       ├── contexts/            # I18n、SiteSettings、兼容用 AuthContext 适配器
│       ├── utils/               # axiosConfig、publicSite、errorMeta 等
│       ├── components/          # 从现有后台复制过来的页面与共享组件
│       ├── locales/             # 独立中英文文案
│       └── styles/admin.css     # 后台 token 与样式
├── tests/admin-ng/              # 环境变量驱动的 Playwright 冒烟/跨角色流程回归
```

`admin-ng` 的页面组件、`admin.css`、i18n、`I18nContext`、`SiteSettingsContext` 来自当前后台（同仓 GPL 代码），保持视觉/交互一致；新增的入口、布局、会话守卫、请求层、路由清单和构建配置在 `admin-ng` 内独立维护。

## 路由与 RBAC

`src/routes/catalog.ts` 定义 23 个页面、分组和可访问角色，同时供侧栏菜单、`<Route>` 生成、`RoleRoute` 守卫和构建期路由壳生成使用。角色判定仍以后端 `Protect` 为最终依据：

| 角色 | 可见页面 |
| --- | --- |
| `creator`（创作者） | 控制台首页、剧集管理、管理主页 |
| `admin`（内容管理员） | 在 `creator` 基础上增加剧集回收站、分类管理、轮播图管理、审核管理、举报管理、用户反馈、数据分析、数据统计 |
| `superadmin`（系统管理员） | 全部 23 个页面 |

更细的 `ADMIN_UP_ROLES`（admin/superadmin）与 `SUPER_ONLY_ROLES`（superadmin）在 catalog 内按页面标注，菜单与路由守卫都由 catalog 驱动；部分复制页面仍保留与 catalog 等价的历史页面级判断，后续可继续清理。直接访问无权路由会回到 `/admin-ng/dashboard`；已登录但无后台角色的账号（`role=user`）由 `/api/admin/verify` 的 403 呈现“没有访问权限”页，不会被踢回登录页。

## 认证与会话

- 未登录访问任意 `/admin-ng/*`：守卫调用 `/api/admin/verify` 得到 401 → 跳转公共前台 `/login?next=<当前后台绝对地址>`。
- 公共服务地址：开发默认 `http://localhost:3000`；生产同源为空。可通过 `VITE_PUBLIC_SITE_URL` 覆盖。
- 公共登录页的 `next` 只接受 `/admin-ng`（含子路径）目标；生产要求同源，开发额外允许 localhost/127.0.0.1 的 admin-ng 端口。覆盖密码、2FA、Passkey、QQ 回调。
- 强制 2FA / 强制修改初始邮箱：登录停留在公共前台完成阻断流程，完成后 `App.jsx` 自动回到保存的 `next`；若直接进入 admin-ng 且服务端仍返回 `force2FASetup/forceEmailChange`，后台显示“去网站前台完成 / 重新检查”提示，不提供后台内设置流程。
- 请求层（`admin-ng/src/utils/axiosConfig.js`）复用 cookie + CSRF + 401/419 刷新重试语义；后台对 `skipRedirect` 的验证请求自行决定跳转，其他请求刷新失败时带 `next` 跳登录；403 不跳登录。
- 心跳：会话有效时每 5 分钟 `POST /api/user-sessions/heartbeat`。
- 退出登录：调用 `/api/admin/logout`、清理本地缓存后跳到公共 `/login`。

## 数据请求层

- 所有后台请求共用 `axiosConfig.js` 的单例：自动附带 `withCredentials`、`X-Requested-With`、`X-XSRF-TOKEN`，捕获响应里的新 CSRF token；419/401 单飞刷新并重试原请求。
- 新页面统一通过 `src/api/http.ts`（只负责解包 `response.data`）和 `src/features/<domain>/` 访问接口。每个领域模块拆成 `types.ts`、`schemas.ts`、`api.ts`、`queries.ts`、`mutations.ts`，页面只调用领域 hooks，例如 `useCategoriesQuery`、`useCreateCategory`、`useAuditLogsQuery`。
- 服务端状态统一用 TanStack Query：`QueryClientProvider` 挂在 `App.tsx`，服务端分页使用 `keepPreviousData`；mutation 在成功/失败后按查询键前缀失效相关列表与详情；登出时调用 `queryClient.clear()`，避免跨账号残留缓存。查询默认只对网络错误和 5xx 重试一次，mutation 不重试，避免丢失响应后重复写入。
- 写入请求在领域模块 `api.ts` 内用 Zod 校验载荷（如 `categoryPayloadSchema.parse`），Arco Form 负责用户输入层的提示与必填校验；两层都保留，防止绕过表单把错误结构发给后端。
- Refine 已从 `admin-ng` 完全移除：`@refinedev/core` 依赖、`refineDataProvider.js`、`refineAuthProvider.js` 与 `AdminLayout` 的 `<Refine>` 包装均已删除；所有原 Refine 页面（分类、公告、轮播图、友链、用户、审核、举报、反馈、主题、主题审批、回收站、剧集等）均已改用领域 hooks。`adminApi` 也已删除：登录态校验、上传、主题壁纸、站点设置、数据统计/分析、API 用量、备份导出、版本历史等所有请求都通过 `api/http.ts`（或调用它的 feature api 模块）走同一个 axios 拦截器单例；旧页面/共享组件不再直接导入裸 `axios`。
- 5xx 事件 `api-error` 在 `App.tsx` 中展示全局可复制错误 toast。

## 构建与部署

```bash
npm install                 # 根依赖 + admin-ng workspace 依赖
npm run dev                 # 公共前台 http://localhost:3000
npm run dev:admin-ng        # admin-ng http://localhost:3001（/admin-ng/）
npm run build               # 先构建公共前台到 dist/，再构建 admin-ng 到 dist/admin-ng/
npm run build:admin-ng      # 仅 admin-ng
npm run typecheck:admin-ng  # tsc --noEmit
npm run lint                # 全仓 JS/JSX ESLint
```

- 产物：`dist/index.html`（公共前台）、`dist/admin-ng/index.html`（后台入口）以及 `dist/admin-ng/<route>/index.html` 路由静态壳（由 `routes/catalog.ts` 的 `ADMIN_ROUTE_PATHS` 在构建期生成）。
- 公共 PWA：`navigateFallbackDenylist` 增加 `/^\/admin-ng(\/|$)/`，`globIgnores` 增加 `admin-ng/**`；后台不注册 Service Worker。
- 同源部署：静态服务器对 `/admin-ng/*` 先查静态文件/目录，再回 `dist/admin-ng/index.html`；nginx 示例：

  ```nginx
  location /admin-ng/ {
      try_files $uri $uri/ /admin-ng/index.html;
  }
  ```

- ESA 单 Pages 项目仍只需 `npm run build` + `notFoundStrategy: singlePageApplication`；已知 23 个后台路由的静态壳可正常命中，未命中的 `/admin-ng/*` 会落到公共 `index.html`（仅未知路径）。
- `vite.config.js` 的 Workbox 模式：检测到 `os.cpus()` 为空（本机 Android/proot 容器）时使用 Workbox development 模式，避免 `@rollup/plugin-terser` 的 worker pool 因 `maxWorkers=0` 永不创建 worker 而导致公共构建挂起；正常主机/CI 仍为 production 模式。

## 本地测试（使用本机 DocumentDB）

不安装 MongoDB：后端 `MONGO_URI` 指向本机已启动的 DocumentDB gateway（`127.0.0.1:10260`，TLS 自签证书；本次测试使用 `tls=true&tlsInsecure=true&directConnection=true`）。Windows/Android proot 下需要按本机既有方式启动 DocumentDB Local 的 PostgreSQL 18 与 gateway；启动日志里的 `indexes.Ensure` 在 `themes` 集合上超时是非致命告警，后端仍可服务。

本次在 `admin-ng` 分支用测试账号验证过：

- `creator01`（creator）：登录（无 2FA，公共登录页含 Altcha）→ `/admin-ng/episodes` → 仅显示 控制台首页/剧集管理/管理主页；直接访问用户、主题、备份、回收站、审核页均回控制台。
- `admin01`（admin，已开 2FA）：11 个菜单可见；不可见的用户管理/主题/备份/公告/站点内容/友情链接等直接访问均回控制台；11 个允许页面正常渲染。
- `tester01`（superadmin，已开 2FA）：23 个菜单可见，全部路由渲染正常。
- `fan01`（user）：已登录账号访问 `/admin-ng/dashboard` 显示“没有访问权限”页，未跳登录页。
- 生产构建下公共登录页 `?next=` 回跳、admin-ng 深链刷新、公共 PWA 激活后不缓存/不劫持 admin-ng，均已验证。
- 数据层迁移后，在本机 DocumentDB 上验证了：分类新增/编辑/删除、操作日志分页与过滤、公告新增/编辑/删除、轮播图创建/启停/删除、友链创建/删除、管理员账号创建/清理、剧集编辑与单集增删、审核通过、回收站恢复/彻底删除，以及三角色菜单/路由/直接访问回归。
- 余下页面迁移后，逐一验证了 23 个后台路由的加载与接口错误情况，并额外验证：分析页 30 天切换、API 用量天数切换、主题编辑器壁纸加载、备份导出、剧集版本历史查询；轮播图 CRUD 在图片上传组件改用 `http` 后也再次通过。
- 回归测试已入库在 `tests/admin-ng/`：`smoke.mjs` 覆盖 23 路由、分析/API 用量/主题/备份交互、分类 CRUD；`flows.mjs` 覆盖创作者路由守卫、剧集编辑、单集增删、审核通过、回收站恢复与彻底删除；`forms.mjs` 覆盖站点内容设置/关于我们/隐私政策保存、语言切换、邮件设置表单、创作者主页社交链接增删与头像绑定、备份控件。
- 纯表单页的 UI 迁移：`AdminSiteContent`、`AdminEmailSettings`、`AdminCreatorProfile`、`AdminBackup` 已改为 Arco Form/Input/Button/Alert/Checkbox/Tabs/ColorPicker/DatePicker；字段与保存契约保持不变（标题变为必填，页面内联校验更早拦截错误）。共享的 `ImageUploader`、`SystemWallpaperManager`、`ThemeEditorModal` 仍保留原有的图片裁剪/主题壁纸自定义交互，但其请求和 disabled 支持已与新表单兼容。

### 运行入库的 E2E

测试通过环境变量获取账号和令牌，不把密码、TOTP secret 或 `DEV_API_TOKEN` 写进仓库。先启动本机后端（需带 `DEV_API_TOKEN`）和 `npm run dev:admin-ng`，然后：

```bash
# 必填：测试环境地址、后端 DEV_API_TOKEN（登录时 altcha=dev 使用）
export ADMIN_NG_E2E_BASE_URL=http://localhost:3001
export ADMIN_NG_E2E_DEV_TOKEN=...

# superadmin：smoke.mjs 必需；flows.mjs 也使用
export ADMIN_NG_E2E_SUPER_ACCOUNT=...
export ADMIN_NG_E2E_SUPER_PASSWORD=...
export ADMIN_NG_E2E_SUPER_TOTP_SECRET=...   # 账号启用 2FA 时必填

# creator：flows.mjs 必需（用于创建待审核剧集）
export ADMIN_NG_E2E_CREATOR_ACCOUNT=...
export ADMIN_NG_E2E_CREATOR_PASSWORD=...
export ADMIN_NG_E2E_CREATOR_TOTP_SECRET=... # 账号启用 2FA 时必填

npm run test:admin-ng:smoke
npm run test:admin-ng:flows
npm run test:admin-ng:forms
# 或一次跑完
npm run test:admin-ng:e2e
```

- 也可以用 `ADMIN_NG_E2E_SUPER_STORAGE=/path/to/state.json`、`ADMIN_NG_E2E_CREATOR_STORAGE=...` 传入 Playwright 已登录 `storageState`，此时该角色不调用登录接口（登录接口有频控时推荐）。storage 文件含登录 cookie，不要提交。
- 测试会创建并清理测试分类/剧集；只对本地或一次性测试环境运行，不要指向生产。
- 当前入库脚本覆盖 superadmin 全路由、creator 路由守卫与跨角色主流程，以及纯表单页的主要交互；普通 admin 的完整角色矩阵和更多边界用例可按需扩展。

## 已知差异与下一步

- 视觉/菜单/操作路径保持现有后台原样（未采用 Arco Pro 默认皮肤）；任何可见调整仍需单独确认。
- 尚未把前台目录迁入完整 `apps/public` monorepo，也未把后台页面内联的角色判断全部清零（角色矩阵已集中到 `catalog.ts`，复制页面里仍保留个别页面级判断，后续逐页迁移时清理）。
- 数据层已完成 Refine 与 `adminApi` 移除、TanStack Query 领域层入驻和统一 `http` 请求封装；关键流程已整理为环境变量驱动的 Playwright 回归脚本，后续可按需扩展普通 admin 角色矩阵与更多边界用例。
- 强制 2FA/改邮箱完成后的自动回跳依赖 `sessionStorage` 保存的 `post_login_next`；仅在从带 `next` 的登录页发起时存在，其他入口只显示后台引导提示。
