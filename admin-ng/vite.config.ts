import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ADMIN_ROUTE_PATHS } from './src/routes/catalog'

// Keep in sync with the public app's default API origin (src/utils/apiBase.js).
const DEFAULT_API_BASE_URL = 'https://fdt-api.xiedada.net'

const rootDir = dirname(fileURLToPath(import.meta.url))
const outDir = resolve(rootDir, '../dist/admin-ng')

function htmlPlaceholdersPlugin(values: Record<string, string>) {
  return {
    name: 'admin-ng-html-placeholders',
    transformIndexHtml(html: string) {
      return Object.entries(values).reduce(
        (out, [key, value]) => out.replaceAll(`__${key}__`, value),
        html,
      )
    },
  }
}

// The ESA project uses one `singlePageApplication` fallback to dist/index.html
// (the public shell). Materialize an index.html for every admin-ng route so
// deep links and hard refreshes inside /admin-ng/ resolve to the admin SPA.
function routeShellPlugin() {
  return {
    name: 'admin-ng-route-shells',
    apply: 'build' as const,
    closeBundle() {
      const indexFile = resolve(outDir, 'index.html')
      if (!existsSync(indexFile)) return
      const html = readFileSync(indexFile, 'utf8')
      for (const route of ADMIN_ROUTE_PATHS) {
        const relative = route.replace(/^\/admin-ng\/?/, '')
        if (!relative) continue
        const dir = resolve(outDir, relative)
        mkdirSync(dir, { recursive: true })
        writeFileSync(resolve(dir, 'index.html'), html)
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, rootDir, 'VITE_')
  const configured = env.VITE_API_BASE_URL
  const apiBase = (
    configured === undefined
      ? mode === 'production'
        ? DEFAULT_API_BASE_URL
        : ''
      : configured || ''
  )
    .trim()
    .replace(/\/+$/, '')

  return {
    root: rootDir,
    base: '/admin-ng/',
    plugins: [
      react(),
      htmlPlaceholdersPlugin({ API_BASE_URL: apiBase }),
      routeShellPlugin(),
    ],
    server: {
      port: 3001,
      strictPort: true,
      headers: {
        'Cache-Control': 'no-store',
      },
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false,
        },
        '/uploads': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false,
        },
      },
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
    build: {
      outDir,
      emptyOutDir: true,
      target: 'es2019',
    },
    // Public app mirrors this via vite.config.js; cast keeps the config's
    // Vite-version-specific Oxc option type-checkable.
    oxc: {
      drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
    } as any,
  }
})
