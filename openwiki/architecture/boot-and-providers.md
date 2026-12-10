---
type: architecture
title: 启动链与全局 Provider 树
description: 前端从 index.html 内联脚本、boot.js 的 modern/classic 站点版本分流、main.jsx 模块副作用（含 altcha 组件与 Argon2id 求解 worker 的注册时机）到 App.jsx 全局 Provider 嵌套的完整启动顺序，以及各层副作用、错误边界失败表现与不可随意改动的约束。
tags: [boot-sequence, entry-point, site-version, react-context, provider-tree, error-boundary, csp, security-headers, altcha, argon2id]
verified:
  - by: openwiki/0.7.2
    at: 2026-12-09T18:11:17.720Z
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
  - id: openwiki-source-0509c6ce7b137b179b6d51eb
    resource: repo://src/components/BrowserCompat.jsx
  - id: openwiki-source-c3990f6bf8f6470b161d22e1
    resource: repo://src/components/CaptchaWidget.jsx
  - id: openwiki-source-f9734547844d49639091dec3
    resource: repo://src/components/InstallPrompt.jsx
  - id: openwiki-source-0563314e4e01b2956353b034
    resource: repo://src/components/Login.jsx
  - id: openwiki-source-6f51c679e7360abf0fd5f74e
    resource: repo://src/components/NavBar.jsx
  - id: openwiki-source-9793b3dd98a0e62ec68a07c3
    resource: repo://src/contexts/AuthContext.jsx
  - id: openwiki-source-7898acfb0042c03f592a292f
    resource: repo://src/contexts/I18nContext.jsx
  - id: openwiki-source-a179f998ae5318f35e50729c
    resource: repo://src/contexts/ThemeContext.jsx
  - id: openwiki-source-7c8446b7383bfa65b6d9e1b7
    resource: repo://src/index.css
  - id: openwiki-source-6f6201efb098b41d8f54920f
    resource: repo://src/main.jsx
  - id: openwiki-source-7b0e677762ecd65be8cb58ff
    resource: repo://src/siteVersion.js
  - id: openwiki-source-37ca2d167bb7e856d4f1a11c
    resource: repo://src/utils/axiosConfig.js
  - id: openwiki-source-d4b3b9732ac6eae1003ca59f
    resource: repo://src/utils/polyfills.js
  - id: openwiki-source-581dc5746c844c4ee0b781c7
    resource: repo://vite.config.js
generated: { by: "workbuddy", at: "2026-12-09T18:11:17.720Z" }
---

# 启动链与全局 Provider 树

前端没有服务端渲染，也没有路由级数据加载器：一次页面加载的可见行为几乎全部由「三段启动代码」决定：`index.html` 里的两段内联脚本、`src/main.jsx` 的模块级副作用、`src/App.jsx` 的 Provider 嵌套。理解这条链是安全修改任何全局行为（语言、CSRF、主题、错误兜底、PWA）的前提；其余全局状态机制见[架构总览](./overview.md)与[状态与持久化](./state-and-persistence.md)。

## 启动顺序总览

```mermaid
flowchart TD
  A["index.html head 内联脚本：读 localStorage.lang 设定 html lang 与 language meta"] --> B["body 内联脚本：JSON polyfill + IE/EdgeHTML 检测"]
  B --> C["命中旧浏览器：插入全屏双语遮罩（含 ICP 备案号）"]
  B --> D["继续加载 script type=module /src/boot.js"]
  D --> D2["boot.js 读 localStorage.homeLayout（/admin 强制 classic）设 data-site-version，再动态 import main.jsx 或 main.jsx?classic"]
  D2 --> E["模块副作用按声明顺序执行：react-19-adapter → polyfills → index.css → appleGlass.css → axiosConfig → altcha → Argon2id worker 注册"]
  E --> F["注册 Service Worker、捕获 beforeinstallprompt、安装表单校验拦截"]
  F --> G["ReactDOM.createRoot 渲染 App（StrictMode）"]
  G --> H["Provider 树自外向内求值，AppContent 读取 user / settings / lang"]
```

上图是浏览器实际观测到的执行顺序；下面按阶段展开每段的副作用与失败语义。

## 阶段零：boot.js 的站点版本分流

