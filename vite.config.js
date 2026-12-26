import { defineConfig, loadEnv, normalizePath } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cpus } from 'node:os'
import { librejsLicense } from './librejs-license.js'

// index.html 里的构建期占位符替换：
//   __API_BASE_URL__   CSP connect-src、RSS 链接、启动遮罩里的备案号请求都需要提前
//                      知道 API 源站（跨域部署时不能再用相对路径）。
//   __APP_VERSION__    SemVer（0.0.1+<提交号前 8 位>），写进 <meta name="app-version">，
//                      便于线上直接查看部署的确切版本。
// 生产构建默认使用内置的后端源站，与 src/utils/apiBase.js 的 DEFAULT_API_BASE_URL 保持一致；
// 显式设置 VITE_API_BASE_URL 时以该值为准（空字符串表示同源相对路径）。
const DEFAULT_API_BASE_URL = 'https://fdt-api.xiedada.net';

// Workbox's production bundle uses @rollup/plugin-terser, whose worker pool
// sizes itself with `os.cpus().length`. Some restricted containers (notably
// proot on Android) expose zero CPUs through os.cpus() while
// os.availableParallelism() is non-zero; the pool then never spawns a worker
// and the build hangs after "built in". Fall back to Workbox's own
// development output in that environment (it skips the terser worker pool).
const WORKBOX_MODE = cpus().length > 0 ? 'production' : 'development';
if (WORKBOX_MODE !== 'production') {
  console.warn('[vite-plugin-pwa] os.cpus() is empty in this environment; using Workbox development mode to avoid the terser worker-pool deadlock.');
}

function htmlPlaceholdersPlugin(values) {
  return {
    name: 'html-placeholders',
    transformIndexHtml(html) {
      return Object.entries(values).reduce(
        (out, [key, value]) => out.replaceAll(`__${key}__`, value),
        html,
      )
    },
  }
}

// Separate module graphs: classic/ holds upstream dd6165e versions of
// divergent files. Identical modules resolve from src with a distinct ID.
function classicGraph() {
  const source = normalizePath(resolve('src')) + '/'
  const classic = normalizePath(resolve('classic')) + '/'
  const marker = '?classic'
  return {
    name: 'classic-graph',
    enforce: 'pre',
    async resolveId(id, importer) {
      if (!id.startsWith('.') || !importer?.endsWith(marker)) return
      const resolved = await this.resolve(id, importer.split('?')[0], { skipSelf: true })
      if (!resolved?.id.startsWith(source)) return
      const path = resolved.id
      if (/\.jsx?$/.test(path)) return path + marker
      if (path === source + 'index.css') return classic + 'index.css'
    },
    load(id) {
      if (!id.startsWith(source) || !id.endsWith(marker)) return
      const file = classic + id.slice(source.length, -marker.length)
      if (existsSync(file)) {
        this.addWatchFile(file)
        return readFileSync(file, 'utf8')
      }
    },
  }
}

