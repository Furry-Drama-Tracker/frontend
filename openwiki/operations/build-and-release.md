---
type: operations
title: 构建、配置与部署
description: 汇总兽剧前端的发布面：npm 脚本与 Node 版本约束、Vite 8 配置要点（git short sha 版本号注入、生产 oxc.drop 剥离 console/debugger、classicGraph 双模块图、依赖预打包白名单、开发代理与 no-store、es2019 目标）、boot.js 站点版本入口、构建期 manifest（运行时改向已移除）、环境变量与跨域直连边界、同域 nginx 与 ESA 纯静态拓扑、index.html 的 CSP 与元信息，以及 OpenWiki 定时更新的 GitHub Actions 工作流。
tags: [build, vite, deployment, site-version, nginx, pwa-manifest, csp, ci-workflow]
sources:
  - id: openwiki-source-6d4b4e707b8d60b6ccfa3425
    resource: repo://.github/workflows/openwiki-update.yml
  - id: openwiki-source-ea70eb6c045047448e446296
    resource: repo://.gitignore
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-996079b7f432e1920b006d01
    resource: repo://docs/esa-deployment.md
  - id: openwiki-source-b60ceaf48fd6cd2af5937725
    resource: repo://esa.jsonc
  - id: openwiki-source-276795f6d5ad19adb078c64e
    resource: repo://eslint.config.js
  - id: openwiki-source-3613fcf4b04de948a73045ad
    resource: repo://generate-icons.mjs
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
  - id: openwiki-source-11c92b2033df029713925335
    resource: repo://src/components/AdminLayout.jsx
  - id: openwiki-source-c4a2ade1820d6e35c826fcde
    resource: repo://src/components/AdminSiteContent.jsx
  - id: openwiki-source-8e2cf47532f4659008db992a
    resource: repo://src/components/EpisodeDetail.jsx
  - id: openwiki-source-52f73cb87517cf05f876b0b4
    resource: repo://src/contexts/SiteSettingsContext.jsx
  - id: openwiki-source-c2c0ea0f423d599c75fe6a63
    resource: repo://src/hooks/useTranslation.js
  - id: openwiki-source-6f6201efb098b41d8f54920f
    resource: repo://src/main.jsx
  - id: openwiki-source-7b0e677762ecd65be8cb58ff
    resource: repo://src/siteVersion.js
  - id: openwiki-source-1f1e9939b4dd090e1a4276f8
    resource: repo://src/styles/admin.css
  - id: openwiki-source-397248f5d0f5e1b6d6a02a0d
    resource: repo://src/utils/apiBase.js
  - id: openwiki-source-d4b3b9732ac6eae1003ca59f
    resource: repo://src/utils/polyfills.js
  - id: openwiki-source-581dc5746c844c4ee0b781c7
    resource: repo://vite.config.js
generated: { by: "workbuddy", at: "2026-12-09T18:11:17.720Z" }
verified:
  - by: openwiki/0.7.2
    at: 2026-12-09T18:11:17.720Z
---

# 构建、配置与部署

这个仓库的发布面很窄：`package.json`（脚本与依赖）、`vite.config.js`（构建与开发服务器全部开关）、`index.html`（CSP、社交元信息、两个内联启动脚本）、`generate-icons.mjs`（图标栅格化）、`README.md`（部署拓扑文档），再加上 `.github/workflows/openwiki-update.yml` 这一条 CI 工作流。构建产物 `dist/` 不入库，所以"发一个版本"= 在某个环境里跑 `npm run build`，再让 nginx 或任何静态服务器把 `dist/` 与后端一起暴露出去。

本页按"命令 → 构建期注入 → 配置开关 → 部署拓扑 → 安全与元信息 → CI"组织，重点标注那些**改错了不会报错、只会在运行时静默降级**的地方：`__APP_VERSION__` 变成 `dev`、CSP 拦掉嵌入播放器、跨域部署被 `connect-src 'self'` 挡住、依赖预打包白名单漏了新依赖。

## 命令与工具链

| 命令 | 实际执行 | 作用与注意 |
|---|---|---|
| `npm run dev` | `vite` | 开发服务器固定 3000 端口，带 `no-store` 与 `/api`、`/uploads` 代理，见下文 |
| `npm run build` | `vite build` | 只做构建：**不跑 lint、不跑 `generate-icons`**，产物 `dist/` 被 `.gitignore` 忽略，必须由部署流程自己构建 |
| `npm run preview` | `vite preview` | 本地托管 `dist/` 验证产物；它不模拟 nginx 的 `/api`、`/uploads` 反代，所以预览里 API 调用会打到 preview 服务器自己 |
| `npm run lint` | `eslint . --ext js,jsx --max-warnings 0` | 唯一自动化门禁。`--max-warnings 0` 让任何警告变成失败；但规则面刻意放宽：react-hooks 插件的实验性规则（`set-state-in-effect`、`immutability`、`refs`、`exhaustive-deps` 等）、`no-unused-vars`、`no-empty`、`no-useless-escape`、`react-refresh/only-export-components`、`react/display-name` 均关闭，`reportUnusedDisableDirectives` 置 off（脚本参数一并移除）；`public` 与 `dist`、`dev-dist`、`node_modules` 一起在 `eslint.config.js` 里被忽略 |
| `npm run generate-icons` | `node generate-icons.mjs` | 手动步骤，从 `public/icon.svg` 重生成 PNG 图标，见"图标与静态资源" |