`index.html` 的 `<script type="module">` 入口已不是 `src/main.jsx`，而是 `src/boot.js`（早期语言检测、ES5 遮罩与 CSP meta 等 head/body 内联脚本仍在其前）。`boot.js` 在 React 挂载之前完成一次**站点版本分流**，这是 2026-12 新增的一层启动语义：

- **判定**：`versionFor(location.pathname)` 先看路径，`/admin` 开头一律返回 `classic`（后台固定走旧版前台）；其余路径读 `localStorage.homeLayout`，值为 `'classic'` 时取 `classic`，否则（含缺省、隐私模式抛错）取 `modern`。
- **标记**：结果写入 `document.documentElement.dataset.siteVersion`，成为整份文档的版本快照。
- **加载**：`entries[version]()` 动态 `import('./main.jsx')`（modern）或 `import('./main.jsx?classic')`（classic）。两条 import 回调刻意分开声明，让 Vite 为两个入口分别生成 CSS preload 列表。`?classic` 后缀由 `vite.config.js` 的 `classicGraph()` 插件识别：它把分歧文件从 `classic/` 目录加载（`classic/index.css` 覆盖 `src/index.css`），未分歧的模块仍从 `src/` 复用但带独立模块 ID。
- **首帧联动**：`AppContent` 读取 `data-site-version`，当它与路由应有的版本不一致（例如直接访问 `/admin` 但文档被判为 modern）时，`needsReload` 置真、`AppContent` 先渲染加载文案并 `window.location.reload()` 重新走一遍分流；公共分支的 `siteVersion` 切换按钮调用 `switchVersion()` 写 `localStorage.homeLayout` 后同样整页 reload。此处 `publicVersion` 只在文档首次渲染时读一次，避免其他标签页切换版本时把本标签页正在填的表单重载掉。

因此**任何"页面为什么是这个版本"的问题先看 `boot.js` 与 `data-site-version`**，再往下看 main.jsx 的副作用；后台 `/admin/*` 永远是 classic 图，且不渲染前台的版本切换按钮。版本分流的模块图细节见[架构总览](./overview.md)与[构建、配置与部署](../operations/build-and-release.md)。

## 阶段一：index.html 的早期脚本

`index.html` 承担了三件 React 无法承担的事，因为它们必须在任何打包产物下载之前完成。

**早期语言检测。** 文档静态声明为 `lang="zh-CN"`，但 head 里一段同步内联脚本会在解析期读取 `localStorage.lang`（只接受 `zh` / `en`），否则按 `navigator.language` 是否以 `en` 开头决定，回退 `zh`；随后把 `document.documentElement.lang` 与 `meta[http-equiv="content-language"]`、`meta[name="language"]` 统一写成完整 locale（`zh-CN` / `en-US`）。目的是让浏览器翻译、拼写检查、无障碍服务在初始加载时就能正确识别页面语言；等 React 挂载后再改就迟了，那时浏览器已做完首次语言判定。这也是为什么切换语言走「写 localStorage 后整页 reload」，详见[国际化与翻译](../systems/i18n-and-translation.md)。脚本整体包在 `try/catch` 里，隐私模式下 localStorage 抛错也不会阻断启动。`<noscript>` 刻意写成中英双语，避免浏览器通过纯中文内容误判语言。

**旧浏览器兜底遮罩。** body 末尾第二段内联脚本刻意只用 ES5：先给缺 `JSON` 的环境补一个 `parse`/`stringify`，再用 UA 判定 `MSIE|Trident`（IE）与 `Edge/\d+` 且非 `Edg/`（EdgeHTML 旧 Edge）；命中就构造一个 `z-index: 2147483647` 的全屏遮罩，内置中英双语字典、语言切换按钮（写回 `localStorage.lang` 并重绘）与浏览器下载入口，并通过 XHR（IE 下回退 `ActiveXObject`）请求 `__API_BASE_URL__/api/site-content/about` 取 ICP 备案号（占位符由构建期 htmlApiBasePlugin 替换，跨域部署下 IE 遮罩也直连后端源站），写入 `localStorage._icp` 供后续复用。`localStorage._icp` 回显与 API 返回值回填这两处 `innerHTML` 拼接，都先经过脚本局部定义的 `escapeHtml()`（`&<>"'` 全量转义）再插入，防止站点配置里的 ICP 字符串破坏遮罩结构。注意它并不能真正「中止」启动：对 IE 起作用只是因为 IE 不执行 `type="module"`；旧 Edge 可能会照样加载并挂载 React，只是被遮罩盖住。真正的第二道闸门是 React 层里的 `BrowserCompat`。

