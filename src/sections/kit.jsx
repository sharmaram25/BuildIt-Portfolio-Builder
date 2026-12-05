import { createContext, useContext, Fragment, useState, useEffect } from 'react';
import { toneStyle } from '../lib/theme';
import { LuArrowUp, LuArrowDown, LuArrowLeft, LuArrowRight, LuCopy, LuTrash2, LuPlus } from 'react-icons/lu';
import { cx, href, isExternal, initials, paragraphs } from '../lib/utils';
import InlineText from '../ui/InlineText';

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
 * Text that can be edited in place on the builder canvas (click and type). Everywhere else it is
 * ordinary text. Pass `item` (plus `list`, default "items") to edit a field of a list item.
 * Empty fields disappear on the published site; on the canvas they show as a faint placeholder
 * while their section is selected, so they can be filled in without the panel.
 */
export function Editable({ section, field, item, list = 'items', as: Tag = 'span', className, multiline = false, children, placeholder, required = false }) {
  const { mode, edit } = useSite();
  const fromData = item ? item[field] : section?.data?.[field];
  const value = (fromData ?? children ?? '') + '';
  const editing = mode === 'edit' && edit && section && field;
  if (!editing) {
    if (!value.trim()) return null;
    return <Tag className={cx(className, multiline && 'whitespace-pre-line')}>{value}</Tag>;
  }
  if (!value && !required && edit.selectedId !== section.id) return null;
  return (
    <InlineText
      as={Tag}
      className={className}
      multiline={multiline}
      value={value}
      placeholder={placeholder || 'Type here'}
      label={field}
      onChange={(v) => (item ? edit.item(section.id, list, item.id, { [field]: v }, field) : edit.data(section.id, { [field]: v }, field))}
    />
  );
}

const ItemTool = ({ label, onClick, children, disabled, danger }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
    className={cx('flex h-6 w-6 items-center justify-center rounded text-white/85 hover:bg-white/15 hover:text-white disabled:opacity-30', danger && 'hover:!bg-red-500/90')}
  >
    {children}
  </button>
);

/**
 * One entry of a list (a project, a job, a quote…). On the canvas it can be selected to open it in
 * the panel, and reordered, duplicated or removed in place.
 */
export function Item({ section, item, index, count, list = 'items', as: Tag = 'div', className, children, horizontal = false, ...rest }) {
  const { mode, edit } = useSite();
  if (mode !== 'edit' || !edit || !section || !item) return <Tag className={className} {...rest}>{children}</Tag>;
  const selected = edit.selectedId === section.id;
  const op = (name, by) => edit.itemOp(section.id, list, name, item.id, by);
  return (
    <Tag
      {...rest}
      data-edit-item={item.id}
      className={cx(className, 'group/item relative', selected && 'buildit-item')}
      onClick={(e) => {
        e.stopPropagation();
        edit.select(section.id, item.id);
      }}
    >
      {children}
      {selected && (
        <span contentEditable={false} className="buildit-item-tools absolute right-1 top-1 z-30 flex items-center gap-0.5 rounded-md bg-[#16140f]/95 p-0.5 font-sans opacity-0 shadow-lg transition-opacity group-hover/item:opacity-100 group-focus-within/item:opacity-100">
          <ItemTool label={horizontal ? 'Move left' : 'Move up'} disabled={index === 0} onClick={() => op('move', -1)}>{horizontal ? <LuArrowLeft className="h-3.5 w-3.5" /> : <LuArrowUp className="h-3.5 w-3.5" />}</ItemTool>
          <ItemTool label={horizontal ? 'Move right' : 'Move down'} disabled={index >= count - 1} onClick={() => op('move', 1)}>{horizontal ? <LuArrowRight className="h-3.5 w-3.5" /> : <LuArrowDown className="h-3.5 w-3.5" />}</ItemTool>
          <ItemTool label="Duplicate" onClick={() => op('duplicate')}><LuCopy className="h-3.5 w-3.5" /></ItemTool>
          <ItemTool label="Remove" danger onClick={() => op('remove')}><LuTrash2 className="h-3.5 w-3.5" /></ItemTool>
        </span>
      )}
    </Tag>
  );
}

/** “+ Add …” button shown under a list while its section is selected on the canvas. */
export function AddItem({ section, list = 'items', label = 'Add item', className }) {
  const { mode, edit } = useSite();
  if (mode !== 'edit' || !edit || edit.selectedId !== section.id) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        edit.itemOp(section.id, list, 'add');
      }}
      className={cx('mt-6 flex w-full items-center justify-center gap-1.5 rounded-site border border-dashed border-site-border py-3 font-sans text-[13px] font-medium text-site-muted transition-colors hover:border-site-accent-text hover:text-site-accent-text', className)}
    >
      <LuPlus aria-hidden="true" className="h-4 w-4" /> {label}
    </button>
  );
}

/** Attributes that make an image replaceable by clicking it on the canvas. */
export function useImageBind(bind) {
  const { mode, edit } = useSite();
  if (mode !== 'edit' || !edit || !bind?.section) return {};
  const { section, item, field = 'image', list = 'items' } = bind;
  const pick = (e) => {
    if (edit.selectedId !== section.id && e.type === 'click') return; // first click selects the section
    e.stopPropagation();
    edit.select(section.id, item?.id);
    edit.pickImage({ id: section.id, list, itemId: item?.id, field });
  };
  return { 'data-edit-img': '', title: 'Click to replace this image', onClick: pick, onDoubleClick: pick };
}

