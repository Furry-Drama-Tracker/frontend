<div align="center">

<img src="public/icon-512x512.png" alt="兽剧通" width="128" height="128" />

<h1>兽剧通</h1>

<h3>兽剧聚合平台（Furry Drama Tracker） · 前端 Web 应用</h3>

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8">
  <img src="https://img.shields.io/badge/PWA-autoUpdate-5A0FC8?logo=pwa&logoColor=white" alt="PWA">
  <a href="LICENSE.md"><img src="https://img.shields.io/badge/license-GPL--3.0--or--later-0f9d58" alt="License GPL-3.0-or-later"></a>
  <a href="https://fdt.xiedada.net/"><img src="https://img.shields.io/badge/website-fdt.xiedada.net-ff69b4" alt="Website"></a>
</p>

<p>
  <a href="https://fdt.xiedada.net/"><b>🌐 打开网站</b></a> ·
  <a href="#普通用户请看这里">普通用户</a> ·
  <a href="#快速开始本地开发">快速开始</a> ·
  <a href="#部署">部署</a> ·
  <a href="#常见问题">常见问题</a> ·
  <a href="#开发者文档导航">开发者文档</a>
</p>

</div>

---

**一句话**：[兽剧通](https://fdt.xiedada.net/) 是用来「追兽剧」的网站，这个仓库是你在浏览器里看到的那半边程序：一个 React 单页应用（SPA），负责剧集发现、追更、评分、通知与管理后台的全部界面，数据都来自[后端仓库](https://github.com/Furry-Drama-Tracker/backend)的 API。

> 💡 **只是来看剧、追剧、评分的普通访客，不需要下载这个仓库**，直接打开网站就行，读「[普通用户请看这里](#普通用户请看这里)」就够，后面的内容都是给要开发或自己搭建的人看的。

---

## 普通用户请看这里

- 浏览器打开 **<https://fdt.xiedada.net/>**（手机、电脑都可以），注册后就能浏览剧集、追更、收藏和评分。
- 手机上点浏览器的「添加到主屏幕」，体验和 App 基本一样：**兽剧通没有单独的 App**，网站本身就是 PWA。
- 看到违规内容用站内「举报」；想提建议、报 bug 到 [Issues](https://github.com/Furry-Drama-Tracker/frontend/issues) 提（别贴密码和验证码）。忘记密码、收不到邮件这类账号问题，优先用站内的「忘记密码」和「反馈」入口。

---

## 快速开始（本地开发）

### 前置要求

- **Node.js** >= 20.19（`package.json` 的 `engines` 约束，Vite 8 要求）
- **后端已在本机 5000 端口运行**（Go + MongoDB，见[后端仓库](https://github.com/Furry-Drama-Tracker/backend)）。后端没起时所有 API 调用都会失败，这是本地「页面空白」最常见的原因

### 步骤

```bash
git clone https://github.com/Furry-Drama-Tracker/frontend.git
cd frontend
npm install
npm run dev        # http://localhost:3000
npm run dev:admin-ng  # 独立后台 SPA：http://localhost:3001/admin-ng/
```

Vite dev server 自动把 `/api` 和 `/uploads` 代理到 `http://localhost:5000`。3000 被占用时 Vite 会自动改用 3001/3002，后端的默认 CORS 白名单已覆盖这三个端口，不用改配置。

```bash
npm run lint       # 唯一自动化质量门禁（--max-warnings 0）
npm run typecheck:admin-ng  # admin-ng TypeScript 基础设施类型检查
npm run build      # 产物 → dist/（公共前台）+ dist/admin-ng/（独立后台）；不跑 lint、不重生成图标
npm run preview    # 本地托管 dist/（不做 /api、/uploads 反代，预览里 API 会 404）
```

`admin-ng/` 是 npm workspaces 子包（`@fdt/admin-ng`）；`npm install` 在根目录一次装完两个 SPA 的依赖。

仓库没有测试运行器，回归靠 lint + build + 手工冒烟（登录、切主题、断网、上传）。

---

## 它能做什么

### 用户端

- **剧集发现** — 首页列表、筛选排序、高级搜索、详情页（单集列表、版本历史、嵌入播放器）、轮播图与标签云
- **追更** — 关注剧集与创作者、收藏文件夹（可分享）、观看历史、更新日历、RSS 订阅链接（构建期注入后端 `/api/rss`）
- **账号体系** — 注册/登录带 Altcha 人机验证；用户名或邮箱双标识登录；Passkey 一键登录；两步验证（TOTP / 邮箱 OTP，管理员强制开启）；QQ 互联登录；忘记密码、邮箱验证与变更；账号安全页聚合数据导出与注销
- **通知** — SSE 实时推送（一次性 ticket 鉴权）+ 断线指数退避重连 + 60 秒未读数轮询兜底 + Web Push（VAPID）+ PWA 应用角标
- **主题与外观** — 暗/亮/跟随系统三档主题色 + 自选强调色 + 壁纸；「主题工坊」可自制主题提交审核
- **国际化** — 界面中英双语；数据库内容缺失译文时走后端机器翻译（24 小时本地缓存）
- **站点长尾** — 公告（横幅 + 弹窗）、友链、反馈/举报/分享弹窗、离线提示与安装引导
- **PWA** — 可安装、Service Worker 自动更新并预缓存静态资源；离线写操作进本地队列；登出时清空全部本地缓存（隐私保护）
- **统一错误提示** — 后端错误信封展示为 `错误码: 提示文案 (参考号)` 格式，全局 5xx toast 一键复制

### 管理后台（`/admin/*`）

- **外壳** — Arco Design 组件体系，固定浅色画布；路由守卫 + 独立 verify 双重校验；仪表盘按角色分层展示入口，待办事项红色徽章
- **数据层** — 14 个列表/CRUD 页已迁移到 Refine（headless）+ TanStack Query，其余页面手写 fetch
- **内容管理** — 剧集管理（含单集管理与回收站）、分类、轮播图、公告、友链审核、主题管理与主题审核
- **用户与安全** — 用户管理、会话管理、内容审核、举报处理、反馈管理、审计日志
- **运营** — 数据统计、访问分析、API 用量、数据备份、站点内容配置（名称/Logo/备案号/PWA 图标）、邮件设置（只读 + 发送测试邮件）

### 独立后台 `admin-ng`（`/admin-ng/*`）

- 与现有 `/admin/*` 并存的独立 SPA，**原 `/admin` 完全保留不动**；构建到 `dist/admin-ng/`，拥有独立入口、样式、i18n、会话守卫和构建流程
- 数据层已从 Refine 收敛为 TanStack Query 领域 hooks + Zod 写入边界校验，统一走 `axiosConfig.js` 的 cookie/CSRF/刷新拦截器；详细模式见 `docs/admin-ng-spa.md`
- 复用现有 cookie/CSRF/双 token 认证与 RBAC；无独立登录页，未登录跳公共 `/login?next=<admin-ng 路径>`，403 显示无权限页
- 沿用当前后台的 `admin.css` token、菜单与操作路径；路由/菜单/角色由 `admin-ng/src/routes/catalog.ts` 单一清单驱动
- 公共 PWA 不预缓存/不回退 `/admin-ng/`；后台不注册 Service Worker；每个已知后台路由生成静态 `index.html` 壳
- 详细设计、构建/测试记录见 [docs/admin-ng-spa.md](docs/admin-ng-spa.md)

---

## 技术栈

| 类别 | 技术 |
|---|---|
| 框架 | React 19（公共前台与旧后台为纯 JSX；admin-ng 基础设施用 TypeScript，页面沿用 JSX） |
| 构建 | Vite 8（Oxc 转换，es2019 目标，生产构建剥离 console/debugger）；admin-ng 为独立 Vite 配置/工作区包 |
| 路由 | react-router-dom v7，前台/旧后台同树，admin-ng 独立入口（路径前缀 `/admin-ng/`），React.lazy 分包 |
| 全局状态 | 4 个 React Context（Auth/Theme/I18n/SiteSettings）+ `window` 自定义事件，无外部状态库 |
| 旧后台（`/admin`）数据层 | Refine（headless，MIT）+ TanStack Query + Arco Design React（MIT） |
| `admin-ng` 数据层 | TanStack Query 领域 hooks + Zod 边界校验 + 统一 axios 拦截器 + Arco Design React（MIT） |
| HTTP | 公共前台全局 axios 单例；admin-ng 独立 axiosConfig（同一语义 + `next` 登录回跳），均处理 CSRF、401/419 自动刷新重试 |
| 样式 | 纯 CSS 变量主题系统；后台基于 Arco token（`src/styles/admin.css`） |
| 图标 | Font Awesome + Simple Icons（编译期导入，无运行时图标引擎） |
| 人机验证 | altcha PoW（挑战地址指向后端源站） |
| 实时通知 | SSE + 轮询兜底 + Web Push |
| PWA | vite-plugin-pwa（仅公共前台；autoUpdate，manifest 构建期内联生成；显式排除 `/admin-ng/`） |

## 项目结构

```
frontend/
├── index.html               # 入口 HTML：CSP meta、早期语言检测、IE/旧 Edge 遮罩
├── vite.config.js           # 构建开关：PWA、代理、__API_BASE_URL__ 与 __APP_VERSION__ 注入
├── esa.jsonc                # 阿里云 ESA 托管声明（纯静态 + SPA 回退）
├── eslint.config.js         # ESLint 9 flat config
├── generate-icons.mjs       # icon.svg → PNG 图标（手动步骤，不在 build 链路里）
├── docs/esa-deployment.md   # ESA 部署操作手册
├── docs/admin-ng-spa.md     # 独立后台 admin-ng 设计与验证记录
├── admin-ng/                # 独立后台 SPA workspace（@fdt/admin-ng，构建到 dist/admin-ng/）
├── public/                  # 图标、altcha.js、workers/（密码哈希 Worker）、静态图片
└── src/
    ├── main.jsx             # 入口副作用：polyfills、axiosConfig、altcha 注册、SW 注册
    ├── App.jsx              # 两棵路由树、Provider 嵌套、懒加载边界、错误边界
    ├── index.css            # 全局样式 + 设计 token（CSS 变量）
    ├── contexts/            # Auth / Theme / I18n / SiteSettings 四个全局 Context
    ├── components/          # 80+ 平铺单文件组件（Admin* 前缀 = 管理后台页/外壳）
    ├── hooks/               # 取数逻辑：useEpisodes / useNotifications / useTranslation / usePushNotifications …
    ├── locales/             # zh.js / en.js 静态文案字典（新文案两份都要加）
    ├── styles/admin.css     # 后台自有样式（基于 Arco token）
    └── utils/               # axiosConfig（全局拦截器）、apiEndpoints（端点注册表）、apiBase、
                             # errorMeta（错误信封）、refineDataProvider/AuthProvider、
                             # adminApi、offlineQueue（离线队列）、translationCache、clearClientData
```

---

## 配置

只有一个文档化的环境变量，`VITE_` 前缀才会进入客户端产物：

| 变量 | 说明 |
|---|---|
| `VITE_API_BASE_URL` | 后端 API 基址。三种取值分支见下表；不设置时生产默认直连 `https://fdt-api.xiedada.net`（常量在 `vite.config.js` 与 `src/utils/apiBase.js` **两处**，必须同步改） |

| 取值 | 效果 |
|---|---|
| 不设置 + 生产构建 | 直连内置默认源站（跨域部署的默认形态） |
| 不设置 + dev | 空串，走 Vite 代理（同源） |
| 显式设置 | 以该值为准；**空字符串 = 同源相对路径**（nginx 反代部署必须这样构建） |

ESA 部署时该变量配在 ESA 控制台项目详情页的「**函数变量**」里（构建期环境变量），改完需重新生成版本并发布。详见 [docs/esa-deployment.md](docs/esa-deployment.md)。

> ⚠️ **任何进入产物的字符串都是公开的**（API 域名、CSP、manifest 名称都能被用户读到）。密钥类配置只能放后端；管理后台的「邮件设置」是只读展示 + 测试邮件，不走前端配置。

---

## 架构速览

纯浏览器侧 SPA：没有 SSR、没有 BFF，对后端的全部认知收束为一条 HTTP 契约（`/api/*` JSON、`/uploads/*` 静态媒体、SSE 流）。按职责分六层：

| 层 | 代表实现 | 职责 |
|---|---|---|
| L0 启动脚本 | `index.html` 内联脚本、CSP meta | 首屏前定语言、拦旧浏览器、锁资源白名单 |
| L1 入口副作用 | `src/main.jsx` | polyfills、全局 axios 配置、altcha、SW 注册 |
| L2 全局状态 | `src/contexts/*` 四个 Context | 跨路由共享状态；跨层同步走 `window` 自定义事件 |
| L3 路由布局 | `src/App.jsx` | `isAdminRoute` 劈出前台/后台两棵树；懒加载边界；标题映射 |
| L4 领域组件 | `src/components/*`、`src/hooks/*` | 业务 UI 与取数（前台 hooks 手写刷新；后台 14 页走 Refine） |
| L5 传输缓存 | `axiosConfig` / `apiEndpoints` / `offlineQueue` / SW | 一个 axios 单例、一张端点注册表、两层浏览器缓存 |

关键机制：

- **认证与会话** — 凭据只在 httpOnly cookie，`localStorage.user` 仅是界面快照（权威来源 `GET /api/auth/me`，登录态每 5 分钟心跳）。419 = access 过期，拦截器自动调 `/api/auth/refresh`（refresh 轮换 + 重用检测）。非 GET 请求带 `X-XSRF-TOKEN`（cookie 双拷贝校验）。绕过 axios 的通道（SSE、Altcha 挑战、导出下载）各自处理鉴权。
- **通知四通道** — SSE（事件只带未读数）→ 面板打开时拉列表 → 60 秒轮询兜底 → Web Push 订阅；未读数写入 PWA 角标。缺 EventSource/serviceWorker 的浏览器各自静默降级。
- **主题即 CSS 变量** — 切主题只改 `documentElement` 上的自定义属性，不重挂组件树；壁纸写 `--bg-image/--bg-opacity/--bg-blur`。后台画布用 `body.admin-light` 锁定浅色。
- **PWA 与离线** — SW 预缓存静态资源，但 `runtimeCaching` 刻意为空：API 响应含个人数据，共享设备登出后 Cache Storage 不会被清理，因此**不缓存任何 `/api/`、`/uploads/` 响应**；离线读写由应用层（localStorage/离线队列）承担。登出时 `clearClientData` 清空本地数据与业务缓存，但保留 Workbox 的公开静态预缓存；入口以根路径 `/`（而不是会被 ESA 307 重定向的 `/index.html`）预缓存并作为导航回退，避免预缓存缺失时刷新导航拿到 redirected Response 而报 `ERR_FAILED`。
- **错误信封** — 后端 4xx/5xx 统一 `{message, error(XXXYYYY), ref, status}`，前端经 `formatApiError()` 展示为 `USR0007: 该邮箱已注册 (000 123 456)` 格式；ESA 边缘 451 同走此信封。

---

## 部署

`npm run build` 产出纯静态 `dist/`，支持三种拓扑：

| 拓扑 | 构建方式 | 说明 |
|---|---|---|
| **ESA 纯静态**（线上默认） | 不设变量 | `esa.jsonc` 只声明构建命令与 SPA 回退；前端直连后端源站，后端需放行 CORS 与跨站 cookie。操作手册见 [docs/esa-deployment.md](docs/esa-deployment.md) |
| **同域反代**（自建推荐） | `VITE_API_BASE_URL=''`（空串） | nginx/Caddy 托管 `dist/` 并反代 `/api`、`/uploads`，前端与后端同源，无需 CORS |
| **跨域自管** | `VITE_API_BASE_URL=https://你的后端` | 任意静态服务器托管 `dist/` 直连后端；后端需开 CORS、放行凭据与自定义头 |

### 同域 nginx 示例

```nginx
server {
    listen 443 ssl http2;
    server_name 你的域名;

    ssl_certificate     /etc/ssl/你的域名.crt;
    ssl_certificate_key /etc/ssl/你的域名.key;

    root /opt/furry-drama-tracker/frontend/dist;
    index index.html;

    # SPA 回退 — 所有前端路由落到同一个 index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API 反向代理（proxy_pass 不带尾部 URI，/api 前缀原样透传）
    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # 上传文件
    location /uploads/ {
        proxy_pass http://127.0.0.1:5000;
        expires 7d;
        add_header Cache-Control "public, max-age=604800, immutable";
    }

    # 静态资源长缓存（Vite 产物带 hash）
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # index.html / sw.js / manifest 必须协商缓存 — 否则 SW autoUpdate 会被拖住
    location ~ (index\.html|sw\.js|manifest\.webmanifest)$ {
        add_header Cache-Control "no-cache";
    }
}
```

偏好 Caddy 的话配置更简：站点块内 `try_files {path} /index.html` + `handle_path /api/* { reverse_proxy localhost:5000 }` 即可，自动 HTTPS。

要点：

- 前端只支持**域名根路径部署**（`base` 未设置，manifest `start_url`/`scope` 与 SW 作用域都是 `/`）；子路径部署要同时改 `base`、绝对引用与 manifest 字段。
- `npm run build` 同时产出 `dist/admin-ng/`（`/admin-ng/` 独立后台，含路由静态壳）；公共 PWA 已排除 `/admin-ng/`。同域 nginx 建议补一段 `location /admin-ng/ { try_files $uri $uri/ /admin-ng/index.html; }`，避免未知后台路径回落到公共 `index.html`。
- 换应用图标：改 `public/icon.svg` → `npm run generate-icons`（忘跑会得到「新 favicon + 旧应用图标」的不一致状态）。
- 页脚版本号显示 `dev` = 构建时目录里没有 `.git`（版本号取 git short sha）。

---

## 常见问题

**开发时页面空白、请求全挂？**
后端没起。Vite 代理指向 `localhost:5000`，先 `cd backend && go run ./cmd/server`。

**登录/注册返回 403？**
CSRF 校验失败。确认没有绕过 `src/utils/axiosConfig.js` 发请求；它负责先取 `XSRF-TOKEN` cookie 再附 `X-XSRF-TOKEN` 头。

**console 报 `workbox No route found for: /api/...`？**
无害。SW 刻意不接管 `/api/` 与 `/uploads/`（隐私考虑），未命中路由直接走网络。

**dev server 起在了 3001/3002？**
正常。Vite 在 3000 被占用时自动顺延，后端默认 `ALLOWED_ORIGINS` 已覆盖这三个端口。

**想改后端地址？**
设 `VITE_API_BASE_URL`（ESA 在控制台「函数变量」），或同步修改 `vite.config.js` 与 `src/utils/apiBase.js` 两处 `DEFAULT_API_BASE_URL`。同域反代部署则用空串构建。

**`npm run preview` 里 API 全 404？**
preview 只托管静态产物，不做 `/api`、`/uploads` 反代。验证产物请配合真实反代或在 dev 模式下测试。

**为什么 Service Worker 不缓存接口数据？**
刻意的隐私设计：API 响应包含当前用户的追番、历史、通知甚至超管配置，登出后 Cache Storage 不会自动清理，共享设备上会泄露。离线能力由应用层缓存与离线队列承担。

**有手机 App 吗？**
没有独立 App。网站是 PWA，「添加到主屏幕」后体验接近原生，支持 Web Push 与角标。

---

## 开发者文档导航

| 文档 | 内容 |
|---|---|
| [AGENTS.md](AGENTS.md) | 命令、架构、接口契约与硬性规则（改动前必读的协作锚点） |
| [openwiki/](openwiki/quickstart.md) | 生成的仓库 wiki：架构分层、各系统实现细节、构建与部署、验证门禁（定时工作流自动刷新，勿手改） |
| [docs/esa-deployment.md](docs/esa-deployment.md) | ESA 部署操作手册 |
| [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | 第三方组件许可（Arco Design 等） |
| [后端仓库](https://github.com/Furry-Drama-Tracker/backend) | HTTP 契约、错误码表与 Swagger（开发环境 `http://localhost:5000/api/docs`） |

## 许可协议

以 [GPL-3.0-or-later](LICENSE.md) 发布：自建、修改均可；对外分发时需保留版权声明并公开修改后的源码。

后台界面使用 MIT 许可的 [Arco Design](https://arco.design/) 组件与设计 token；UI 图标来自 Font Awesome Free（图标以 CC BY 4.0 许可，署名保留）与 Simple Icons。第三方许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

Copyright (c) 2026 Furry Drama Tracker。