**CSP 与运行期安全头。** head 里的 `Content-Security-Policy` meta 是这份前端唯一的运行期安全策略，以 `default-src 'self'` 兜底、再逐项放开：`script-src 'self' 'unsafe-inline' blob:`（内联早期脚本与 `blob:` 依赖 `'unsafe-inline'` / `blob:`）、`style-src 'self' 'unsafe-inline'`、`img-src 'self' data: blob: https:`（`https:` 通配放开所有 HTTPS 图片源）、`font-src 'self'`、`connect-src 'self'` 加上构建期注入的 API 源站占位符 `__API_BASE_URL__`（跨域部署时替换为后端源站）与三家翻译 API、`frame-src 'self'` 加上 B 站 / YouTube / niconico 播放器（其中 B 站除 `player.bilibili.com` 外还包含手机端站内播放用的 `www.bilibili.com/blackboard/webplayer/mbplayer.html`）、`object-src 'none'`，并以 `base-uri 'self'`、`form-action 'self'` 收尾。曾经的 Google Fonts `preconnect`/`<link>` 与对应的 `fonts.googleapis.com`/`fonts.gstatic.com` 放行已随「全站改用系统字体栈」一并从 `index.html` 删除，CSP 里不再有任何字体外域。同层的两条配套 meta 构成运行期安全声明的其余部分：`<meta name="referrer" content="no-referrer">` 让全站出站请求不携带 Referer，`permissions-policy` 显式禁用 camera / microphone / geolocation / payment。这意味着新增任何第三方资源都要同步改这条 meta：新的翻译/接口域名要加进 `connect-src`，新的播放器域名要加进 `frame-src`，新的脚本域名要加进 `script-src`；图片因 `img-src` 已放开 `https:` 通配，一般不需要再动（此前页脚引用外部 HTTPS 图标会被拦截的问题因此消除）。

## 阶段二：main.jsx 的模块级副作用

`src/main.jsx` 只做装配，不渲染任何业务逻辑，但它的 import 顺序本身就是语义。

```
'@arco-design/web-react/es/_util/react-19-adapter'
                → React / ReactDOM → App → './utils/polyfills' → './index.css'
                → './styles/appleGlass.css' → './utils/axiosConfig' → 'altcha'
                → 'altcha/i18n/{zh-cn,en}' → 'altcha/themes/cupcake.css'
                → 'altcha/workers/argon2id?worker' → $altcha.algorithms.set('Argon2id', …)
```

`@arco-design/web-react/es/_util/react-19-adapter` 与 `./styles/appleGlass.css` 是这一轮新增的两条入口级副作用：前者是 Arco 组件在 React 19 下的兼容适配（后台与各处 Arco 组件依赖它），后者是新版前台的全局液态玻璃样式表；两者都必须早于组件树渲染。其余副作用的相对顺序未变。

后面的副作用依次是：