// 版本号约定（与后端 GET /api/version 成对）：
//   - SemVer 恒为 <package.json version>+<Git 提交号前 8 位>，如 0.0.1+6e2d795e；
//     版本号主体固定，构建元数据（+ 之后）只由提交号决定，因此同一次提交永远得到同一个版本号。
//   - 页脚展示的双仓标签用 __APP_COMMIT__（本仓前 8 位）+ 后端 /api/version 的 commit。
function getGitShortSha() {
  try {
    const gitDir = resolve(process.cwd(), '.git')
    const head = readFileSync(resolve(gitDir, 'HEAD'), 'utf8').trim()
    const hash = head.startsWith('ref: ')
      ? readFileSync(resolve(gitDir, head.slice('ref: '.length)), 'utf8').trim()
      : head
    return hash.slice(0, 8)
  } catch {
    return ''
  }
}

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const gitShortSha = getGitShortSha()
// SemVer 主体固定为 package.json 的 version（0.0.1），build metadata 为提交号；
// 拿不到提交号（非 Git 环境构建）时退化为 +unknown，保证版本号仍是合法 SemVer。
const appVersion = `${pkg.version}+${gitShortSha || 'unknown'}`

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const configured = env.VITE_API_BASE_URL
  const apiBase = (configured === undefined
    ? (mode === 'production' ? DEFAULT_API_BASE_URL : '')
    : configured || ''
  ).trim().replace(/\/+$/, '')

  return {
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
      __APP_COMMIT__: JSON.stringify(gitShortSha || 'unknown'),
    },
    plugins: [
      classicGraph(),
      react(),
      htmlPlaceholdersPlugin({ API_BASE_URL: apiBase, APP_VERSION: appVersion }),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['apple-touch-icon.png'],
        manifest: {
          name: '兽剧聚合平台',
          short_name: '兽剧',
          description: '兽剧内容聚合平台 - 发现和追踪你喜爱的兽剧内容',
          start_url: '/',
          display: 'standalone',
          orientation: 'any',
          background_color: '#f8fafc',
          theme_color: '#1777ff',
          categories: ['entertainment', 'social'],
          scope: '/',
          icons: [
            { src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
          ],
          shortcuts: [
            { name: '最新剧集', short_name: '最新', url: '/?tab=latest', icons: [{ src: '/icon-192x192.png', sizes: '192x192' }] },
            { name: '搜索', short_name: '搜索', url: '/?action=search', icons: [{ src: '/icon-192x192.png', sizes: '192x192' }] }
          ],
          share_target: {
            action: '/',
            method: 'GET',
            enctype: 'application/x-www-form-urlencoded',
            params: { title: 'title', text: 'text', url: 'url' }
          }
        },
        workbox: {
          mode: WORKBOX_MODE,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          // The admin-ng SPA is built into dist/admin-ng/ after this build.
          // Never precache it in the public PWA, even if an old build output
          // happens to be present when this config is evaluated.
          globIgnores: ['admin-ng/**'],
          // API 响应不应进入 Service Worker 缓存：其中可能包含当前用户的追番/历史/
          // 通知状态，甚至超管的站点配置。登出后 Cache Storage 不会被自动清理，
          // 共享设备上会造成隐私泄露。
          // /admin-ng/ is a separate SPA with its own static route shells; it
          // must never fall back to the public index.html.
          navigateFallbackDenylist: [/^\/api\//, /^\/uploads\//, /^\/admin-ng(\/|$)/],
          // Precache and fall back to the public root instead of index.html.
          // The ESA deployment redirects /index.html -> / (307). If the
          // precache entry is missing (for example Cache Storage was evicted),
          // Workbox's navigation fallback re-fetches the entry URL and returns
          // that network response as-is. For /index.html the response is
          // redirected, so the browser rejects the navigation ("a redirected
          // response was used for a request whose redirect mode is not
          // follow"). The root URL answers directly and avoids this failure.
          navigateFallback: '/',
          manifestTransforms: [
            (entries) => ({
              manifest: entries.map((entry) => (
                entry.url === 'index.html'
                  ? { ...entry, url: '/' }
                  : entry
              )),
            }),
          ],
          runtimeCaching: []
        },
        devOptions: { enabled: false }
      }),
      // Must stay after VitePWA: wraps PWA-generated sw.js / workbox-*.js once
      // they exist, while chunks are wrapped earlier so Workbox hashes the
      // final (licensed) file contents.
      librejsLicense()
    ],
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-dev-runtime',
        'react/jsx-runtime',
        'react-router-dom',
        'axios',
        'qrcode',
        '@arco-design/web-react',
        '@arco-design/web-react/es/_util/react-19-adapter',
        '@refinedev/core',
        '@tanstack/react-query',
        'react-is',
        'dayjs',
        'dayjs/locale/zh-cn',
        'dayjs/locale/en',
        'b-validate',
      ],
      noDiscovery: true,
    },
    server: {
      port: 3000,
      headers: {
        'Cache-Control': 'no-store',
      },
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false
        },
        '/uploads': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false
        }
      }
    },
    build: {
      target: 'es2019',
    },
    oxc: {
      drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
    }
  }
})
