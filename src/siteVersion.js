const preference = 'homeLayout';

export function versionFor(path) {
  if (path.startsWith('/admin')) return 'classic';
  try {
    return localStorage.getItem(preference) === 'modern' ? 'modern' : 'classic';
  } catch {
    return 'classic';
  }
}

export function switchVersion(next) {
  if (next === document.documentElement.dataset.siteVersion) return;
  localStorage.setItem(preference, next);
  window.location.reload();
}