1. **polyfills**：`src/utils/polyfills.js` 只补 ES2019–ES2020 缺口（`Object.fromEntries`、`Promise.allSettled`、`Array.prototype.flat/flatMap`、`String.prototype.matchAll`、`globalThis`）。构建目标是 `es2019`（`vite.config.js`），即语法会被降级、但 API 不会被打补丁，所以缺失的运行时 API 必须手工补齐；它排在 axios 之前执行是必要的，axios 与后续 SDK 都依赖 `Promise`。
2. **axiosConfig 是副作用导入，不可移除**：`import './utils/axiosConfig'` 没有任何具名导入，模块顶层即设置 `axios.defaults.baseURL = API_BASE_URL`（来自 `apiBase.js`，跨域直连后端源站；未配置时保持相对路径）、`axios.defaults.timeout = 15000`、`withCredentials = true`，立刻调用 `initCsrf()` 发起 `GET /api/csrf-token`，并注册请求/响应拦截器：非 GET 请求等待 `csrfReady` 并带 `X-XSRF-TOKEN`、419 与 401 触发双 token 刷新并排队重试、403 + `forceEmailChange` 打标、5xx 派发自定义事件 `api-error`。删掉或挪进懒加载 chunk 会同时失去 CSRF 注入、自动刷新、401 跳登录，以及 `AppContent` 里那条红色错误提示。请求细节见[状态与持久化](./state-and-persistence.md)。
3. **`import 'altcha'` 注册 Web Component**：`altcha` 只在被导入时注册 `<altcha-widget>` 自定义元素，而使用它的表单（`Login`、`Register`、`VerifyEmail`、`FriendLinks`，以及 `FeedbackModal`、`ReportModal`、剧集编辑）全部位于懒加载路由里，因此必须在这里提前注册，不能等路由 chunk。紧随其后的两行 `altcha/i18n/*` 注册内置中英文案包，`altcha/themes/cupcake.css` 引入内置 Cupcake 主题样式：样式本身按 `[data-altcha-theme]` 容器选择器生效，所以 `CaptchaWidget` 把 widget 包在 `<div data-altcha-theme="cupcake">` 里，让主题选择器落在容器上；altcha v3 启动时会清空组件自身属性，挂在 widget 元素上的主题标记不稳定。`CaptchaWidget` 现在还在自身 `useEffect` 里给 `<altcha-widget>` 绑 `statechange`，把 `detail.payload` 通过 `onPayload` 回调交给父组件（FDT-08）：监听必须留在控件内部，因为父组件挂载时常驻 Modal 未渲染、`ref.current` 还是 null，父组件自己的 effect 会永远绑不上；用 `payloadHandlerRef` 持有最新回调，保证监听只绑一次。原来的 `ref` 转发仍保留，Login / Register / VerifyEmail 等的旧用法继续可用。
   **紧接着的一行是 Argon2id 求解 worker，属于必需项而非优化**：widget 主构建只内置 SHA/PBKDF2，遇到后端下发的 `algorithm: "Argon2id"` 挑战会抛 `Unsupported algorithm`；`main.jsx` 先用 `altcha/workers/argon2id?worker` 拿到 worker 构造函数（hash-wasm WASM 实现），再 `globalThis.$altcha.algorithms.set('Argon2id', () => new Argon2idWorker())` 注册。三条硬约束：键名必须与后端挑战里的 `algorithm` 字符串**完全一致**（`algorithms.get` 是精确匹配，没有大小写或别名归一）；必须在任何 widget 初始化之前执行，所以写在模块顶层而不是组件里；它走 WASM、不依赖 `crypto.subtle`，因此在非 HTTPS 上下文与老设备上仍能求解，这正是后端把 PoW 从 SHA-256 换成 Argon2id 的前提（ADR-026，见[后端接口地图](../integrations/backend-api-map.md)）。
4. **Service Worker 注册**：仅在 `'serviceWorker' in navigator` 时动态 `import('virtual:pwa-register')` 再 `registerSW({ onOfflineReady })`。动态导入把注册逻辑隔离在独立 chunk；`vite.config.js` 用 `registerType: 'autoUpdate'`，因此没有「有新版本，请点击更新」的 UI，新 SW 在下次加载时接管，`onOfflineReady` 只打一条 console 日志；`devOptions.enabled: false` 意味着开发环境根本没有 SW。缓存策略与离线队列见[PWA、离线与兼容性](../systems/pwa-offline-and-compat.md)。
5. **`beforeinstallprompt` 提前捕获**：React 挂载前该事件就可能触发，一旦错过就无法再次唤起安装提示。这里全局 `preventDefault()` 后把事件存到 `window.__pwaDeferredPrompt`，并派发 `pwa-install-available` 自定义事件；`InstallPrompt` 挂载时先读全局变量、再订阅事件，两路兜底，安装成功后会把全局变量清空。
6. **原生表单校验提示拦截**：文档级 `invalid` 监听（capture 阶段）`preventDefault()` 掉浏览器的原生气泡，改从内置的 `VALIDATION_MSG_MAP`（`valueMissing` / `typeMismatch`(email/url/default) / `tooShort` / `patternMismatch`，中英两份）取文案，语言取自 `document.documentElement.lang` 前缀而非 React i18n；随后 `setCustomValidity(msg)` 让元素保持 `:invalid` 样式，并在元素后面插入 `<span class="validation-msg">`（样式见 `index.css` 的 `.validation-msg`）。`input` 监听用 `requestAnimationFrame` 合并高频输入，清 `customValidity` 并移除提示。两个隐含耦合：提示依赖 `nextElementSibling` 的 DOM 结构，且这套文案表是独立于 `src/locales/` 的第二套字典，新增约束类型需要两处同时补。

