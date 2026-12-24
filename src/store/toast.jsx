import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LuCheck, LuCircleAlert, LuX } from 'react-icons/lu';
import { EXIT_MS } from '../ui/usePresence';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef({});

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current[id]);
    setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), EXIT_MS);
  }, []);

  const push = useCallback(
    (kind, message, opts = {}) => {
      const id = Math.random().toString(36).slice(2);
      const ms = opts.duration ?? (opts.action ? 8000 : 3200);
      setToasts((t) => [...t.slice(-3), { id, kind, message, action: opts.action, ms }]);
      timers.current[id] = setTimeout(() => dismiss(id), ms);
      return id;
    },
    [dismiss]
  );

  // Hovering or focusing a message holds it open, so there is always time to reach “Undo”
  const hold = (id) => clearTimeout(timers.current[id]);
  const release = (t) => {
    clearTimeout(timers.current[t.id]);
    timers.current[t.id] = setTimeout(() => dismiss(t.id), t.ms);
  };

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
      {/* In <body>, outside the app root, so messages still work while a dialog makes the page inert */}
      {createPortal(<div data-toasts="" aria-live="polite" className="pointer-events-none fixed bottom-5 left-1/2 z-[100] flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div key={t.id} role={t.kind === 'error' ? 'alert' : undefined} onMouseEnter={() => hold(t.id)} onMouseLeave={() => release(t)} onFocus={() => hold(t.id)} onBlur={() => release(t)} className={`flex w-auto max-w-full items-center gap-3 rounded-xl bg-ink py-2.5 pl-3.5 pr-2 text-[13.5px] text-paper-50 shadow-pop ${t.leaving ? 'pointer-events-none animate-fade-down' : 'pointer-events-auto animate-fade-up'}`}>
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
      </div>, document.body)}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
