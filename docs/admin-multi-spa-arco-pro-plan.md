# 前台/后台双 SPA 拆分与后台 Arco Pro 重构计划

> 状态：草案（2026-12-16）
> 范围：前端 monorepo 化、后台独立 SPA、同 dist 路径部署、认证回跳、Arco Design Pro 采用、渐进式替换自研后台基础设施。
> 硬约束：不改变现有后台的主要外观、菜单文案/位置与操作路径；培训视频和已发群资料仍是用户的验收基线。
> 实施偏差（2026-12-24）：新独立后台先挂载在 `/admin-ng/`，现有 `/admin/` 完整保留且不改动；实施记录见 [admin-ng-spa.md](./admin-ng-spa.md)。
> 数据层偏差（2026-12-24）：`admin-ng` 未保留 Refine，统一为 TanStack Query 领域 hooks + Zod 写入边界校验 + 复用 `axiosConfig.js` 的单一请求层；旧 `/admin` 仍按原实现保留。

## 1. 背景与目标

### 目标

1. 把前台和后台拆成两个独立 SPA，构建到同一个 `dist`，前台在 `/`，后台在 `/admin/`，继续托管在阿里云 ESA 单个 Pages 项目。
2. 认证仍是一套 RBAC 账号体系和唯一登录页，登录由前台处理；后台没有独立登录页、登录接口或登录状态。
3. 后台以 Arco Design Pro React 脚手架/社区验证过的实现为主要代码来源，减少自研基础设施带来的缺陷。
4. 后台仍面向 14–20 岁、信息技术水平一般的创作者和内容管理员；保持培训过的界面和流程，提高鲁棒性和可扩展性。
5. 后台依赖可独立维护：不受前台 `classic/modern` 版本切换和公共 PWA、公共 CSS、公共 Context 的牵制。

### 已确认的事实

- 当前前台和后台共用单个 Vite 应用、同一棵 `App.jsx` 路由树和 Provider 栈。
- 后台 23 条受保护路由、29 个 `Admin*` 文件，约 9,000 行；当前后台是自绘 `AdminLayout` + Arco 组件 + `admin.css`，不是直接使用 Arco Pro 默认模板。
- `/admin` 目前被 `siteVersion.js` 强制切到 `classic` 模块图，使用旧版 CSS/locales，这是后台外观和行为的额外耦合来源。
- 后台登录由公共 `POST /api/auth/login` 完成，`GET /api/admin/verify` 做角色校验；admin/superadmin 强制 2FA。
- 当前注册用户 29 个：`user` 14、`creator` 13、`superadmin` 2（含调查账号），没有 `role=admin` 的账号。
- 生产设备抽查（排除调查账号后的 28 人）：手机 18、桌面 10；Android 9/10 共 6 人；Chromium 最低观察到 109；有 QQ、华为、小米浏览器和 WebView 用户。候选兼容基线：Chrome/WebView ≥ 109、Safari ≥ 15.4、Firefox ≥ 121；需用真实旧机复核。
- 所有用户和培训对象已经见过当前后台界面；外观/菜单大幅变化会直接让培训视频失效。
- Arco Design Pro 已由 09兽 在社群中开展过培训，并有真实使用案例；培训成本已经发生，这是选型的重要依据。

### 非目标（本计划首轮不做）

- 不改后台品牌视觉、不改菜单结构和主要操作路径，不做“新版界面”发布。
- 不重写后端业务 API；不增加新的登录体系、SSO 或 admin 专属认证。
- 不把业务审核模型（例如单集链接审核是否并入剧集编辑审核队列）与本次前端拆分捆绑；该问题单独立项。
- 公共前台的 `classic/modern` 双版本体系保留，只把 `/admin` 从这套切换中移除。

## 2. 目标结构

```text
frontend/                         # monorepo 根（esa.jsonc 在此）
├─ package.json                   # npm workspaces
├─ apps/
│  ├─ public/                     # 前台 SPA + 唯一登录/账号流程
│  └─ admin/                      # 后台 SPA，Arco Design Pro 实现来源
└─ packages/shared/               # 纯 JS/TS 工具与跨端组件（不包含 AuthProvider/PWA）
```

