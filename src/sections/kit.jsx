import { createContext, useContext, Fragment, useState, useEffect } from 'react';
import { toneStyle } from '../lib/theme';
import { cx, href, isExternal, initials, paragraphs } from '../lib/utils';

/** mode: 'edit' (inside builder canvas) | 'preview' | 'export' */
export const SiteContext = createContext({ mode: 'preview', tokens: null, project: null });
export const useSite = () => useContext(SiteContext);

const PAD = {
  compact: 'py-12 md:py-16',
  normal: 'py-16 md:py-24',
  roomy: 'py-24 md:py-36',
};

export function Section({ section, children, className, flush = false, as: Tag = 'section' }) {
  const { tokens } = useSite();
  const st = section.style || {};
  // A background image always uses the "Contrast" tone underneath a scrim, so
  // text keeps its guaranteed contrast whatever the photo looks like.
  const bg = st.bgImage;
  const tone = bg ? 'dark' : st.tone || 'default';
  return (
    <Tag
      id={st.anchor || undefined}
      data-section={section.type}
      style={tokens ? toneStyle(tokens, tone) : undefined}
      className={cx('relative bg-site-bg text-site-text scroll-mt-20', bg && 'isolate overflow-hidden', !flush && PAD[st.spacing || 'normal'], className)}
    >
      {bg && (
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <img src={bg} alt="" className="h-full w-full object-cover" style={st.bgImagePos ? { objectPosition: st.bgImagePos } : undefined} loading="lazy" decoding="async" />
          <div className="absolute inset-0 bg-site-bg" style={{ opacity: Math.min(0.92, Math.max(0.55, (st.overlay ?? 70) / 100)) }} />
        </div>
      )}
      <div data-reveal="">{children}</div>
    </Tag>
  );
}

/**
 * Text that can be edited in place on the builder canvas (click and type).
 * Everywhere else it renders as ordinary text.
 */
export function Editable({ section, field, as: Tag = 'span', className, multiline = false, children, placeholder }) {
  const { mode, edit } = useSite();
  const value = children ?? section?.data?.[field] ?? '';
  if (mode !== 'edit' || !edit || !section) return <Tag className={className}>{value}</Tag>;
  return (
    <Tag
      className={cx(className, 'buildit-editable')}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck
      data-ph={placeholder || 'Type here'}
      role="textbox"
      aria-label={field}
      aria-multiline={multiline || undefined}
      onFocus={(e) => {
        e.currentTarget.dataset.orig = e.currentTarget.textContent;
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.currentTarget.textContent = e.currentTarget.dataset.orig || '';
          e.currentTarget.blur();
        } else if (e.key === 'Enter' && !multiline) {
          e.preventDefault();
          e.currentTarget.blur();
        }
        e.stopPropagation();
      }}
      onBlur={(e) => {
        const next = e.currentTarget.textContent.replace(/\u00a0/g, ' ').trimEnd();
        if (next !== (e.currentTarget.dataset.orig || '')) edit(section.id, { [field]: next });
      }}
      onPaste={(e) => {
        // Plain text only, whatever the browser supports
        e.preventDefault();
        const text = e.clipboardData.getData('text/plain');
        e.currentTarget.ownerDocument.execCommand('insertText', false, multiline ? text : text.replace(/\s*\n\s*/g, ' '));
      }}
    >
      {value}
    </Tag>
  );
}

export function Container({ children, className, narrow }) {
  return <div className={cx('mx-auto w-full px-6 md:px-10', narrow ? 'max-w-3xl' : 'max-w-site', className)}>{children}</div>;
}

export function Eyebrow({ children, className, section, field = 'eyebrow' }) {
  if (!children) return null;
  const cls = cx('mb-4 block text-[13px] font-semibold uppercase tracking-[0.12em] text-site-accent-text', className);
  return section ? <Editable section={section} field={field} as="p" className={cls}>{children}</Editable> : <p className={cls}>{children}</p>;
}

export function Header({ data, section, align = 'left', className, size = 'md' }) {
  const { eyebrow, title, subtitle } = data;
  if (!eyebrow && !title && !subtitle) return null;
  return (
    <header className={cx('mb-10 md:mb-14', align === 'center' && 'mx-auto max-w-2xl text-center', align === 'left' && 'max-w-2xl', className)}>
      <Eyebrow section={section}>{eyebrow}</Eyebrow>
      {title && (
        <Editable section={section} field="title" as="h2" className={cx('site-heading block leading-[1.08]', size === 'lg' ? 'text-4xl md:text-6xl' : 'text-[2rem] md:text-[2.75rem]')}>{title}</Editable>
      )}
      {subtitle && <Editable section={section} field="subtitle" as="p" multiline className="mt-4 block text-[17px] leading-relaxed text-site-muted md:text-lg">{subtitle}</Editable>}
    </header>
  );
}

