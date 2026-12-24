// URL helpers for jumping between the admin SPA and the public site (login,
// forced 2FA/email-change flows, homepage links). In production both SPAs are
// same-origin; during development they run on different localhost ports.

const configuredPublicSite = import.meta.env.VITE_PUBLIC_SITE_URL;
const rawPublicSite =
  configuredPublicSite === undefined
    ? (import.meta.env.PROD ? '' : 'http://localhost:3000')
    : configuredPublicSite;

export const PUBLIC_SITE_URL = String(rawPublicSite || '').trim().replace(/\/+$/, '');

export function publicUrl(path = '/') {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return PUBLIC_SITE_URL ? `${PUBLIC_SITE_URL}${normalized}` : normalized;
}

/** Absolute URL of the current admin-ng page, used as the login `next` value. */
export function currentAdminReturnUrl() {
  return `${window.location.origin}${window.location.pathname}${window.location.search}${window.location.hash}`;
}

export function buildPublicLoginUrl(next = currentAdminReturnUrl()) {
  return publicUrl(`/login?next=${encodeURIComponent(next)}`);
}