**Node 版本已有仓库内约束。** `package.json` 声明 `"engines": { "node": ">=20.19" }`（Vite 8 要求；ESA 构建时优先读取该声明来选择 Node 版本），`README.md` 的环境要求也已同步为 Node.js >= 20.19，`.github/workflows/openwiki-update.yml` 固定用 Node 22。低于 20.19 的版本会在支持 `engines` 的安装环境被拦下；CI 与 ESA 构建各自的 Node 版本要求以这三处声明为准。

**仓库没有测试运行器。** `AGENTS.md` 明确写着 "No test runner is configured"，`package.json` 里也没有 `test` 脚本；`devDependencies` 里的 `playwright` 在源码与脚本中没有任何引用，不要以为存在端到端测试套件。发布前能自动化的检查只有 lint（质量门禁的整体视图见[验证与质量门禁](../testing/verification-and-quality-gates.md)）。

## 构建期注入的两个常量

### `__APP_VERSION__`：从 `.git/HEAD` 读 short sha

`vite.config.js` 在配置求值时调用 `getGitShortSha()`，把结果通过 `define.__APP_VERSION__` 注入为字符串字面量：

1. 读 `resolve(process.cwd(), '.git')` 下的 `HEAD`；
2. 若内容是 `ref: refs/heads/xxx`，再读该引用文件；
3. 取前 8 位；
4. 任何一步抛错（没有 `.git`、`.git` 在 worktree 里是一个文件而非目录、CWD 不是仓库根）都返回空串，最终注入 `'dev'`。

后果很直接：**把源码复制进 Docker 镜像再构建（不 COPY `.git`）时，产物里的版本号就是 `dev`**。页脚把 `__APP_VERSION__` 与 `/api/site-content/about` 返回的 `version` 并列展示，所以线上看到 `v1.2.3 · dev` 基本等于"构建时没有 git 元数据"。

由于 `__APP_VERSION__` 是构建期注入的裸全局符号，`eslint.config.js` 必须把它声明为 `readonly` global，否则 `no-undef` 会让 lint 失败。**新增任何 `define` 常量都要同步改 ESLint globals**。

### `oxc.drop`：生产构建剥离 `console` 与 `debugger`

```js
oxc: {
  drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
}
```

两个容易踩的点：

- 这个开关读的是 `process.env.NODE_ENV`。`vite build` 默认把 `NODE_ENV` 设为 `production`，所以默认构建会剥离日志；而 `NODE_ENV=development vite build` 会保留全部 `console`，`--mode staging` 之类的切换不改变它。
- `AGENTS.md` 仍写作"通过 `esbuild.drop` 剥离"，那是 Vite 7 及更早版本的配置位置；本仓库装的是 Vite 8，转换器是 Oxc，配置位置是顶层 `oxc` 键。照着 AGENTS.md 去加 `esbuild.drop` 不会生效。

顺带一个相关的运行时分叉：`App.jsx` 的错误边界用 `import.meta.env.PROD` 决定显示通用 i18n 文案还是原始 `error.message`，即开发期能看到真实报错、生产构建只给用户一句提示，排查线上问题要依赖别的手段（例如 `oxc.drop` 之外保留的后端日志）。

## `vite.config.js` 的开关

| 键 | 值 | 改错的后果 |
|---|---|---|
| `define.__APP_VERSION__` | git short sha，失败回退 `'dev'` | 版本号恒为 `dev` |
| `plugins: VitePWA` | `registerType: autoUpdate`、内联 manifest、workbox 缓存策略 | 见"构建期 manifest"与 [PWA 与离线兼容](../systems/pwa-offline-and-compat.md) |
| `resolve.dedupe` | `['react', 'react-dom']` | 多份 React 实例导致 hooks 报错 |
| `optimizeDeps.include` / `noDiscovery` | 显式白名单 + 关闭自动发现 | 新依赖未列入时 dev 首屏走按需优化 |
| `server.port` | `3000` | 与 README、代理文档不一致 |
| `server.headers` | `Cache-Control: no-store` | 开发期缓存住旧模块 |
| `server.proxy` | `/api`、`/uploads` → `http://localhost:5000` | 全站请求失败 |
| `build.target` | `es2019` | 产物语法超出现有浏览器兜底 |
| `oxc.drop` | 生产剥离 `console`、`debugger` | 见上文 |
| `base` | （未设置，默认 `/`） | 只能部署在域名根路径 |

### 两个入口与 classicGraph 双模块图

2026-12 起 `index.html` 的 module 入口是 `/src/boot.js`，不再是 `/src/main.jsx`。`boot.js` 在挂载前按路径与 `localStorage.homeLayout` 选站点版本（`/admin` 强制 classic，其余默认 modern），写 `document.documentElement.dataset.siteVersion`，再动态 `import('./main.jsx')` 或 `import('./main.jsx?classic')`。两条 import 回调刻意分开声明，让 Vite 为两个入口分别生成 CSS preload 列表。