export function Container({ children, className, narrow }) {
  return <div className={cx('mx-auto w-full px-6 md:px-10', narrow ? 'max-w-3xl' : 'max-w-site', className)}>{children}</div>;
}

export function Eyebrow({ children, className, section, field = 'eyebrow', placeholder = 'Small label above the heading' }) {
  const cls = cx('mb-4 block text-[13px] font-semibold uppercase tracking-[0.12em] text-site-accent-text', className);
  if (section) return <Editable section={section} field={field} as="p" className={cls} placeholder={placeholder}>{children}</Editable>;
  return children ? <p className={cls}>{children}</p> : null;
}

export function Header({ data, section, align = 'left', className, size = 'md' }) {
  const { mode, edit } = useSite();
  const { eyebrow, title, subtitle } = data;
  const selected = mode === 'edit' && edit && section && edit.selectedId === section.id;
  if (!eyebrow && !title && !subtitle && !selected) return null;
  return (
    <header className={cx('mb-10 md:mb-14', align === 'center' && 'mx-auto max-w-2xl text-center', align === 'left' && 'max-w-2xl', className)}>
      <Eyebrow section={section}>{eyebrow}</Eyebrow>
      <Editable section={section} field="title" as="h2" placeholder="Heading" className={cx('site-heading block leading-[1.08]', size === 'lg' ? 'text-4xl md:text-6xl' : 'text-[2rem] md:text-[2.75rem]')}>{title}</Editable>
      <Editable section={section} field="subtitle" as="p" multiline placeholder="Add an intro sentence (optional)" className="mt-4 block text-[17px] leading-relaxed text-site-muted md:text-lg">{subtitle}</Editable>
    </header>
  );
}

/** A call-to-action link. Pass section + field (and item) to make its label editable on the canvas. */
export function Btn({ label, to, kind = 'primary', className, section, field, item, list }) {
  const { mode, edit } = useSite();
  if (!label) return null;
  const url = href(to) || '#';
  const ext = isExternal(url);
  const editing = mode === 'edit' && edit && section && field;
  return (
    <a
      href={url}
      className={cx('site-btn', kind === 'primary' ? 'site-btn-primary' : 'site-btn-secondary', className)}
      {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {editing ? <Editable section={section} field={field} item={item} list={list} placeholder="Button text">{label}</Editable> : label}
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

/**
 * Image with graceful fallbacks. In the editor, an empty slot is clearly marked, and with `bind`
 * ({ section, item?, field? }) the image can be replaced by clicking it.
 */
export function Img({ src, alt = '', className, label = 'Image', fallback, pos, bind }) {
  const { mode } = useSite();
  const pick = useImageBind(bind);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const slot = (text) => (
    <div {...pick} className={cx('flex items-center justify-center border border-dashed border-site-border bg-site-card text-[13px] text-site-muted', className)}>
      <span className="px-3 text-center">{text}</span>
    </div>
  );
  if (src && failed && mode === 'edit') return slot('This image couldn’t be loaded — click to upload it instead');
  if (src && !failed) return <img {...pick} src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} className={cx('object-cover', className)} style={pos ? { objectPosition: pos } : undefined} />;
  if (src && failed) return fallback || <div aria-hidden="true" className={cx('bg-site-card', className)} />;
  if (mode === 'edit' && bind?.section && !fallback) return slot(`${label} — click to add one`);
  if (fallback) return pick.onClick ? <div {...pick} className="contents">{fallback}</div> : fallback;
  if (mode === 'edit') return slot(`${label} — add one in the panel`);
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

export function Avatar({ src, name, className = 'h-12 w-12', alt = '', pos, bind }) {
  const pick = useImageBind(bind);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (src && !failed) return <img {...pick} src={src} alt={alt} onError={() => setFailed(true)} className={cx('rounded-full object-cover', className)} style={pos ? { objectPosition: pos } : undefined} loading="lazy" />;
  return (
    <span {...pick} aria-hidden={pick.onClick ? undefined : 'true'} className={cx('inline-flex shrink-0 items-center justify-center rounded-full bg-site-accent/10 font-semibold text-site-accent-text', className)}>
      {initials(name)}
    </span>
  );
}

/**
 * Long text that supports light markdown. On the canvas, selecting the section turns it into
 * plain editable text (markdown visible), so it can be rewritten in place.
 */
function useRawEditing(section) {
  const { mode, edit } = useSite();
  return mode === 'edit' && edit && section && edit.selectedId === section.id;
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

export function Prose({ text, className, section, field, item, list, placeholder = 'Write something…' }) {
  const raw = useRawEditing(section);
  if (raw && field) {
    return <Editable section={section} field={field} item={item} list={list} as="div" multiline required placeholder={placeholder} className={cx('site-prose block', className)}>{text}</Editable>;
  }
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
export function Bullets({ text = '', className, section, field, item, list, placeholder = 'Start lines with “- ” for bullet points' }) {
  const raw = useRawEditing(section);
  if (raw && field) {
    return <Editable section={section} field={field} item={item} list={list} as="div" multiline required placeholder={placeholder} className={cx('block', className)}>{text}</Editable>;
  }
  const lines = String(text).split('\n');
  const out = [];
  let run = null;
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (/^[-•*]\s+/.test(line)) {
      if (!run) {
        run = [];
        out.push({ list: run });
      }
      run.push(line.replace(/^[-•*]\s+/, ''));
    } else if (line) {
      run = null;
      out.push({ p: line, i });
    } else run = null;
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