- 构建：根脚本清理 `dist` → 构建 public 到 `dist/` → 构建 admin 到 `dist/admin/` → 生成后台路由静态壳。
- 部署：同一个 ESA Pages 项目、同一个 `dist`、`notFoundStrategy: singlePageApplication` 不变。
- 前台路由 `/`，后台 base `/admin/`，后台路由 `basename="/admin"`。
- 后台深链通过构建期生成 `dist/admin/<route>/index.html` 支持 `/admin/episodes` 等原有 URL（ESA 会自动补尾斜杠）。路由清单由后台路由配置生成，避免清单漂移。
- 公共 PWA：`navigateFallbackDenylist` 增加 `/^\/admin(\/|$)/`，`globIgnores` 排除 `admin/**`；后台不引入 `vite-plugin-pwa`。
- 开发：public 3000、admin 3001；后端开发 CORS 已包含这两个端口。

## 3. 认证与 RBAC 边界

- 前台保留唯一的 `/login`，以及注册、找回密码、邮箱验证、Passkey、QQ、2FA、强制 2FA、强制改邮箱等完整流程。
- 后台不包含 `/login` 路由、登录表单或登录 API 调用。
- 登录回跳：
  - 前台登录页支持 `next`（例如 `/login?next=/admin/episodes`），对密码、2FA、Passkey、QQ 等成功分支都生效；`next` 只接受同源 `/admin` 路径。
  - 强制 2FA/改邮箱先在前台完成，再回跳后台；不能把用户困在后台→前台→后台循环里。
  - 登录成功直接进入后台时，避免中间被迫落到前台首页。
- 后台启动守卫：
  - 未登录（401/419 刷新失败）→ 前台 `/login?next=<当前后台路径>`。
  - 已登录但角色不足 → 无权限页（或返回前台首页），**不能跳登录**。
  - `force2FASetup` / `forceEmailChange` → 引导到前台对应流程，完成后回跳。
  - 后台登录状态以服务端校验为准；前端权限只做展示和导航限制。
- 后台采用独立、轻量的认证客户端：
  - 复用 cookie + CSRF + 419/401 自动刷新逻辑，但未认证跳转目标是前台站点 URL；
  - 403 不触发登录跳转；
  - 不挂载公共 `AuthProvider`，避免后台独立刷新时重复创建用户会话；保留心跳。
- RBAC 单一来源：
  - 路由、菜单、操作权限统一到一份角色/权限清单；
  - 菜单过滤、路由守卫和页面级守卫都由同一清单驱动；
  - 删除各页面零散的 `admin.role !== ...`、`navigate('/admin/dashboard')` 逻辑；
  - 后台接口仍然以后端 `Protect` 角色校验为最终权限依据。

## 4. Arco Design Pro 采用策略

### 版本与兼容

- Arco Design Pro 是脚手架，不是运行时库；浏览器兼容由 React、Arco Design React、模板依赖和项目自身样式共同决定，不能直接引用官方旧兼容表作为验收标准。
- 后台包单独锁定 Arco Pro Vite 模板版本和依赖，不强行与 public 共用 React/Vite 版本；优先采用模板当前可运行、经过验证的组合（需在 Phase 0 确认具体版本与 React/Tooling 兼容性）。
- 当前 Arco Design React 2.66.x 已支持 React 19 adapter；若模板要求旧 React，则后台跟随模板锁定版本，不混搭。
- 后台建议使用 TypeScript（Arco Pro 模板本身为 TS），公共前台暂不迁移 TS。
- 兼容基线以实际数据与样式为准：Chrome/WebView ≥ 109、Safari ≥ 15.4、Firefox ≥ 121；低于基线的浏览器给出明确升级指引。Phase 0 用真实 Android 9/10 设备验证。

### 外观冻结

- 先截取当前后台（23 个路由、三种角色、360/390px 手机和桌面）作为视觉验收基线；培训视频作为人工验收参考。
- 采用 Arco Pro 的已验证代码，但不采用它默认的主题外观；保留现有 `admin.css` token、菜单结构、按钮/表单/卡片视觉和中文文案。
- 替换基础设施时逐页做截图对比；任何可见变化单独列出并确认后发布，必要时同步更新培训材料。

### 基础设施替换清单

| 自研部分 | 替换方向 |
| --- | --- |
| `AdminLayout`、`NAV_GROUPS` | Arco Pro 布局/菜单/路由配置 |
| `AdminGuard` + 各页面角色判断 | 单一权限清单 + 统一路由/菜单守卫 |
| `refineDataProvider` + `adminApi` 混用 + 手写 refetch | 选定 Arco Pro/统一请求层；页面不直接手写 fetch |
| 手写表单/校验、`window.confirm` | Arco Form/Modal/Table 等已验证组件 |
| 大量内联样式与自绘控件 | Arco 组件 + 保留现有 token；逐步清理自研 CSS |
| `classic` 强制、公共 Context/CSS 依赖 | admin 独立入口，不再加载公共 CSS/Theme/PWA |

