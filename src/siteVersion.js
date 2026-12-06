const preference = 'homeLayout';

export function versionFor(path) {
  if (path.startsWith('/admin')) return 'classic';
  try {
    return localStorage.getItem(preference) === 'classic' ? 'classic' : 'modern';
  } catch {
    return 'modern';
  }
}

export function switchVersion(next) {
  if (next === document.documentElement.dataset.siteVersion) return;
  localStorage.setItem(preference, next);
  window.location.reload();
}