`vite.config.js` 新增的 `classicGraph()` 插件（enforce: 'pre'）实现分歧：`resolveId` 对以 `?classic` 结尾的 importer 把相对 import 改写为带 `?classic` 后缀的模块 ID，并把 `src/index.css` 映射到 `classic/index.css`；`load` 对带该后缀的 `.js/.jsx` 从 `classic/` 目录读文件（存在则用，且 `addWatchFile`），否则回落到 `src/` 同内容但不同 ID。结果是：

- `classic/` 存放与 modern 版分歧的组件/样式/文案（Home、NavBar、EpisodeDetail、Profile、locales、index.css 等），未分歧模块从 `src/` 复用。
- modern 与 classic 是两张独立模块图，各自产出独立的 CSS preload 列表；后台 `/admin/*` 永远落在 classic 图。
- `main.jsx` 顶部新增的 `@arco-design/web-react/es/_util/react-19-adapter` 与 `./styles/appleGlass.css` 对两张图都生效（按各自模块 ID 加载）。

发布时不必分别构建两次：`vite build` 一次产出两个入口的 chunk。排查"某页显示的是旧版还是新版 UI"先看 `data-site-version` 与 `localStorage.homeLayout`，再看该组件是否在 `classic/` 有同名文件覆盖。

### 依赖预打包白名单

`optimizeDeps.noDiscovery: true` 关掉了 Vite 的依赖扫描，只有 `include` 里列出的包会被预打包：`react`、`react-dom`、`react-dom/client`、`react/jsx-dev-runtime`、`react/jsx-runtime`、`react-router-dom`、`axios`、`qrcode`，以及后台迁移带入的 `@arco-design/web-react`（含 `es/_util/react-19-adapter`）、`@refinedev/core`、`@tanstack/react-query` 与其传递依赖 `react-is`、`dayjs`（含 `zh-cn`/`en` locale）、`b-validate`。这份名单是**显式 allowlist**，新增运行时依赖时必须同步加进去，否则首次请求会走按需优化路径（通常表现为开发期一次整页刷新）。

白名单仍有漂移：`src/main.jsx` 直接 `import 'altcha'`（还有 `altcha/i18n/*`、`altcha/themes/cupcake.css`，以及 `altcha/workers/argon2id?worker`），图标迁移（ac3e6c8）引入的 `@fortawesome/*`、`@icons-pack/react-simple-icons`、`simple-icons` 也没有列入 `include`（原 `lucide-react` 已移除）。它们靠"按需发现"能跑，但这正是不该依赖的路径；新增运行时依赖时应同步更新这份显式名单。`?worker` 后缀那一条要单独理解：它由 Vite 的 worker 插件处理、产出独立 chunk，不走 `optimizeDeps` 的预打包，所以在 `include` 里补 `altcha` 并不会改变 worker 的行为，但它同样不能因为"dev 能跑"就当作已覆盖。

### 开发服务器：代理与缓存头

```js
server: {
  port: 3000,
  headers: { 'Cache-Control': 'no-store' },
  proxy: {
    '/api':     { target: 'http://localhost:5000', changeOrigin: true, secure: false },
    '/uploads': { target: 'http://localhost:5000', changeOrigin: true, secure: false },
  },
}
```

`/api` 与 `/uploads` 必须被分别代理：`/uploads` 是后端媒体前缀而非 `/api` 子路径，前端代码里以 `/uploads/...` 形式内联（数据库里存的就是相对地址）。**后端没起时所有 API 调用会失败或挂起**，这是本地开发最常见的"页面空白"原因。`no-store` 只作用于开发服务器，它避免了"改了文件浏览器还拿旧模块"。

### 构建产物与语法目标

`build.target: 'es2019'` 是唯一的语法目标来源。`package.json` 里的 `browserslist`（`> 0.5%`、`last 2 versions`、`Firefox ESR`、`not dead`、`not ie 11`）**没有被任何工具消费**：仓库没有 babel、没有 PostCSS/autoprefixer 配置、Vite 也不读 browserslist，所以它目前只是文档性字段，改它不会有任何构建差异。运行时 API 的缺口由 `src/utils/polyfills.js`（ES2019/ES2020：`Object.fromEntries`、`Promise.allSettled`、`Array.prototype.flat/flatMap`、`String.prototype.matchAll`，目标 Safari 13+ / Chrome 80+ / Firefox 80+）在入口副作用里补齐；降低 `build.target` 而不补 polyfill 不会有帮助。

`main.jsx` 里那条 `import Argon2idWorker from 'altcha/workers/argon2id?worker'` 会额外产出一个独立 worker chunk（`hash-wasm` 的 WASM 求解器），它不参与主 chunk 的体积预算，也不受 `build.target: 'es2019'` 的语法降级影响，worker 里跑的是 WASM。代价是发布产物多一个必须能独立加载的文件：如果部署方只同步主 chunk、漏掉 worker 文件，构建照常成功，表现是校验位一直转圈或直接报算法不支持。