数据层选型在 Phase 0 决定：优先采用 Arco Pro 模板自带请求/状态约定；若模板没有适用的服务端缓存，则统一用 TanStack Query。无论选哪种，最终不得在同一页面混用 Refine 与手写 `adminApi`。

## 5. 分阶段实施

### Phase 0：基线与护栏

**任务**

- 确认 Arco Pro 脚手架具体版本、依赖锁定和 React/Vite 组合。
- 截取当前后台 23 个路由、不同角色的视觉基线；整理培训视频中必须保持的元素。
- 复测浏览器/设备基线：Chrome/WebView 109、Safari 15.4、Firefox 121，重点 Android 9/10 真机。
- 接入 Playwright 冒烟测试（当前仓库只有 `playwright` 依赖，没有测试脚本）：登录、2FA/回跳、角色 401/403、创建/编辑剧集、单集链接送审、审核、上传。
- 配置 CI：lint + build + 类型检查（后台）+ 关键 E2E。

**验收**

- 基线截图、浏览器清单、E2E 测试清单可追溯；
- 锁定 Arco Pro 版本与依赖，并记录与现有后台外观的差异点。

### Phase 1：Monorepo 与双构建

**任务**

- 根 npm workspaces；`apps/public` 接管现有前台；`apps/admin` 建立独立入口。
- 先把现有后台代码原样迁入 `apps/admin`，保证外观/行为不变（此阶段不换 UI）。
- 抽 `packages/shared`：`apiBase`、`apiUrl/assetUrl`、`errorMeta`、角色常量、上传组件、公共 i18n 等框架无关内容；不共享 `AuthProvider`、ThemeContext、PWA。
- 根构建脚本：清理 `dist` → public → admin → 生成后台路由壳；`esa.jsonc` 保持单 Pages 项目。
- 公共 PWA 排除 `/admin/` 和后台资源；后台不注册 Service Worker。
- 开发端口与代理配置：public 3000、admin 3001；同源 API 调用沿用现有环境配置。

**验收**

- 一次 `npm run build` 产出 `dist/index.html` 与 `dist/admin/...`；
- `/admin/`、`/admin/episodes/` 等深链刷新可打开后台；
- 后台资源不进入公共 SW 预缓存，后台页面不走公共 SW 的 SPA 回退；
- 前台原有页面和 `/admin` 旧链接都不回归。

### Phase 2：认证与 RBAC 衔接

**任务**

- 前台登录页支持安全 `next`；覆盖密码、2FA、Passkey、QQ 回调、强制 2FA/改邮箱完成后的回跳。
- 后台实现轻量会话检查 + 角色守卫；区分 401（去登录）与 403（无权限）。
- 后台认证客户端：cookie/CSRF/刷新/登出；未认证跳前台登录；不重复创建用户会话。
- 用统一权限清单替换 `AdminGuard`、`NAV_GROUPS` 和页面角色判断；管理员/创作者/超管角色差异保持一致。
- 验证登出、会话过期、令牌刷新、403、强制 2FA/改邮箱流程。

**验收**

- creator/admin/superadmin/user 四种角色的入口、菜单和 403 行为正确；
- 未登录访问 `/admin/episodes` → 前台登录 → 成功回到 `/admin/episodes`；
- 已登录低权限用户不会被错误踢回登录页；
- 不出现后台独立登录页/独立登录态。

### Phase 3：Arco Pro 基础设施替换（逐页）

**任务**

- 按垂直切片迁移，不做全站一次性改写：
  1. 低风险页：Dashboard、分类、轮播图；
  2. 核心内容：Episodes（含单集/花絮/封面）、Review、EpisodeTrash；
  3. 用户与系统：Users、CreatorProfiles、SiteContent、Backup 等；
  4. 其余：反馈、举报、主题、公告、会话、统计等。
- 复用 Arco Pro 已验证的布局、权限、表格、表单、Modal、上传、请求层；删除对应自研基础设施与 `.btn`/`form-group` 等遗留样式。
- 每完成一页：对照基线截图检查；只在确认后的范围内改实现，不顺手改界面。
- 完成数据层统一：页面不再直接手写请求/重复 refetch；保留一个统一查询/失效机制。
- 清理公共 `classic` 对 `/admin` 的特殊处理；后台不再加载公共 CSS/locales。

**验收**

- 23 个路由的视觉基线对比通过（除明确批准的差异外）；
- 页面无自研权限判断、无 `window.confirm`、无页面级裸 fetch；
- 后台构建和运行不依赖公共 Theme/Auth/PWA；
- 菜单、路由、权限与后端校验一致。

