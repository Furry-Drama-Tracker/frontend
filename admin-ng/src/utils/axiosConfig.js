import axios from 'axios'
import { API_BASE_URL } from './apiBase'
import { buildPublicLoginUrl, currentAdminReturnUrl } from './publicSite'

// The admin SPA keeps the cookie/CSRF/refresh semantics of the public app, but
// its unauthenticated fallback is the public login page with a safe `next`
// return URL. A 403 never redirects to login.

if (API_BASE_URL) {
  axios.defaults.baseURL = API_BASE_URL
}

axios.defaults.timeout = 15000
axios.defaults.withCredentials = true

let csrfToken = null
let csrfReady = null
let csrfResolve = null
let isHandling401 = false

const initCsrf = () => {
  csrfReady = new Promise((resolve) => {
    csrfResolve = resolve
  })
  axios
    .get('/api/csrf-token')
    .then((res) => {
      csrfToken = res.data?.csrfToken || null
    })
    .catch(() => {
      // Requests will still be sent; the server decides whether CSRF is valid.
    })
    .finally(() => {
      if (csrfResolve) csrfResolve()
    })
}

const fetchCsrfToken = async () => {
  const res = await axios.get('/api/csrf-token')
  csrfToken = res.data?.csrfToken || null
  return csrfToken
}

axios.interceptors.request.use(async (config) => {
  if (!config.headers['X-Requested-With']) {
    config.headers['X-Requested-With'] = 'XMLHttpRequest'
  }
  const method = (config.method || 'get').toUpperCase()
  if (method !== 'GET') {
    await csrfReady
  }
  if (csrfToken && method !== 'GET') {
    config.headers['X-XSRF-TOKEN'] = csrfToken
  }
  return config
})

axios.interceptors.response.use((response) => {
  if (response.data && response.data.csrfToken) {
    csrfToken = response.data.csrfToken
  }
  return response
})

const RETRY_AFTER_MAX_MS = 3000

const parseRetryAfterMs = (error) => {
  const headers = error?.response?.headers
  const raw = headers?.get?.('retry-after') ?? headers?.['retry-after']
  if (!raw) return 0
  const seconds = Number(raw)
  const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(raw) - Date.now()
  if (!Number.isFinite(ms) || ms <= 0) return 0
  return Math.min(ms, RETRY_AFTER_MAX_MS)
}

const shouldSkipAutoRefresh = (config) => {
  const url = config?.url || ''
  return (
    url.includes('/api/auth/refresh') ||
    url.includes('/api/auth/login') ||
    url.includes('/api/auth/register') ||
    url.includes('/api/csrf-token')
  )
}

let refreshPromise = null

const refreshAccessToken = () => {
  if (refreshPromise) return refreshPromise
  refreshPromise = (async () => {
    try {
      const res = await axios.post(
        '/api/auth/refresh',
        {},
        { skipRedirect: true, _isRetry: true },
      )
      return { ok: true, user: res.data }
    } catch (e) {
      // Concurrent refresh rotation: another tab already rotated the cookies.
      if (e.response?.status === 409) {
        return { ok: true, user: null }
      }
      if (e.response?.status === 429) {
        const waitMs = parseRetryAfterMs(e)
        if (waitMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, waitMs))
          try {
            const res = await axios.post(
              '/api/auth/refresh',
              {},
              { skipRedirect: true, _isRetry: true },
            )
            return { ok: true, user: res.data }
          } catch (retryErr) {
            if (retryErr.response?.status === 429) {
              return { ok: false, rateLimited: true, error: retryErr }
            }
            return { ok: false, error: retryErr }
          }
        }
        return { ok: false, rateLimited: true, error: e }
      }
      // A stale CSRF token can make the refresh POST fail with 403.
      if (e.response?.status === 403) {
        try {
          await fetchCsrfToken()
          const res = await axios.post(
            '/api/auth/refresh',
            {},
            { skipRedirect: true, _isRetry: true },
          )
          return { ok: true, user: res.data }
        } catch (retryErr) {
          return { ok: false, error: retryErr }
        }
      }
      return { ok: false, error: e }
    } finally {
      refreshPromise = null
    }
  })()
  return refreshPromise
}

const redirectToLogin = () => {
  window.location.replace(buildPublicLoginUrl(currentAdminReturnUrl()))
}

const handleSessionLost = () => {
  if (isHandling401) return
  isHandling401 = true
  try {
    localStorage.removeItem('user')
  } catch {}
  window.dispatchEvent(new CustomEvent('auth:session-expired', { detail: { type: 'admin' } }))
  redirectToLogin()
  setTimeout(() => {
    isHandling401 = false
  }, 1000)
}

axios.interceptors.response.use(undefined, async (error) => {
  const status = error.response?.status
  const originalRequest = error.config

  if (status === 401 || status === 419) {
    if (
      originalRequest &&
      !originalRequest._isRetry &&
      !shouldSkipAutoRefresh(originalRequest)
    ) {
      originalRequest._isRetry = true
      const result = await refreshAccessToken()
      if (result.ok) {
        return axios(originalRequest)
      }
      if (result.rateLimited) {
        // Refresh quota exhausted does not mean the session is invalid.
        return Promise.reject(error)
      }
    }
    if (!originalRequest?.skipRedirect) {
      handleSessionLost()
    }
    return Promise.reject(error)
  }

  if (status === 403) {
    const code = error.response?.data?.error
    if (typeof code === 'string' && code.startsWith('CSR') && !originalRequest?._csrfRetry) {
      originalRequest._csrfRetry = true
      try {
        await fetchCsrfToken()
        return axios(originalRequest)
      } catch {
        // Fall through to the original error below.
      }
    }
    if (error.response?.data?.forceEmailChange) {
      window.dispatchEvent(new CustomEvent('auth:force-email-change'))
    }
  }

  if (status >= 500) {
    window.dispatchEvent(
      new CustomEvent('api-error', {
        detail: {
          status,
          message: error.response?.data?.message,
          messageKey: 'common.serverUnavailable',
          error: error.response?.data?.error,
          ref: error.response?.data?.ref,
        },
      }),
    )
  }

  return Promise.reject(error)
})

initCsrf()

export { fetchCsrfToken }
export default axios