### 后台样式：Arco 组件 CSS + `src/styles/admin.css`（`src/admin-kit/` 已删除）

后台视觉自 2026-11 起不再来自任何独立样式目录：旧的 `src/admin-kit/`（「源力」专有 token、scope-kit.cjs 生成器、`.yuanli-admin` 作用域）已**整体删除**，取而代之的是 MIT 许可的 Arco Design React 组件体系：

- `AdminLayout.jsx` 顶部按需导入所用 Arco 组件的样式（`@arco-design/web-react/es/Layout/style/index.css`、`Menu`、`Button`、`Dropdown`、`Card`、`Tag`、`Alert`、`Space`、`Tabs`、`Input`、`Select`、`Table`、`Pagination`、`Empty`、`Form`、`Checkbox`、`InputNumber`、`Popconfirm`、`Modal` 共十九条）；因为 `AdminLayout` 是 `React.lazy` 的 chunk，这些样式只进入后台产物，不增加前台首屏体积。新增后台组件类型时要同时补一条 `style/index.css`，漏掉的表现是组件无样式而非报错（`Dropdown` 就是随顶栏「站点/管理台」下拉一起补进来的）。
- 项目自有的后台覆盖样式在 `src/styles/admin.css`（基于 Arco token），同样由 `AdminLayout` 导入。
- 后台画布通过挂载时给 `document.body` 加 `admin-light` 类锁定浅色，Arco 组件与 portal 弹层继承同一套变量。
- `vite.config.js` 的 `optimizeDeps.include` 已同步加入 `@arco-design/web-react`、其 react-19 适配器、`@refinedev/core`、`@tanstack/react-query` 及传递依赖（`react-is`、`dayjs` 及两个 locale、`b-validate`）。

新增后台页面时不需要额外引入样式，挂在 `AdminLayout` 的 `Outlet` 下即自动继承；后台 UI 一律用 Arco 组件实现（`AGENTS.md` 明令禁止引入其他组件库）。

## 从源码到可安装应用：三条拓扑

```mermaid
flowchart TD
  S["源码：index.html 加 src/ 加 public/"] --> V["vite build：Oxc 转换、target es2019、生产剥离 console"]
  V --> O["dist/：index.html 加带 hash 的 assets 加 manifest.webmanifest 加 sw.js"]
  S -.->|"vite dev 端口 3000"| D["开发服务器：/api 与 /uploads 代理到本机 5000、no-store、无 SW"]
  O --> T{"部署拓扑"}
  T -->|"ESA 纯静态（默认）"| S3["esa.jsonc：仅 SPA 回退；前端以 API_BASE_URL 直连后端源站"]
  T -->|"同域 nginx"| S1["try_files 回退 index.html，/api 与 /uploads 反代本机 5000；需以 VITE_API_BASE_URL='' 构建"]
  T -->|"跨域自管"| S2["设 VITE_API_BASE_URL 指向任意后端；后端需开 CORS 与放行凭据/自定义头"]
```

上图给出本仓库支持的拓扑：ESA 纯静态托管（默认，前端直连后端源站）、同域 nginx 反代（需显式置空基址构建）、以及任意跨域源站。开发代理不变；前端**不再假设与后端同源**。

### 同域 nginx 部署（需显式置空基址构建）

`README.md` 仍给出 nginx 骨架；注意生产默认基址已改为直连源站，走同域反代必须以 `VITE_API_BASE_URL=''` 构建（空串 = 同源相对路径）：

```nginx
server {
    listen 80;
    server_name example.com;

    root /var/www/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:5000;
    }
}
```

要点与常见坑：

- `try_files $uri $uri/ /index.html` 是 SPA 回退的必需品，所有前端路由（`/episode/:id`、`/admin/dashboard`）都靠它落到同一个 `index.html`。
- `proxy_pass http://127.0.0.1:5000;` **没有尾部 URI**，所以 `/api/...` 原样透传，与开发代理行为一致；写成 `proxy_pass http://127.0.0.1:5000/;` 会把 `/api` 前缀剥掉导致 404。
- 示例里没有设缓存头。实际部署应给 `/assets/`（文件名带 hash）长缓存，给 `index.html`、`sw.js`、`manifest.webmanifest` 加 `Cache-Control: no-cache`，否则浏览器可能拿旧 `index.html` 去请求已被替换的 hash 资源，而 `sw.js` 被缓存会拖住 PWA 的 `autoUpdate`。
- 前端没有配置 `base`，所有资源引用都是根绝对路径（`/icon.svg`、`/assets/...`、`/api/rss`），manifest 的 `start_url`/`scope` 与 Service Worker 作用域也都是 `/`。**子路径部署（如 `example.com/app/`）需要同时改 `base`、这些绝对引用与 manifest 字段。**

### 跨域部署：现在就是默认形态

