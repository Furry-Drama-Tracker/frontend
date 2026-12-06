import '@arco-design/web-react/es/_util/react-19-adapter';
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './utils/polyfills'
import './index.css'
import './styles/appleGlass.css'
import './utils/axiosConfig'
import 'altcha'
import 'altcha/i18n/zh-cn'
import 'altcha/i18n/en'
// ALTCHA 内置 Cupcake 主题（配合 CaptchaWidget 的 theme="cupcake"）
import 'altcha/themes/cupcake.css'
// Argon2id 挑战求解 worker：widget 主构建只内置 SHA/PBKDF2，Argon2id 必须在
// widget 初始化前手动注册（键名须与后端挑战的 algorithm 字符串完全一致，
// algorithms.get 为精确匹配）。Argon2id 走 hash-wasm WASM，不依赖 crypto.subtle，
// 老设备 / 非 HTTPS 上下文也能求解。
import Argon2idWorker from 'altcha/workers/argon2id?worker'
globalThis.$altcha.algorithms.set('Argon2id', () => new Argon2idWorker())

if ('serviceWorker' in navigator) {
  import('virtual:pwa-register').then(({ registerSW }) => {
    registerSW({
      onOfflineReady() {
        console.log('[PWA] App is available offline');
      },
    });
  });
}

// 全局捕获 beforeinstallprompt 事件，防止 React 挂载前事件已触发导致丢失
window.__pwaDeferredPrompt = null;
window.__pwaPromptFired = false;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__pwaDeferredPrompt = e;
  window.__pwaPromptFired = true;
  // 如果 React 组件已挂载，通过自定义事件通知
  window.dispatchEvent(new CustomEvent('pwa-install-available'));
});

// 全局拦截表单原生验证提示，替换为自定义 i18n 文案和红色边框样式
const VALIDATION_MSG_MAP = {
  valueMissing: { zh: '请填写此内容', en: 'Please fill in this field' },
  typeMismatch: {
    email: { zh: '请输入有效的邮箱地址', en: 'Please enter a valid email address' },
    url: { zh: '请输入有效的网址', en: 'Please enter a valid URL' },
    default: { zh: '格式不正确', en: 'Invalid format' },
  },
  tooShort: { zh: '内容太短', en: 'Input is too short' },
  patternMismatch: { zh: '格式不符合要求', en: 'Format does not match' },
};

function getValidationMsg(el) {
  const lang = (document.documentElement.lang || 'zh').startsWith('en') ? 'en' : 'zh';
  const v = el.validity;
  if (v.valueMissing) return VALIDATION_MSG_MAP.valueMissing[lang];
  if (v.typeMismatch) {
    const sub = VALIDATION_MSG_MAP.typeMismatch[el.type] || VALIDATION_MSG_MAP.typeMismatch.default;
    return sub[lang];
  }
  if (v.tooShort) return VALIDATION_MSG_MAP.tooShort[lang];
  if (v.patternMismatch) return VALIDATION_MSG_MAP.patternMismatch[lang];
  return VALIDATION_MSG_MAP.valueMissing[lang];
}

// 在 invalid 事件冒泡阶段拦截，阻止浏览器原生弹框
document.addEventListener('invalid', (e) => {
  e.preventDefault();
  const el = e.target;
  const msg = getValidationMsg(el);
  el.setCustomValidity(msg);
  // 在输入框下方插入提示文字（如果还没有）
  let hint = el.nextElementSibling;
  if (!hint || !hint.classList.contains('validation-msg')) {
    hint = document.createElement('span');
    hint.className = 'validation-msg';
    el.insertAdjacentElement('afterend', hint);
  }
  hint.textContent = msg;
}, true);

// 输入时清除验证错误状态
let inputRafId = null;
let pendingInputEvent = null;
document.addEventListener('input', (e) => {
  pendingInputEvent = e;
  if (inputRafId !== null) return;
  inputRafId = requestAnimationFrame(() => {
    inputRafId = null;
    const evt = pendingInputEvent;
    pendingInputEvent = null;
    if (!evt) return;
    const el = evt.target;
    if (el.validity) {
      el.setCustomValidity('');
      const hint = el.nextElementSibling;
      if (hint && hint.classList.contains('validation-msg')) {
        hint.remove();
      }
    }
  });
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
