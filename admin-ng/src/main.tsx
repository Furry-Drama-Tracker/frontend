import '@arco-design/web-react/es/_util/react-19-adapter'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import '@arco-design/web-react/es/Button/style/index.css'
import './styles/base.css'
import './utils/polyfills'
import './utils/axiosConfig'

// Keep native HTML validation feedback consistent with the public app, because
// copied admin forms rely on the same global `invalid`/`input` handling.
const VALIDATION_MSG_MAP: Record<string, any> = {
  valueMissing: { zh: '请填写此内容', en: 'Please fill in this field' },
  typeMismatch: {
    email: { zh: '请输入有效的邮箱地址', en: 'Please enter a valid email address' },
    url: { zh: '请输入有效的网址', en: 'Please enter a valid URL' },
    default: { zh: '格式不正确', en: 'Invalid format' },
  },
  tooShort: { zh: '内容太短', en: 'Input is too short' },
  patternMismatch: { zh: '格式不符合要求', en: 'Format does not match' },
}

function getValidationMsg(el: any) {
  const lang = (document.documentElement.lang || 'zh').startsWith('en') ? 'en' : 'zh'
  const validity = el.validity
  if (validity.valueMissing) return VALIDATION_MSG_MAP.valueMissing[lang]
  if (validity.typeMismatch) {
    const sub = VALIDATION_MSG_MAP.typeMismatch[el.type] || VALIDATION_MSG_MAP.typeMismatch.default
    return sub[lang]
  }
  if (validity.tooShort) return VALIDATION_MSG_MAP.tooShort[lang]
  if (validity.patternMismatch) return VALIDATION_MSG_MAP.patternMismatch[lang]
  return VALIDATION_MSG_MAP.valueMissing[lang]
}

document.addEventListener(
  'invalid',
  (event) => {
    event.preventDefault()
    const el = event.target as HTMLInputElement
    const msg = getValidationMsg(el)
    el.setCustomValidity(msg)
    let hint = el.nextElementSibling as HTMLElement | null
    if (!hint || !hint.classList.contains('validation-msg')) {
      hint = document.createElement('span')
      hint.className = 'validation-msg'
      el.insertAdjacentElement('afterend', hint)
    }
    hint.textContent = msg
  },
  true,
)

let inputRafId: number | null = null
let pendingInputEvent: Event | null = null
document.addEventListener('input', (event) => {
  pendingInputEvent = event
  if (inputRafId !== null) return
  inputRafId = requestAnimationFrame(() => {
    inputRafId = null
    const evt = pendingInputEvent
    pendingInputEvent = null
    if (!evt) return
    const el = evt.target as HTMLInputElement
    if (el.validity) {
      el.setCustomValidity('')
      const hint = el.nextElementSibling as HTMLElement | null
      if (hint && hint.classList.contains('validation-msg')) {
        hint.remove()
      }
    }
  })
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