跨域不再需要改代码。链路已经完整接通：`vite.config.js` 用 `loadEnv` 读 `VITE_API_BASE_URL` 算出 `apiBase`，交给 `htmlApiBasePlugin` 把 `index.html` 里的 `__API_BASE_URL__` 占位符替换掉；`src/utils/apiBase.js` 用同一套规则算出 `API_BASE_URL`（生产未设置则取 `DEFAULT_API_BASE_URL`）；`axiosConfig.js` 在模块顶层据此设 `axios.defaults.baseURL`。因此**不设任何环境变量直接 `npm run build`，产物就是直连 `https://fdt-api.xiedada.net` 的跨域版本**，这也是线上默认形态。

改源站时唯一要守的约束是**两处 `DEFAULT_API_BASE_URL` 必须同步**：`vite.config.js` 里那份用于构建期替换 `index.html`，`src/utils/apiBase.js` 里那份用于运行期 axios 与 `assetUrl()`/`apiUrl()`。漏改一处的典型症状是"页面能开、接口全挂"（axios 打到旧域名）或"接口通、图片 404"（`assetUrl` 拼错源站）。

跨域还有三处配套条件，缺一个就会在浏览器侧失败：

1. `index.html` 的 CSP `connect-src` 已经包含 `__API_BASE_URL__`（构建期替换成真实源站），所以跨域 API 请求本身被放行；换成同域部署时该占位符为空串，`connect-src 'self'` 依然成立。
2. CSP `img-src` 带 `https:` 通配，跨域后 `/uploads` 图片由 `assetUrl()` 补全为后端源站即可加载，不需要再改 CSP。
3. `withCredentials: true` 是全局默认，跨站 cookie 与自定义 CSRF 头（`X-XSRF-TOKEN`、`X-Requested-With`）会触发预检，后端必须放行前端源与对应头，且 cookie 需 `SameSite=None; Secure`；另外后端给所有响应附的 CSP 响应头会与 meta 取交集，改前端域名时要同步后端白名单。

同域反代（nginx）仍然可用，但那是"另一个拓扑"，必须用 `VITE_API_BASE_URL=''` 构建，让所有路径回到根相对形式。

### ESA 纯静态托管（默认，阿里云边缘）

2026-11 起 ESA 部署改为**纯静态托管 + 前端直连后端源站**，边缘函数反代（`edge/api-proxy.js`）已删除，以节省 ESA 请求/流量配额。仓库内承载配置的文件收敛为两个（权威操作手册是 `docs/esa-deployment.md`）：

- **`esa.jsonc`（项目声明，优先级高于控制台）**：只声明 `installCommand: npm install`、`buildCommand: npm run build`、产物目录 `./dist` 与 SPA 回退 `notFoundStrategy: singlePageApplication`（未命中静态资源返回 `index.html`，react-router 前端路由）。不再有 `entry` 边缘函数字段。
- **构建期环境变量 `VITE_API_BASE_URL`（可选覆盖）**：ESA 控制台「函数变量」可以作为**构建期环境变量**入口，变量在构建阶段注入 `import.meta.env`；不设置时使用内置默认源站 `https://fdt-api.xiedada.net`，指向测试后端可设 `VITE_API_BASE_URL=https://fdt-api-test.xiedada.net`，或修改 `vite.config.js` 与 `src/utils/apiBase.js` 中保持同步的两处 `DEFAULT_API_BASE_URL` 常量。

直连形态下的运行时注意点：后端必须放行 ESA Pages 域名的 CORS 与跨站 cookie；浏览器直连意味着后端看到的是真实客户端 IP（不再经边缘函数转发，代理标头信任策略按直连拓扑配置）；`/api/rss` 的 RSS 订阅链接经 `__API_BASE_URL__` 指向后端源站，不再受 SPA 回退影响。

## 环境变量与密钥边界

- Vite 只把 `VITE_` 前缀的变量注入客户端产物（`import.meta.env`）。`.env` 本身在 `.gitignore` 里；文档化的变量只有 `VITE_API_BASE_URL` 一个，且现在**真实生效**：`apiBase.js` 读它决定 `API_BASE_URL`，`vite.config.js` 用 `loadEnv` 读它做 index.html 占位符替换，两处 `DEFAULT_API_BASE_URL` 常量必须保持同步（AGENTS.md 也有此约定）。三个取值分支：未设置 + 生产 → 默认源站；未设置 + 开发 → 空串（走 dev 代理）；显式设置 → 以该值为准（空串 = 同源相对路径）。
- **任何进入产物字符串的配置都是公开的**：CSP 里的域名、manifest 里的名称、API base URL 都能被用户直接读到。SMTP 之类的敏感配置由服务器端 env/ini 提供，管理后台的邮件页是只读展示 + 发送测试邮件，不走前端配置。需要保密的常量（密钥、内部地址）只能放在后端，通过 API 间接使用。
- CI 侧的密钥是 GitHub 仓库 secret/variable（`OPENAI_COMPATIBLE_API_KEY`、`OPENAI_COMPATIBLE_BASE_URL`、`OPENWIKI_LANGSMITH_API_KEY` 等），只存在于工作流运行环境，不进任何前端产物。

