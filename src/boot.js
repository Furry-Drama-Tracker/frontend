import { versionFor } from './siteVersion'
import './styles/siteVersion.css'

const version = versionFor(window.location.pathname)
document.documentElement.dataset.siteVersion = version

// Keep separate import callbacks so Vite generates a separate CSS preload
// list for each entry, even after production minification.
const entries = {
  modern: () => import('./main.jsx'),
  classic: () => import('./main.jsx?classic'),
}
entries[version]()
