import React, { useEffect, useState, useRef, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';

/**
 * 通用 Modal 组件
 * 统一动画、ESC、遮罩点击、焦点与背景滚动。
 *
 * 用法：
 *   <Modal isOpen={show} onClose={close} maxWidth="520px">
 *     <div className="modal-header"><h3>标题</h3></div>
 *     ...内容...
 *   </Modal>
 */
const EXIT_DURATION = 170;
const tabbableSelector = 'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"], video[controls], audio[controls]';
const openDialogs = [];
let scrollLocks = 0;
let previousOverflow;

function getTopDialog() {
  return openDialogs.reduce((top, dialog) => (
    !top || Number(dialog.parentElement.style.zIndex) >= Number(top.parentElement.style.zIndex) ? dialog : top
  ), null);
}

const Modal = ({
  isOpen,
  onClose,
  children,
  className = '',
  contentClassName = '',
  contentStyle,
  overlayStyle,
  maxWidth,
  closeOnOverlay = true,
  closeOnEsc = true,
  lockScroll = true,
  zIndex = 1000,
}) => {
  const [mounted, setMounted] = useState(isOpen);
  const [closing, setClosing] = useState(false);
  const timerRef = useRef(null);
  const contentRef = useRef(null);
  const headingId = useId();

  // 同步 isOpen → mounted/closing，实现退出动画后再卸载
  useEffect(() => {
    if (isOpen) {
      // 打开：确保挂载、重置 closing、取消任何进行中的退出计时
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setMounted(true);
      setClosing(false);
    } else if (mounted) {
      // 关闭：先触发退出动画，EXIT_DURATION 后真正卸载
      setClosing(true);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        setMounted(false);
        setClosing(false);
      }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : EXIT_DURATION);
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // 嵌套弹窗打开时记录各自的入口，关闭后回到仍在页面上的入口。
  useEffect(() => {
    if (!mounted) return;
    const dialog = contentRef.current;
    const origin = document.activeElement;
    const heading = dialog.querySelector('h1, h2, h3, h4');
    if (heading) {
      if (!heading.id) heading.id = headingId;
      dialog.setAttribute('aria-labelledby', heading.id);
    }
    openDialogs.push(dialog);
    if (getTopDialog() === dialog && !dialog.contains(document.activeElement)) {
      dialog.focus({ preventScroll: true });
    }
    return () => {
      openDialogs.splice(openDialogs.indexOf(dialog), 1);
      if (origin?.isConnected && (document.activeElement === document.body || dialog.contains(document.activeElement))) {
        origin.focus({ preventScroll: true });
      }
    };
  }, [mounted, headingId]);

  useEffect(() => {
    if (!mounted) return;
    const onKey = (e) => {
      const dialog = contentRef.current;
      if (closing || getTopDialog() !== dialog || document.activeElement?.closest('.arco-modal')) return;
      if (e.key === 'Escape' && closeOnEsc) {
        e.stopPropagation();
        onClose?.();
      }
      if (e.key !== 'Tab') return;
      const elements = [...dialog.querySelectorAll(tabbableSelector)].filter(element => (
        element.tabIndex >= 0 && !element.matches(':disabled, [aria-disabled="true"]') &&
        element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible'
      ));
      const first = elements[0];
      const last = elements[elements.length - 1];
      const current = document.activeElement;
      if (!first || !dialog.contains(current) || (e.shiftKey && (current === first || current === dialog)) || (!e.shiftKey && current === last)) {
        e.preventDefault();
        (e.shiftKey ? last || dialog : first || dialog).focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mounted, closing, closeOnEsc, onClose]);

  // 锁定背景滚动
  useEffect(() => {
    if (!mounted || !lockScroll) return;
    if (scrollLocks === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    scrollLocks += 1;
    return () => {
      scrollLocks -= 1;
      if (scrollLocks === 0) document.body.style.overflow = previousOverflow;
    };
  }, [mounted, lockScroll]);

  const handleOverlayClick = useCallback(
    (e) => {
      if (!closeOnOverlay) return;
      // 仅点击遮罩本身（非冒泡自内容）时关闭
      if (e.target === e.currentTarget) onClose?.();
    },
    [closeOnOverlay, onClose]
  );

  if (!mounted) return null;

  const mergedContentStyle = {
    ...(maxWidth ? { maxWidth } : null),
    ...contentStyle,
  };

  return createPortal(
    <div
      className={`modal-overlay ${closing ? 'is-closing' : ''} ${className}`.trim()}
      style={{ zIndex, ...overlayStyle }}
      onClick={handleOverlayClick}
      role="presentation"
    >
      <div
        ref={contentRef}
        className={`modal-content ${closing ? 'is-closing' : ''} ${contentClassName}`.trim()}
        style={mergedContentStyle}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
      >
        {children}
      </div>
    </div>,
    document.body
  );
};

export default Modal;