## `index.html`：CSP 与其他发布面

CSP 以 `<meta http-equiv>` 写在 `index.html` 里，因此**它随构建产物原样保留，并且在 `vite dev` 阶段同样生效**，CSP 相关问题在本地就能复现，不必等到部署。另需记住：后端会给所有响应再附一条 CSP 响应头（后端仓库的 `internal/middleware/securityheaders.go`），浏览器对同一条目下的多条 CSP **取交集**，响应头没放行的域名即便写进 meta 也不生效。外部字体（Google Fonts）此前正是这样被整体拦掉，最终改为纯系统字体栈。

| 指令 | 值 | 为什么是这个值 / 改动影响 |
|---|---|---|
| `script-src` | `'self' 'unsafe-inline' blob:` | 页内有两个内联 `<script>`（早期语言检测、IE/旧 Edge 遮罩），遮罩还用内联 `onclick="window.__switchCompatLang()"`；去掉 `'unsafe-inline'` 这两个脚本与语言切换按钮都会失效。注意 CSP 里**没有 `'unsafe-eval'`**，IE 分支里的 JSON polyfill 用 `new Function` 构造解析器，只有在真正缺少 `JSON` 的古董浏览器上才会撞上这条限制 |
| `style-src` | `'self' 'unsafe-inline'` | 组件大量使用 React 内联 `style`，所以必须保留 `'unsafe-inline'`；不放开任何外部样式源（曾为 Google Fonts 放行 `fonts.googleapis.com`，已随外部字体一起移除） |
| `img-src` | `'self' data: blob: https:` | 同源、`data:`、`blob:` 之外放开了 `https:` 通配，所有 HTTPS 图片源（外部图床、页脚公安备案图标等）都能加载；纯 HTTP 图片源仍会被拦 |
| `font-src` | `'self'` | 全站只用系统字体栈（见 `src/index.css` 的 `body`），没有任何外部字体文件，无需为 gstatic 放开 |
| `connect-src` | `'self'` `__API_BASE_URL__` + `api.mymemory.translated.net`、`translate.googleapis.com`、`api.cognitive.microsofttranslator.com` | `'self'` 覆盖同域部署下的 axios 与 SSE；`__API_BASE_URL__` 是构建期占位符，跨域部署时被替换成后端源站（同域时为空串，等价于没有该条目）；三个翻译域名是历史直连许可，当前翻译走后端 `/api/translate`（`useTranslation` 里 `axios.post`），`src/` 内没有任何直接请求这些域名的代码 |
| `frame-src` | `'self'` + `player.bilibili.com`、`www.bilibili.com/blackboard/webplayer/mbplayer.html`、`www.youtube.com`、`embed.nicovideo.jp` | `EpisodeDetail` 会把 B 站（含 `b23.tv`、`av`/`BV` 号）、YouTube、niconico 链接转换成这几家的嵌入地址；B 站的 `mbplayer.html` 供新版手机端站内播放，缺一个域名该播放器就白屏 |
| `object-src` | `'none'` | 禁用插件 |
| `default-src` / `base-uri` / `form-action` | `'self'` × 3 | `default-src` 兜底：未单独列出的指令（`media-src`、`worker-src`、`manifest-src` 等）回退到 `'self'`，本地资源照常、第三方媒体需要显式加指令；`base-uri 'self'` 与 `form-action 'self'` 阻断注入式改写与外站表单提交 |

CSP meta 之外还有两条同层的配套声明：`<meta name="referrer" content="no-referrer">` 让全站出站请求不携带 Referer，`permissions-policy` 显式禁用 camera / microphone / geolocation / payment。增删 CSP 时仍要同时评估三类消费者：机器翻译域名、三家嵌入播放器、以及图片/上传资源域（图片已被 `https:` 通配放开，一般不用动）；最容易造成"某些页面翻译不工作"的是 `connect-src`。

`index.html` 里其余发布相关的内容：

- **早期语言检测脚本**：在 React 挂载前读 `localStorage.lang`，否则看 `navigator.language`，把 `<html lang>` 与 `content-language`、`language` 两个 meta 一起改成 `zh-CN`/`en-US`。目的是让浏览器翻译、拼写检查、读屏在首屏就拿到正确语言。它写的是与 `I18nContext` 同一个 `lang` 键，两边必须保持同一套取值（`zh`/`en`）。
- **IE/旧 Edge 遮罩**：一段 ES5 脚本（含 JSON polyfill），检测到 Trident/旧 EdgeHTML 时整屏替换为"换浏览器"提示，并用 `XMLHttpRequest` 拉 `/api/site-content/about` 解析出 ICP 备案号写进 `localStorage._icp`（读缓存与 API 回填两处 `innerHTML` 拼接都先经局部 `escapeHtml()` 转义）。新增接口或改 `/api/site-content/about` 的响应结构时，这段**不经过 axios、不走 CSRF、没有类型检查**的代码也要一起看。
- **字体**：不加载任何外部字体。`src/index.css` 的 `body` 直接用系统字体栈（`HarmonyOS Sans` → `PingFang SC` → `Microsoft YaHei` → 各平台系统无衬线体），因此 `index.html` 里既没有字体 `<link>`，也没有 `preconnect`。要改回 webfont 必须同时改 CSP 的 `style-src`、`font-src`，并确认后端响应头也放行，否则会被交集拦掉。
- **元信息**：`title`、`description`、`keywords`、`og:title/description/type/site_name`、`twitter:card/title/description`、`theme-color`、iOS 的 `apple-mobile-web-app-*`、`msapplication-TileColor`、`<link rel="alternate" type="application/rss+xml" href="/api/rss">`，以及中英双语 `<noscript>`。没有 `og:image`/`twitter:image`，社交平台分享时不会有预览图；`theme-color` 与 `apple-mobile-web-app-title` 会在运行时被站点设置覆盖（见下一节）。

