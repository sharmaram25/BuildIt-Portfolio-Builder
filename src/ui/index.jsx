import { useEffect, useRef, useState, useId } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { LuX } from 'react-icons/lu';
import { cx } from '../lib/utils';
import { fontUrl } from '../lib/theme';

export function LogoMark({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#16140f" />
      <rect x="8" y="8" width="7" height="16" rx="1.5" fill="#fbfaf7" />
      <rect x="17" y="8" width="7" height="7" rx="1.5" fill="#fbfaf7" />
      <rect x="17" y="17" width="7" height="7" rx="1.5" fill="#e8622c" />
    </svg>
  );
}

export function Logo({ to = '/', className }) {
  return (
    <Link to={to} className={cx('inline-flex items-center gap-2.5 text-ink', className)} aria-label="BuildIt home">
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-[-0.02em]">BuildIt</span>
    </Link>
  );
}

export function Spinner({ className = 'h-4 w-4' }) {
  return <span className={cx('inline-block animate-spin rounded-full border-2 border-current border-r-transparent', className)} aria-hidden="true" />;
}

export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    setTimeout(() => ref.current?.querySelector('[data-autofocus], input, button, textarea, select')?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  const width = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size];
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} className={cx('relative flex max-h-[90vh] w-full animate-scale-in flex-col overflow-hidden rounded-2xl bg-white shadow-pop', width)}>
        <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-5">
          <div>
            <h2 id={titleId} className="text-[17px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
            {description && <p className="mt-1 text-[13.5px] leading-relaxed text-ink-600">{description}</p>}
          </div>
          <button onClick={onClose} className="icon-btn -mr-2 -mt-1" aria-label="Close">
            <LuX className="h-4 w-4" />
          </button>
        </div>
        <div className="thin-scroll overflow-y-auto px-6 pb-6 pt-3">{children}</div>
        {footer && <div className="flex items-center justify-end gap-2 border-t border-ink/10 bg-paper-50 px-6 py-3.5">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmModal({ open, onClose, onConfirm, title, description, confirmLabel = 'Delete', danger = true }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <button className="btn btn-md btn-ghost" onClick={onClose}>Cancel</button>
          <button className={cx('btn btn-md', danger ? 'btn-danger' : 'btn-primary')} data-autofocus onClick={() => { onConfirm(); onClose(); }}>
            {confirmLabel}
          </button>
        </>
      }
    />
  );
}

export function Segmented({ value, onChange, options, size = 'md', className, label }) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div role="radiogroup" aria-label={label} className={cx('relative inline-flex w-full rounded-lg bg-ink/[0.06] p-0.5', className)}>
      {/* sliding thumb */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0.5 left-0.5 top-0.5 rounded-md bg-white shadow-sm ring-1 ring-ink/[0.08] transition-transform duration-300 ease-[cubic-bezier(.3,1.3,.5,1)]"
        style={{ width: `calc((100% - 4px) / ${options.length})`, transform: `translateX(${idx * 100}%)` }}
      />
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={o.title || (typeof o.label === 'string' ? o.label : undefined)}
            onClick={() => onChange(o.value)}
            className={cx(
              'relative z-[1] flex flex-1 items-center justify-center gap-1.5 rounded-md font-medium transition-colors active:scale-[0.97]',
              size === 'sm' ? 'h-7 px-2 text-[12px]' : 'h-8 px-2.5 text-[12.5px]',
              active ? 'text-ink' : 'text-ink-600 hover:text-ink'
            )}
          >
            {o.icon && <o.icon aria-hidden="true" className="h-3.5 w-3.5" />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint, id }) {
  const autoId = useId();
  const tid = id || autoId;
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={tid} className="cursor-pointer">
        <span className="block text-[13px] font-medium text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-[12px] leading-snug text-ink-600">{hint}</span>}
      </label>
      <button
        id={tid}
        type="button"
        role="switch"
        aria-checked={!!checked}
        onClick={() => onChange(!checked)}
        className={cx('relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 active:scale-95', checked ? 'bg-ink' : 'bg-ink/20')}
      >
        <span className={cx('inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(.3,1.4,.5,1)]', checked ? 'translate-x-[18px]' : 'translate-x-0.5')} />
      </button>
    </div>
  );
}

/** Lightweight dropdown menu. items: [{label, icon, onClick, danger, divider}] */
export function Menu({ trigger, items, align = 'right', width = 'w-52' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div role="menu" className={cx('absolute top-full z-50 mt-1.5 animate-scale-in rounded-xl border border-ink/10 bg-white p-1 shadow-pop', width, align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left')}>
          {items.filter(Boolean).map((it, i) =>
            it.divider ? (
              <div key={i} className="my-1 h-px bg-ink/10" />
            ) : (
              <button
                key={i}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  it.onClick();
                }}
                className={cx('flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px]', it.danger ? 'text-red-700 hover:bg-red-50' : 'text-ink-800 hover:bg-ink/[0.05]')}
              >
                {it.icon && <it.icon aria-hidden="true" className="h-4 w-4 shrink-0 opacity-80" />}
                <span className="flex-1">{it.label}</span>
                {it.hint && <span className="text-[11px] text-ink-500">{it.hint}</span>}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

const loaded = new WeakMap();
/** Ensure a theme's Google Fonts are loaded in a document (main doc or iframe). */
export function useThemeFonts(fontsId, doc = typeof document !== 'undefined' ? document : null) {
  useEffect(() => {
    if (!doc || !fontsId) return;
    const url = fontUrl(fontsId);
    const set = loaded.get(doc) || new Set();
    loaded.set(doc, set);
    if (set.has(url) || doc.querySelector(`link[href="${url}"]`)) return;
    set.add(url);
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.crossOrigin = 'anonymous';
    link.href = url;
    link.dataset.buildit = 'font';
    doc.head.appendChild(link);
  }, [fontsId, doc]);
}

export function Kbd({ children }) {
  return <kbd className="kbd">{children}</kbd>;
}

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const mod = isMac ? '⌘' : 'Ctrl';