export function Btn({ label, to, kind = 'primary', className }) {
  if (!label) return null;
  const url = href(to) || '#';
  const ext = isExternal(url);
  return (
    <a
      href={url}
      className={cx('site-btn', kind === 'primary' ? 'site-btn-primary' : 'site-btn-secondary', className)}
      {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {label}
      {ext && <span aria-hidden="true">↗</span>}
    </a>
  );
}

export function ExtLink({ to, children, className }) {
  const url = href(to);
  if (!url) return <span className={className}>{children}</span>;
  const ext = isExternal(url);
  return (
    <a href={url} className={className} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}

/** Image with graceful fallbacks. In the editor, an empty slot is clearly marked. */
export function Img({ src, alt = '', className, label = 'Image', fallback, pos }) {
  const { mode } = useSite();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (src && failed && mode === 'edit') {
    return (
      <div className={cx('flex items-center justify-center border border-dashed border-site-border bg-site-card text-[13px] text-site-muted', className)}>
        <span className="px-3 text-center">This image couldn’t be loaded — check the link or upload it instead</span>
      </div>
    );
  }
  if (src && !failed) return <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} className={cx('object-cover', className)} style={pos ? { objectPosition: pos } : undefined} />;
  if (src && failed) return fallback || <div aria-hidden="true" className={cx('bg-site-card', className)} />;
  if (fallback) return fallback;
  if (mode === 'edit') {
    return (
      <div className={cx('flex items-center justify-center border border-dashed border-site-border bg-site-card text-[13px] text-site-muted', className)}>
        <span className="px-3 text-center">{label} — add one in the panel</span>
      </div>
    );
  }
  return <div aria-hidden="true" className={cx('bg-site-card', className)} />;
}

/** Typographic cover for projects/posts without an image. */
export function Cover({ title = '', className }) {
  const words = title.split(/[\s—–-]+/).filter(Boolean);
  const short = words.slice(0, 3).join(' ');
  return (
    <div aria-hidden="true" className={cx('relative overflow-hidden bg-site-accent/10', className)}>
      <div className="absolute inset-0 opacity-[0.5]" style={{ backgroundImage: 'radial-gradient(rgb(var(--s-accent-text) / 0.18) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
      <div className="absolute inset-x-6 bottom-5 site-heading text-[clamp(1.5rem,3.2vw,2.4rem)] leading-[1.02] text-site-accent-text line-clamp-2">{short}</div>
    </div>
  );
}

export function Avatar({ src, name, className = 'h-12 w-12', alt = '', pos }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (src && !failed) return <img src={src} alt={alt} onError={() => setFailed(true)} className={cx('rounded-full object-cover', className)} style={pos ? { objectPosition: pos } : undefined} loading="lazy" />;
  return (
    <span aria-hidden="true" className={cx('inline-flex shrink-0 items-center justify-center rounded-full bg-site-accent/10 font-semibold text-site-accent-text', className)}>
      {initials(name)}
    </span>
  );
}

// ---------- safe inline markdown: **bold**, *italic*, [text](url) ----------
const TOKEN = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g;
export function Inline({ text = '' }) {
  const parts = String(text).split(TOKEN);
  return parts.map((p, i) => {
    if (/^\*\*[^*]+\*\*$/.test(p)) return <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong>;
    if (/^\*[^*].*\*$/.test(p)) return <em key={i}>{p.slice(1, -1)}</em>;
    const m = p.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (m) {
      const url = href(m[2]);
      if (/^javascript:/i.test(url)) return m[1];
      return (
        <a key={i} href={url} className="text-site-accent-text underline underline-offset-2" {...(isExternal(url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {m[1]}
        </a>
      );
    }
    return <Fragment key={i}>{p}</Fragment>;
  });
}

export function Prose({ text, className }) {
  const paras = paragraphs(text);
  if (!paras.length) return null;
  return (
    <div className={cx('site-prose', className)}>
      {paras.map((p, i) => (
        <p key={i}>
          {p.split('\n').map((line, j, arr) => (
            <Fragment key={j}>
              <Inline text={line} />
              {j < arr.length - 1 && <br />}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}

/** Text where lines starting with "- " become a bullet list. */
export function Bullets({ text = '', className }) {
  const lines = String(text).split('\n');
  const out = [];
  let list = null;
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (/^[-•*]\s+/.test(line)) {
      if (!list) {
        list = [];
        out.push({ list });
      }
      list.push(line.replace(/^[-•*]\s+/, ''));
    } else if (line) {
      list = null;
      out.push({ p: line, i });
    } else list = null;
  });
  if (!out.length) return null;
  return (
    <div className={cx('space-y-2', className)}>
      {out.map((b, i) =>
        b.list ? (
          <ul key={i} className="space-y-1.5">
            {b.list.map((li, j) => (
              <li key={j} className="relative pl-4 before:absolute before:left-0 before:top-[0.7em] before:h-1 before:w-1 before:rounded-full before:bg-current before:opacity-60">
                <Inline text={li} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            <Inline text={b.p} />
          </p>
        )
      )}
    </div>
  );
}

export function EmptyHint({ children }) {
  const { mode } = useSite();
  if (mode !== 'edit') return null;
  return <div className="rounded-site border border-dashed border-site-border px-6 py-10 text-center text-[14px] text-site-muted">{children}</div>;
}

export const has = (v) => (Array.isArray(v) ? v.length > 0 : v != null && String(v).trim() !== '');