## 图标与静态资源

`generate-icons.mjs` 用 `sharp` 读 `public/icon.svg`，栅格化出三份文件：

| 输出 | 尺寸 | 用途 |
|---|---|---|
| `public/icon-192x192.png` | 192×192 | manifest icon、shortcuts 图标 |
| `public/icon-512x512.png` | 512×512 | manifest icon，同时被声明为 `purpose: "maskable"` |
| `public/apple-touch-icon.png` | 180×180 | iOS 主屏图标，并被 `includeAssets` 收进预缓存 |

它是**手动步骤**（`npm run generate-icons`），不在 `build` 链路里；生成的 PNG 提交在 `public/` 下，所以既是构建输入（Vite 原样拷贝进 `dist/`）又是 manifest 的图标来源。改 `public/icon.svg` 后忘记重跑脚本，得到的是"新 favicon + 旧应用图标"的不一致状态。用同一个 512 图兼任 maskable 意味着没有额外安全边距，部分 Android 启动器会裁掉边缘；管理后台里的 `pwaMaskableIcon` 是运行时可替换的对应项。

## 构建期 manifest 与运行时 manifest 的分工

这是 PWA 侧 2026-11 前后行为变化最大的一点：**曾经存在两套 manifest，现在只剩构建期一套**。旧实现会在站点设置加载后把 `<link rel="manifest">` 改指后端 `/api/site-content/pwa-manifest`；跨域直连部署后该端点会以 API 域名为基准解析 `start_url`/`scope`/icons，导致安装后的 PWA 指向 API 域名，因此改向逻辑已整体移除。

| | 构建期静态 manifest（现在唯一的一套） | 后端动态 manifest（不再被前端消费） |
|---|---|---|
| 生成者 | `vite-plugin-pwa`，配置内联在 `vite.config.js` 的 `VitePWA({ manifest })` | 后端 `/api/site-content/pwa-manifest`（端点仍在，前端不再改指） |
| 落地形态 | `dist/manifest.webmanifest`，并在构建后的 `index.html` 注入 `<link rel="manifest">`（同源） | —— |
| 内容来源 | 源码里写死：名称"兽剧聚合平台"、`start_url: "/"`、`display: standalone`、`background_color: #f8fafc`、`theme_color: #1777ff`、192/512/svg 图标、两个 shortcuts、`share_target` | 后台"站点内容"的 `pwaName` 等字段只影响 meta 与图标，不再影响 manifest |
| 何时生效 | 构建即有；dev 阶段不产出（`devOptions.enabled: false`，既不生成 SW 也不注入 manifest link） | —— |

运行时逻辑仍会更新 `apple-touch-icon`（用 `pwaIcon512 || pwaIcon192`）、`apple-mobile-web-app-title`、`application-name`、`theme-color`、`msapplication-TileColor`。**不随之改变的是** `index.html` 里写死的 `<link rel="icon" href="/icon.svg">`，浏览器标签页图标始终来自 `public/icon.svg`。

后台还能配置 `pwaMaskableIcon` 与 `pwaBackgroundColor`，但 `App.jsx` 的运行时逻辑不消费这两项：它们只可能通过后端 manifest 端点生效（后端是否真的写进 manifest 需在该仓库核对）。站点设置各字段的完整语义见[站点设置与公告](../systems/site-settings-and-announcements.md)。

Service Worker 本身由构建产物提供：`registerType: 'autoUpdate'` + `main.jsx` 里导入 `virtual:pwa-register` 并调用 `registerSW`，预缓存 `**/*.{js,css,html,ico,png,svg,woff2}`。**运行时缓存已被刻意清空**：`workbox.runtimeCaching` 现在是空数组，原先对 `/api/(episodes|series|categories|banners|friend-links|site-content)` 的 NetworkFirst 与对 `/uploads/` 的 CacheFirst 已移除，因为 API 响应包含当前用户的追番/历史/通知状态甚至超管的站点配置，登出后 Cache Storage 不会被自动清理，会构成共享设备上的隐私泄露；另以 `navigateFallbackDenylist` 排除 `/api/` 与 `/uploads/` 前缀。离线读取改由应用层缓存承担（详见[PWA 与离线兼容](../systems/pwa-offline-and-compat.md)），登出时 `clearClientData` 删除全部 Cache Storage 兜底；若未来恢复某条 `urlPattern`，必须连同登出清理一起评估。

