import React, { forwardRef, useCallback, useEffect, useRef } from 'react';
import { useI18n } from '../contexts/I18nContext';
import { apiUrl } from '../utils/apiBase';

// onPayload：控件解出 payload 时回调父组件，等价于父组件自己监听 statechange。
//
// 监听必须留在本组件内（见 FDT-08）：父组件挂载的那一刻，本组件往往还没渲染
// ——常驻 Modal 关闭时不渲染子树、未激活的标签页也不渲染——此时父组件的
// ref.current 是 null；父组件的 effect 依赖若是空数组，等内容挂载后也不会重跑，
// 监听就永远绑不上。表现是控件自己算出了 payload、页面却一直提示"请完成验证"。
// 在自身 useEffect 里绑定则必然发生在 DOM 挂载之后，与父组件的渲染时机无关。
const CaptchaWidget = forwardRef(function CaptchaWidget(
  { challenge, auto = 'onload', floating, onPayload },
  ref,
) {
  const { locale, t } = useI18n();
  const elementRef = useRef(null);
  // 父组件通常传内联函数，每次渲染都是新引用；用 ref 持最新值，
  // 让监听只绑一次，不随父组件重渲染反复解绑重绑。
  const payloadHandlerRef = useRef(onPayload);
  const configuration = JSON.stringify({
    hideFooter: true,
    validationMessage: t('auth.captchaRequired'),
  });

  useEffect(() => {
    payloadHandlerRef.current = onPayload;
  }, [onPayload]);

  useEffect(() => {
    const el = elementRef.current;
    if (!el) return undefined;
    const handler = (ev) => {
      if (ev.detail?.payload) payloadHandlerRef.current?.(ev.detail.payload);
    };
    el.addEventListener('statechange', handler);
    return () => el.removeEventListener('statechange', handler);
  }, []);

  // 保留 ref 转发：Login / Register / VerifyEmail 仍按 ref + 自己的监听在用，
  // 这里同时把节点记到内部 ref，保证新旧两种用法都能拿到同一个元素。
  //
  // 必须用 useCallback 固定引用：React 在每次渲染都会对比 callback ref 的
  // 引用，若它每次都是新函数，重渲染时会先调用旧 ref(null) 再调用新 ref(node)。
  // 父组件（Login/VerifyEmail/classic Login）的 ref 收到 null 会清空已解出的
  // payload，导致控件显示已通过、提交时却仍提示「请先完成人机验证」。
  const setElementRef = useCallback((node) => {
    elementRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  }, [ref]);

  return (
    // altcha v3 启动时会清空组件自身属性，theme="cupcake" 挂不住样式选择器；
    // 主题 CSS 的 [data-altcha-theme] 容器选择器 + 变量继承才是稳定生效方式。
    <div data-altcha-theme="cupcake">
      <altcha-widget
        ref={setElementRef}
        challenge={challenge || apiUrl('/api/auth/captcha')}
        auto={auto}
        // floating：挑战以浮动气泡呈现，不占表单内联空间（"auto" = 聚焦/提交时弹出）。
        floating={floating || undefined}
        language={String(locale || 'zh').toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US'}
        configuration={configuration}
      ></altcha-widget>
    </div>
  );
});

export default CaptchaWidget;
