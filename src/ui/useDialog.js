import { useEffect, useRef } from 'react';

const stack = []; // open dialogs, topmost last

/** Everything behind the top dialog is inert: no focus, no clicks, hidden from screen readers. */
function syncInert() {
  const top = stack[stack.length - 1];
  for (const el of document.body.children) {
    if (el.hasAttribute('data-toasts') || el.tagName === 'SCRIPT') continue;
    el.inert = !!top && !el.contains(top);
  }
}

/**
 * Modal behaviour for a dialog that is portalled to <body>: moves focus in when it opens, keeps
 * the page behind inert, closes the topmost dialog on Escape, and puts focus back afterwards.
 * Mark the element to focus first with data-autofocus; otherwise the dialog itself takes focus.
 */
export function useDialog(open, onClose) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const el = ref.current;
    if (!open || !el) return;
    const opener = document.activeElement;
    stack.push(el);
    syncInert();
    (el.querySelector('[data-autofocus]') || el).focus({ preventScroll: true });

    const onKey = (e) => {
      if (e.key !== 'Escape' || stack[stack.length - 1] !== el) return;
      e.stopPropagation(); // or the editor would also deselect the current section
      close.current?.();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(el), 1);
      syncInert();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open]);

  return ref;
}