`main.jsx` 末尾用 `createRoot(...).render(<React.StrictMode><App /></React.StrictMode>)`。StrictMode 会在开发环境双挂载 effect，这也是 `AuthContext` 普遍使用 `AbortController`、`SiteSettingsContext` 用 ref 守卫重复拉取的原因。

## 阶段三：App.jsx 的 Provider 嵌套

```mermaid
flowchart TD
  R["Router（BrowserRouter）"] --> T["ThemeProvider"]
  T --> I["I18nProvider"]
  I --> S["SiteSettingsProvider"]
  S --> AU["AuthProvider"]
  AU --> EB["ErrorBoundary（static contextType = I18nContext）"]
  EB --> BC["BrowserCompat（useI18n）"]
  BC --> AC["AppContent（useAuth / useI18n / useSiteSettings / useLocation）"]
  AC --> NEB["NavBarErrorBoundary（static contextType = I18nContext）→ NavBar"]
```

每层的职责边界与顺序约束：

| 层 | 提供什么 | 为什么必须在这个位置 |
| --- | --- | --- |
| `Router` | 路由上下文 | 最外层：`AppContent` 用 `useLocation`，错误兜底里还会渲染 `<Link>` |
| `ThemeProvider` | 主题模式、accent 色、CSS 变量 | 不消费任何其他 context，只读写 `localStorage` 与 `document.documentElement`，可放最外 |
| `I18nProvider` | `lang` / `t` / `switchLang` | 所有文案消费方、两个 class 错误边界的 `contextType`、`BrowserCompat` 都在其内 |
| `SiteSettingsProvider` | 运行时站点配置（localStorage 缓存 30 分钟） | 顶层设置消费方（NavBar、Home、页脚、`AppContent` 的标题/manifest 副作用）需要它 |
| `AuthProvider` | `user` / `initializing` / `login` / `logout` / `updateUser` | `AppContent`、`useNotifications` 等大量消费方都用 `useAuth()`；放在 `SiteSettingsProvider` 内侧是既有约定 |
| `ErrorBoundary` | 渲染期错误兜底 | 必须包住所有可能崩溃的 UI，但又必须在 `I18nProvider` 之内才能拿到 `t` |
| `BrowserCompat` | 兼容性闸门 | 用在 `useI18n`；不兼容时直接替换掉子树 |

调整嵌套顺序会直接改变「谁先拿到 `user` / `settings` / `lang`」以及每个 Provider 的重渲染范围：例如把 `SiteSettingsProvider` 挪进 `AuthProvider` 内侧，站点配置的消费方会多受一次 auth 状态变化影响；把 `ErrorBoundary` 提到 `I18nProvider` 之外，兜底页会退化成打印 key（`this.context` 为 `undefined` 时的 fallback `t`）；把 `ThemeProvider` 挪到内层则会让更早渲染的节点先经历一次无主题变量的提交。**改序前先确认目标 Provider 的 hook 依赖和兜底渲染是否仍被满足。**

另外两个与顺序相关的首帧事实：`AppContent` 在 `initializing || needsReload` 为真时只渲染 `t('common.loading')` 文案。`initializing` 要等 `AuthProvider` 的 `fetchCsrfToken()` + `GET /api/auth/me` 完成后才置假，所以任何页面的第一帧都是这段加载文案，NavBar 与路由内容都在其后；`needsReload` 则是站点版本分流不一致时追加的重载守卫（见阶段零），它让首帧多停一个加载态直到整页 reload 完成。颜色类 CSS token 只由 `ThemeProvider` 的 effect 写入 `document.documentElement`（`index.css` 的 `:root` 只声明间距、圆角、字号、阴影、动效与 z-index），因此首次提交到 effect 执行之间存在一个 没有颜色变量的窗口，组件必须依赖 `var(--token, fallback)` 的回退值。

