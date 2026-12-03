import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { LuCheck, LuCircleAlert, LuX } from 'react-icons/lu';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef({});

  const dismiss = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
    clearTimeout(timers.current[id]);
  }, []);

  const push = useCallback(
    (kind, message, opts = {}) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((t) => [...t.slice(-3), { id, kind, message, action: opts.action }]);
      timers.current[id] = setTimeout(() => dismiss(id), opts.duration ?? (opts.action ? 6000 : 3200));
      return id;
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      success: (m, o) => push('success', m, o),
      error: (m, o) => push('error', m, { duration: 6000, ...o }),
      info: (m, o) => push('info', m, o),
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-5 left-1/2 z-[100] flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div key={t.id} role={t.kind === 'error' ? 'alert' : 'status'} className="pointer-events-auto flex w-auto max-w-full animate-fade-up items-center gap-3 rounded-xl bg-ink py-2.5 pl-3.5 pr-2 text-[13.5px] text-paper-50 shadow-pop">
            {t.kind === 'success' && <LuCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-300" />}
            {t.kind === 'error' && <LuCircleAlert aria-hidden="true" className="h-4 w-4 shrink-0 text-red-300" />}
            <span className="min-w-0">{t.message}</span>
            {t.action && (
              <button
                onClick={() => {
                  t.action.onClick();
                  dismiss(t.id);
                }}
                className="ml-1 rounded-md px-2 py-1 font-semibold text-flame-100 hover:bg-white/10"
              >
                {t.action.label}
              </button>
            )}
            <button onClick={() => dismiss(t.id)} className="rounded-md p-1 text-ink-300 hover:bg-white/10 hover:text-white" aria-label="Dismiss">
              <LuX className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