## OpenWiki 定时更新工作流

`.github/workflows/openwiki-update.yml` 每天 08:00 UTC（`cron: "0 8 * * *"`）并支持手动 `workflow_dispatch` 刷新本 wiki：

1. `permissions` 申请 `contents: write` 与 `pull-requests: write`；`actions/checkout` 用 **`fetch-depth: 0`**：`openwiki code --update` 要和"上次文档化到的提交"做 diff，浅克隆会让变更摘要为空。
2. `actions/setup-node` 固定 Node 22，全局安装 `openwiki@0.7.2` 与可选的 `mermaid@11.16.0`、`jsdom@29.1.1`（后者用于 Mermaid 图的高保真校验）。
3. 运行 `openwiki code --update --print`，凭 `OPENWIKI_PROVIDER: openai-compatible`、`OPENAI_COMPATIBLE_API_KEY`（secret）、`OPENAI_COMPATIBLE_BASE_URL`（variable）、`OPENWIKI_MODEL_ID: deepseek-flash` 调模型；LangSmith 相关变量是可选的追踪配置。该步骤 `continue-on-error: true`。
4. 删除 `openwiki/.run.json`（每次运行的临时状态，不该入库）。
5. 用 `peter-evans/create-pull-request` 把 `openwiki`、`AGENTS.md`、**工作流文件自身**、以及存在时的 `CLAUDE.md` 提交到固定分支 `openwiki/update`，标题固定为 `docs: update OpenWiki`。
6. 最后一步 `Propagate OpenWiki failure` 在 `openwiki` 步骤结局为 `failure` 时 `exit 1`。

这套设计的语义如下：

- **失败也开 PR**，且 PR 描述里会写明结果；合并它等于把"失败前已完成的页面"变成下一次的基线，这是刻意的增量策略。
- 工作流没有 `concurrency` 分组，手动触发与定时触发撞车时都指向同一个 `openwiki/update` 分支与同一个 PR，后完成者覆盖先完成者。
- 因为工作流文件自己也在 `add-paths` 里，改动它会成为 OpenWiki PR 的一部分；`AGENTS.md` 中 `OPENWIKI:START/END` 之间的区块同样由 OpenWiki 维护，**修正 wiki 内容的正确入口是改源码/文档、让 OpenWiki 重新生成**（这条约定本身写在 `AGENTS.md` 里）。
- 仓库缺少上述 secret/variable 时，定时任务会稳定失败；它不影响前端构建，只影响文档刷新。

## 发布检查清单

| 你要改的东西 | 必须同步的位置 |
|---|---|
| 新增运行时依赖 | `optimizeDeps.include`；离线兜底走应用层缓存（SW 运行时缓存已清空，恢复须连同登出清理评估）；若暴露全局符号要加 ESLint globals |
| 新增 `define` 全局常量 | `eslint.config.js` 的 `globals` |
| 引入新的第三方域名（字体、接口、嵌入播放器） | `index.html` 的 CSP 对应指令（`connect-src`/`font-src`/`frame-src`/`script-src`；图片由 `img-src https:` 通配放开，一般无需改） |
| 换成同域部署 | 构建时置 `VITE_API_BASE_URL=''`；nginx 反代 `/api/`、`/uploads/` 并做 SPA 回退；CSP `connect-src` 的占位符会自动退化为空串 |
| 换后端地址 | 构建时设 `VITE_API_BASE_URL`（ESA 在控制台「函数变量」配置，会参与构建），或同步修改 `vite.config.js` 与 `src/utils/apiBase.js` 的 `DEFAULT_API_BASE_URL` 两处常量；后端 CORS 与 cookie（`SameSite=None; Secure`）需放行新前端源 |
| 换域名或子路径部署 | `base`、`index.html` 里的根绝对路径、manifest 的 `start_url`/`scope`、nginx `try_files` |
| 新增/修改前台页面 | 先确定它属于 modern（`src/`）还是 classic（`classic/`）：分歧文件在 `classic/` 放同名覆盖，未分歧共用 `src/`；入口仍是 `boot.js`，不要把它改回 `main.jsx`；后台 `/admin/*` 固定 classic |
| 换应用图标 | `public/icon.svg` → `npm run generate-icons`；运行时图标在后台"站点内容"里配 |
| 换 Node 版本 | `package.json` 的 `engines.node`（>=20.19，ESA 构建优先读取）、`README.md` 环境要求、CI `node-version` |
| 升 Vite 大版本 | `oxc`/`esbuild` 选项位置、`build.target`、`optimizeDeps` 行为都可能变，先跑 `npm run build` 与 `npm run lint` |

相关页面：[架构总览](../architecture/overview.md)、[HTTP 与会话](../architecture/http-and-session.md)、[PWA 与离线兼容](../systems/pwa-offline-and-compat.md)、[站点设置与公告](../systems/site-settings-and-announcements.md)、[后端契约地图](../integrations/backend-api-map.md)、[验证与质量门禁](../testing/verification-and-quality-gates.md)。