```mermaid
sequenceDiagram
    participant Boot as index.html 内联脚本
    participant Entry as main.jsx
    participant Cfg as axiosConfig
    participant Settings as SiteSettingsProvider
    participant Auth as AuthProvider
    participant Api as 后端 API

    Boot->>Boot: 读 localStorage.lang 设置 html lang
    Boot->>Entry: 加载 module 入口
    Entry->>Cfg: 副作用 import 执行
    Cfg->>Api: GET /api/csrf-token（initCsrf 立即调用）
    Entry->>Entry: 注册 SW 并捕获 beforeinstallprompt
    Entry->>Auth: 首帧提交后 Provider effect 依次触发
    Auth->>Api: fetchCsrfToken 然后 GET /api/auth/me
    Settings->>Api: GET /api/site-content/settings（与 auth 并行）
    Auth->>Auth: initializing 置 false
    Note over Auth: 之后 AppContent 才渲染 NavBar 与路由
```

该时序图刻画首屏网络请求的发生顺序：CSRF 早于 React，站点配置与鉴权并行。

## 两层 ErrorBoundary 的失败表现

两个边界都是 class 组件，`getDerivedStateFromError` 只置 `hasError`，兜底 UI 都在 `render` 里内联写死：

- **`ErrorBoundary`**（包住 `BrowserCompat` 与 `AppContent`）兜底是一块居中文案：标题取 `t('common.pageLoadError')`，正文在生产构建里是同一句通用文案、在开发环境才显示 `error.message`，按钮先 `setState({ hasError: false, error: null })` 再 `window.location.reload()`。它能接住子树在渲染与生命周期里抛出的同步错误；**接不住**事件处理器、Promise 异步失败，也接不住它上层的 `ThemeProvider` / `I18nProvider` / `SiteSettingsProvider` / `AuthProvider` 渲染时抛出的错误。那些错误没有边界，表现为白屏。
- **`NavBarErrorBoundary`**（只包 `NavBar`）兜底是一个极简 header：品牌 `<Link to="/">`（文案复用 `admin.brand`）加刷新按钮。它存在的意义是隔离导航栏这块依赖最多的组件（`useAuth` + `useI18n` + `useSiteSettings` + `useTheme`（液态导航 `glassNavigation`）+ `useLocation`/`useNavigate` + 翻译 + 通知 + 推送 hook），使导航栏崩溃时页面主体、路由与页脚仍可正常渲染与导航。

**遗留模式（勿改）：** 两者都用 `static contextType = I18nContext` 读取翻译；这是仓库里唯一保留的 class 组件读取 context 的方式，`AGENTS.md` 也明确要求不要转换成 hooks。相关约束：它们必须留在 `I18nProvider` 内部；`I18nContext` 必须以具名导出形式存在（不提供 default export，以兼容 Fast Refresh）；并且 `I18nContext.jsx` 会通过 `import.meta.hot.data` 在热更新间复用同一个 context 对象，正是为了避免「旧 Provider / 新 Consumer 不匹配导致 `this.context` 为 `undefined`」的崩溃：class 的 `contextType` 在类定义时就绑定了 context 引用，这类崩溃只能靠稳定 context 身份来消除。

`App.jsx` 模块作用域还会注册一个 `unhandledrejection` 监听，仅把原因打进 console；它不改变任何 UI 状态，因此异步失败最终仍由各组件自己的错误提示或 `api-error` 事件呈现。

## 阶段四：BrowserCompat 闸门

`BrowserCompat` 是 React 层的兼容性闸门，与 `index.html` 的原生遮罩构成「双重防线」。它在 effect 中执行 `checkCompatibility()`：

1. UA 判定：IE、EdgeHTML 旧 Edge、Chrome < 60、Firefox < 55、Safari < 12；
2. 特性判定：缺 `Promise`、`fetch`、`IntersectionObserver`、`ResizeObserver`、`Object.assign`、`Array.from`；
3. CSS 变量判定：用元素 `style.setProperty('--test-var', '0')` 读回，刻意不用 `CSS.supports('--a','0')`（Safari 对自定义属性有 bug 会误判）。