### Phase 4：面向目标用户的鲁棒性修复（可与 Phase 3 并行评审）

**任务**

- 统一危险操作确认/二次验证，尤其是备份导入、批量删除、角色变更；沿用 Arco Modal，文案清晰。
- 表单：必填/格式前端校验、提交防重、失败保留输入、长表单草稿/离开提醒、会话过期不丢内容。
- 错误与状态：统一加载/空态/错误/重试；面向普通用户的错误提示优先展示可读文案，技术码/参考号放次要位置。
- 移动端可用性：大触控目标、禁止 hover-only/拖拽-only 操作、360px 宽度复核；保留现有外观风格。
- 性能：旧 Android 设备实测；避免后台 PWA；列表分页/按需加载；必要时优化首屏 chunk。
- 可观测性：路由错误边界、关键失败可反馈；不引入额外重依赖。

**验收**

- 关键错误场景有可恢复路径，用户不会因刷新/断网丢表单；
- 目标设备（Android 9/10、QQ/WebView、iPhone）完成一轮真机冒烟；
- 新增行为不破坏培训视频中的主要流程。

### Phase 5：上线、清理与复盘

- 先在测试环境验证构建产物与 ESA 行为；生产发布同 dist。
- 从公共 SPA 删除后台路由、后台组件、后台专用 CSS/PWA 引用和 `/admin` 特殊分支。
- 更新开发文档、部署文档和必要的培训补充材料。
- 监控上线后的登录、后台 401/403、页面错误；保留回滚到上一版前端构建的能力。
- 复盘缺点清单，决定后续是否处理独立业务缺口（如单集链接审核并入剧集编辑审核队列、审计覆盖扩展、手动自动任务提醒等）。

## 6. 执行方式与验收节奏

本项目由 AI 代理直接实现、测试和回归，不按人日或周排期；以可验证的完成状态推进。

- Phase 0–2 是串行前置门禁：先建立测试护栏、可构建的双 SPA 和可用的认证回跳，再进入页面迁移。
- Phase 3 按页面垂直切片推进：每个切片完成实现、构建、E2E 和视觉对比后再进入下一个，不一次性重写全部页面。
- Phase 4 作为并行改进队列；任何会改变用户可见外观/流程的修改先列出差异并等待确认。
- 需要用户参与的唯一节点是决策确认（模板版本、数据层、业务缺口范围）和必要的外观变更验收；其余实现、验证、修复由 AI 自主完成。
- 完成定义以状态为准：测试通过、构建产物符合 ESA 部署形态、视觉基线与验收项全部满足。

## 7. 主要风险与对策

| 风险 | 对策 |
| --- | --- |
| 外观变化导致培训视频失效 | 现有界面为验收基线；截图/人工对比；只换实现不换皮；可见变更需单独批准 |
| 旧设备/旧版 WebView 布局或性能问题 | 以 Android 9/10 真机、Chrome 109/WebView、Safari 15.4 为最低验收；设置性能预算 |
| ESA 单 SPA 回退导致后台深链失败 | 构建期生成后台路由静态壳；保留旧 `/admin/*` 链接；上线前逐路由刷新测试 |
| 公共 PWA 控制后台或缓存后台资源 | `navigateFallbackDenylist` + `globIgnores`；先构建 public 再构建 admin；后台不注册 SW |
| 认证回跳/强制 2FA/QQ 等流程回归 | Playwright 覆盖各登录分支；只允许同源 `/admin` next；401/403 分离 |
| Arco Pro 模板版本与 React/Vite 不兼容 | Phase 0 锁定模板与依赖；后台独立依赖；不强行混搭新旧版本 |
| 自研数据层与 Arco Pro 数据层混用 | Phase 0 定数据层；Phase 3 结束前清零混用；页面禁止裸 fetch |
| 小样本设备数据不代表未来用户 | 基线留出降级/升级提示；持续用真实设备测试，不依赖一次性统计 |
| 作业范围膨胀（业务审核模型等） | 明确非目标；单集链接审核队列等后端业务变更单独排期 |

## 8. 需确认的决策点

1. Arco Pro Vite 模板的具体版本/commit，以及后台采用 TypeScript 的确认。
2. 数据层最终选择：Arco Pro 模板请求层 / TanStack Query / 迁移期保留 Refine，但不能并存混用。
3. 单集链接送审“进入剧集编辑审核队列”的业务缺口是否另立项（会涉及后端审核模型、现有 single-links 队列）。
4. 现有后台中的登录后强制 2FA/改邮箱流程，是否允许把用户自动送回后台，还是让用户手动返回后台（影响前台登录页交互）。
