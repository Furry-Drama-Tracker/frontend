import crypto from 'node:crypto'

export const BASE_URL = (process.env.ADMIN_NG_E2E_BASE_URL || 'http://localhost:3001').replace(/\/+$/, '')

export function requiredEnv(name) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing required environment variable: ${name}`)
  return value
}

function base32Decode(input) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let bits = ''
  for (const character of input.toUpperCase().replace(/=+$/, '')) {
    const index = alphabet.indexOf(character)
    if (index < 0) throw new Error('Invalid base32 TOTP secret')
    bits += index.toString(2).padStart(5, '0')
  }
  const bytes = []
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2))
  }
  return Buffer.from(bytes)
}

export function totp(secret) {
  const key = base32Decode(secret)
  const counter = Math.floor(Date.now() / 30000)
  const buffer = Buffer.alloc(8)
  buffer.writeUInt32BE(Math.floor(counter / 0x100000000), 0)
  buffer.writeUInt32BE(counter >>> 0, 4)
  const digest = crypto.createHmac('sha1', key).update(buffer).digest()
  const offset = digest[digest.length - 1] & 0x0f
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, '0')
}

export async function getCsrf(request) {
  const response = await request.get(`${BASE_URL}/api/csrf-token`)
  if (!response.ok()) throw new Error(`CSRF token request failed: ${response.status()}`)
  const payload = await response.json()
  if (!payload.csrfToken) throw new Error('CSRF token response had no csrfToken')
  return payload.csrfToken
}

function csrfHeaders(token) {
  return {
    'x-xsrf-token': token,
    'x-requested-with': 'XMLHttpRequest',
  }
}

export async function apiRequest(context, method, path, data) {
  const token = await getCsrf(context.request)
  const headers = {
    ...csrfHeaders(token),
    'content-type': 'application/json',
  }
  const devToken = process.env.ADMIN_NG_E2E_DEV_TOKEN
  if (devToken) headers['x-dev-token'] = devToken

  const response = await context.request.fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    data: data === undefined ? undefined : JSON.stringify(data),
  })
  const text = await response.text()
  let body
  try {
    body = JSON.parse(text)
  } catch {
    body = text
  }
  return { status: response.status(), body }
}

export async function loginRequest(request, { account, password, totpSecret }) {
  const devToken = requiredEnv('ADMIN_NG_E2E_DEV_TOKEN')
  const headers = { ...csrfHeaders(await getCsrf(request)), 'x-dev-token': devToken }

  let response = await request.post(`${BASE_URL}/api/auth/login`, {
    headers,
    data: { identifier: account, password, altcha: 'dev' },
  })
  let body = await response.json().catch(() => ({}))

  if (body.need2FA) {
    if (!totpSecret) throw new Error(`Account ${account} requires 2FA; set its TOTP secret env variable`)
    response = await request.post(`${BASE_URL}/api/auth/login-2fa`, {
      headers: { ...csrfHeaders(await getCsrf(request)), 'x-dev-token': devToken },
      data: {
        identifier: account,
        email: body.email,
        method: 'totp',
        twoFactorToken: totp(totpSecret),
        twoFactorChallenge: body.twoFactorChallenge,
      },
    })
    body = await response.json().catch(() => ({}))
  }

  if (!response.ok()) {
    throw new Error(`Login failed for ${account}: ${response.status()} ${JSON.stringify(body).slice(0, 200)}`)
  }
  return body
}

export async function openRoleContext(browser, role) {
  const prefix = `ADMIN_NG_E2E_${role}_`
  const storageState = process.env[`${prefix}STORAGE`]
  const context = await browser.newContext({
    viewport: { width: 1366, height: 950 },
    locale: 'zh-CN',
    ...(storageState ? { storageState } : {}),
  })
  await context.addInitScript(() => {
    try {
      localStorage.setItem('lang', 'zh')
    } catch {
      // Ignore storage access failures on about:blank.
    }
  })

  if (!storageState) {
    const account = requiredEnv(`${prefix}ACCOUNT`)
    const password = requiredEnv(`${prefix}PASSWORD`)
    const totpSecret = process.env[`${prefix}TOTP_SECRET`]
    await loginRequest(context.request, { account, password, totpSecret })
  }
  return context
}

export function attachPageDiagnostics(page, { ignore } = {}) {
  const pageErrors = []
  const failedRequests = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('dialog', async (dialog) => {
    await dialog.accept()
  })
  page.on('response', (response) => {
    if (response.status() < 400) return
    const url = response.url()
    if (!url.includes('/api/')) return
    if (ignore?.some((pattern) => pattern.test(url))) return
    failedRequests.push(`${response.status()} ${response.request().method()} ${url.replace(BASE_URL, '')}`)
  })
  return { pageErrors, failedRequests }
}

export async function waitForStatus(responsePromise, expected = 200) {
  const response = await responsePromise
  if (response.status() !== expected) {
    throw new Error(`Expected HTTP ${expected}, received ${response.status()} for ${response.url()}`)
  }
  return response
}