判定不兼容且用户未选择「继续访问」时，`BrowserCompat` **不渲染 children**，改为渲染全屏 `IncompatibleOverlay`，此时 `AppContent` 根本没挂载，任何鉴权、站点配置、壁纸请求都不会发出。遮罩里的语言切换走 `switchLang`（写 localStorage 后整页 reload），ICP 备案号同样从 `/api/site-content/about` 拉取并回填 `localStorage._icp`。点「继续访问」后子树正常渲染，60 秒后弹出反馈对话框；选「正常」会把 `browserCompat_bypass_<UA 哈希>` 写成 `ok`，下次启动在检测之前就直接视为兼容。

## 不变量与安全修改清单

1. `main.jsx` 里 `import './utils/axiosConfig'` 是**副作用导入，不可移除、不可下移进懒加载 chunk**；它必须在任何 Provider effect 发请求之前执行。
2. Provider 顺序保持 `Router → Theme → I18n → SiteSettings → Auth → ErrorBoundary → BrowserCompat → AppContent`。新增 Provider 时按 hook 依赖插入：用 `useAuth()` 的必须在 `AuthProvider` 内，用 `useI18n()` 或 `static contextType = I18nContext` 的必须在 `I18nProvider` 内。
3. `ErrorBoundary` 与 `NavBarErrorBoundary` 保持 class + `static contextType = I18nContext` 的遗留写法，并保留 `I18nContext` 的具名导出与 HMR 身份复用。
4. 早期内联脚本必须维持 ES5 且不新增外链依赖；CSP meta 是白名单，新增第三方脚本、接口或 iframe 域名时同步扩充对应指令（图片已由 `img-src https:` 通配放开）；`connect-src` 里的 `__API_BASE_URL__` 占位符在构建期被替换为 API 源站，勿在源码里手写真实域名，用户可控文本（如 ICP 备案号）插入 `innerHTML` 前必须经 `escapeHtml` 转义。
5. 语言切换维持「写 `localStorage.lang` → 整页 reload」两条路径（`I18nProvider.switchLang` 与 `index.html` 遮罩里的切换按钮），否则早期脚本读不到新值。
6. 新增全局副作用（表单校验文案、PWA 事件、日志）时优先沿用 `main.jsx` 的模块级注册，不要在组件里重复绑定 document/window 监听。
7. `globalThis.$altcha.algorithms.set('Argon2id', …)` 必须留在 widget 注册之后、任何组件渲染之前的模块顶层；键名改动要与后端挑战的 `algorithm` 同步，否则所有带校验位的表单都会在 widget 内部抛 `Unsupported algorithm`，前端只能表现为校验块空白、提交时报 `captchaRequired`。
8. `index.html` 的 module 入口保持 `/src/boot.js`，版本分流必须在 main.jsx 之前完成；`versionFor()` 对 `/admin` 的强制 classic 判定、`data-site-version` 标记与 `AppContent` 的 `needsReload` 三处要一致。新增前台全局副作用时要同时考虑 modern 与 classic 两张模块图：只在 `src/` 改会同时影响两者，需要分歧时用 `classic/` 同名文件覆盖（`classicGraph()` 插件按 `?classic` 后缀分流）。
9. `CaptchaWidget` 的 `statechange` 监听必须留在控件自身的 effect 中，并通过 `payloadHandlerRef` 调用 `onPayload`；把它挪回父组件挂载时的 effect 会因 Modal 未渲染而绑不上监听，表现为控件算出 payload 却一直提示 `captchaRequired`。

## 验证

仓库没有测试运行器（`package.json` 只有 `dev` / `build` / `lint` / `preview` / `generate-icons`，`AGENTS.md` 亦注明 "No test runner is configured"），启动链的回归靠三件事：`npm run lint`（ESLint 9 flat config，`--max-warnings 0`）、`npm run build` 与 `npm run preview`，以及手工冒烟：硬刷新观察首帧加载文案、隐私窗口确认语言与 CSP 行为、DevTools 断网验证 SW 与离线提示、用伪造 UA 的旧版浏览器配置复核两道兼容闸门。
