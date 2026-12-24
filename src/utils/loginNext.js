// Safe post-login return path used by the public login page and QQ callback.
// The only allowed target is the standalone admin-ng SPA. Production serves
// both SPAs same-origin; during development the admin SPA runs on localhost
// with a different port.

const ADMIN_NG_PREFIX = '/admin-ng';
const PENDING_KEY = 'post_login_next';

export function resolveLoginNext(raw) {
  if (typeof raw !== 'string' || !raw) return '';
  const value = raw.trim();
  if (!value) return '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return '';
  }

  let url;
  try {
    url = new URL(value, window.location.origin);
  } catch {
    return '';
  }

  if (url.pathname !== ADMIN_NG_PREFIX && !url.pathname.startsWith(`${ADMIN_NG_PREFIX}/`)) {
    return '';
  }

  const sameOrigin = url.origin === window.location.origin;
  const devAdminOrigin = import.meta.env.DEV
    && url.protocol.startsWith('http')
    && (url.hostname === 'localhost' || url.hostname === '127.0.0.1');
  if (!sameOrigin && !devAdminOrigin) return '';

  // Keep relative inputs relative; absolute inputs are returned as-is.
  return value.startsWith('/') ? `${url.pathname}${url.search}${url.hash}` : url.toString();
}

export function storePendingLoginNext(next) {
  try {
    if (next) sessionStorage.setItem(PENDING_KEY, next);
    else sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* sessionStorage may be unavailable */
  }
}

export function getPendingLoginNext() {
  try {
    return resolveLoginNext(sessionStorage.getItem(PENDING_KEY) || '');
  } catch {
    return '';
  }
}

export function clearPendingLoginNext() {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

export function consumePendingLoginNext() {
  const next = getPendingLoginNext();
  clearPendingLoginNext();
  return next;
}

export function redirectAfterLogin(next, navigate) {
  clearPendingLoginNext();
  if (next) {
    window.location.assign(next);
    return;
  }
  navigate('/', { replace: true });
}
