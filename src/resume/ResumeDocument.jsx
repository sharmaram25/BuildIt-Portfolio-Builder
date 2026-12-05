import { forwardRef, createContext, useContext, useLayoutEffect, useRef } from 'react';
import { LuEye, LuEyeOff, LuArrowUp, LuArrowDown, LuPlus } from 'react-icons/lu';
import QrCode from './QrCode';
import InlineText, { placeCaret, caretOffset } from '../ui/InlineText';
import { buildResume, dateRange, draftLetter, RESUME_FONTS, PAPER, marginOf, setBullet, insertBullet, removeBullet, setProse } from '../lib/resume';
import { resolveAccent, deriveAccent } from '../lib/theme';
import { cx, href, paragraphs, uid } from '../lib/utils';

/**
 * Present only on the editor canvas. Makes every piece of text click-to-type (writing back to the
 * website sections or to this résumé version) and lets entries be hidden per version.
 */
const EditCtx = createContext(null);
/** Design-specific entry layout (the Timeline design puts dates in a left rail). */
const LayoutCtx = createContext(null);

const INK = '#16181d';
const MUTED = '#4b525c'; // 7.6:1 on white
const RULE = '#d6d9de';

const DENSITY = { compact: 0.6, normal: 0.9, relaxed: 1.25 };

/** Print CSS shared by the print view and in-place printing. */
export function resumePrintCss(cfg) {
  const paper = PAPER[cfg.paper] || PAPER.a4;
  return `
    @page { size: ${paper.css}; margin: ${marginOf(cfg)}mm 0; }
    @media print {
      html, body { background: #fff !important; }
      .resume-paper { padding-top: 0 !important; padding-bottom: 0 !important; min-height: 0 !important; box-shadow: none !important; margin: 0 !important; }
      .resume-exec-header { margin-top: 0 !important; }
      .resume-sidebar-wrap { margin-top: 0 !important; margin-bottom: 0 !important; }
      .resume-sidebar-wrap > * { padding-top: 0 !important; padding-bottom: 0 !important; }
      .resume-entry { break-inside: avoid; }
      h2 { break-after: avoid; }
    }
  `;
}

/**
 * Résumé text. On the canvas it's editable; `bind` says where the text lives:
 *   { k: 'item', sectionId, itemId, field, list? } · { k: 'data', sectionId, field }
 *   { k: 'resume', field } (this version only) · { k: 'blockTitle', key } · { k: 'letter', field }
 */
function T({ bind, value, as: Tag = 'span', className, style, placeholder, multiline, keep }) {
  const edit = useContext(EditCtx);
  const text = value == null ? '' : String(value);
  if (!edit || !bind) {
    if (!text && !keep) return null;
    return <Tag className={className} style={style}>{text}</Tag>;
  }
  return (
    <InlineText
      as={Tag}
      value={text}
      className={cx(className, 'resume-editable')}
      style={style}
      multiline={multiline}
      placeholder={placeholder || 'Type here'}
      onChange={(v) => edit.onText(bind, v)}
    />
  );
}

/** Should an empty field still show (as a placeholder) on the canvas? */
const useShowEmpty = () => !!useContext(EditCtx);

/** Small dark control button used in the paper's margins. */
function MarginButton({ label, onClick, children, disabled }) {
  return (
    <button
      type="button"
      contentEditable={false}
      title={label}
      aria-label={label}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="flex h-6 w-6 items-center justify-center rounded-full bg-[#16140f] text-white shadow-md ring-2 ring-white transition-transform hover:scale-110 active:scale-90 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function BlockControls({ b }) {
  const edit = useContext(EditCtx);
  if (!edit?.moveBlock) return null;
  const i = edit.visible.indexOf(b.key);
  return (
    <div contentEditable={false} className="absolute -left-10 top-0 z-10 flex flex-col gap-1 opacity-0 transition-opacity group-hover/block:opacity-100 group-focus-within/block:opacity-100">
      <MarginButton label="Move section up" disabled={i <= 0} onClick={() => edit.moveBlock(b.key, -1, edit.visible)}><LuArrowUp className="h-3 w-3" /></MarginButton>
      <MarginButton label="Move section down" disabled={i >= edit.visible.length - 1} onClick={() => edit.moveBlock(b.key, 1, edit.visible)}><LuArrowDown className="h-3 w-3" /></MarginButton>
      <MarginButton label="Leave this section off this résumé version" onClick={() => edit.hideBlock(b.key)}><LuEyeOff className="h-3 w-3" /></MarginButton>
    </div>
  );
}

const ADD_LABELS = { experience: 'Add a position', projects: 'Add a project', education: 'Add education', skills: 'Add a skill', achievements: 'Add an award or certificate', publications: 'Add a publication or talk', services: 'Add a service' };

/** “+ Add …” under a list on the paper (shown while hovering the section). */
function AddEntry({ b }) {
  const edit = useContext(EditCtx);
  const sid = b.items?.find((x) => x._sectionId)?._sectionId || b.sectionId;
  if (!edit?.addItem || !ADD_LABELS[b.key] || !sid) return null;
  return (
    <button
      type="button"
      contentEditable={false}
      onClick={(e) => {
        e.stopPropagation();
        edit.addItem(sid);
      }}
      className="resume-add mt-[0.6em] hidden w-full items-center justify-center gap-1 rounded-[4px] border border-dashed py-[0.35em] font-sans text-[11px] font-medium transition-colors hover:bg-[#c2410c]/[0.06] group-hover/block:flex"
      style={{ borderColor: '#c2410c80', color: '#a3360a' }}
    >
      <LuPlus className="h-3 w-3" /> {ADD_LABELS[b.key]}
    </button>
  );
}

function Selectable({ id, onSelect, selectedId, children, className, block }) {
  if (!onSelect) return <div className={className}>{children}</div>;
  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        id && onSelect(id);
      }}
      className={cx('-mx-1.5 rounded-[3px] px-1.5 outline-offset-2 transition-[outline-color]', block && 'group/block relative', id === selectedId ? 'outline outline-2 outline-[#c2410c]' : 'outline outline-1 outline-transparent hover:outline-[#c2410c]/50', className)}
    >
      {block && <BlockControls b={block} />}
      {children}
    </div>
  );
}

/** Optional QR code pointing at the portfolio, shown where the design has room for it. */
function HeaderQr({ h, className, size }) {
  if (!h.qr) return null;
  return (
    <div className={cx('flex flex-col items-center gap-[0.2em]', className)}>
      <QrCode value={h.qr} size={size} />
      <span style={{ fontSize: '0.68em', color: MUTED }}>Portfolio</span>
    </div>
  );
}

function Contact({ h, sep = ' · ', className, stacked }) {
  const edit = useContext(EditCtx);
  const src = h.sectionId;
  const parts = [
    h.location && { key: 'location', text: h.location },
    h.email && { key: 'email', text: h.email, url: `mailto:${h.email}` },
    h.phone && { key: 'phone', text: h.phone, url: `tel:${h.phone.replace(/[^\d+]/g, '')}` },
    ...h.links.map((l) => ({ key: l.url, text: l.label, url: href(l.url) })),
  ].filter(Boolean);
  const node = (p) => {
    if (edit && src && ['location', 'email', 'phone'].includes(p.key)) return <T bind={{ k: 'data', sectionId: src, field: p.key }} value={p.text} />;
    return p.url && !edit ? <a href={p.url} style={{ color: 'inherit' }}>{p.text}</a> : p.text;
  };
  if (stacked) {
    return (
      <ul className={cx('space-y-[0.3em]', className)}>
        {parts.map((p) => <li key={p.key} className="break-words">{node(p)}</li>)}
      </ul>
    );
  }
  return (
    <p className={className}>
      {parts.map((p, i) => (
        <span key={p.key}>
          {i > 0 && <span aria-hidden="true">{sep}</span>}
          {node(p)}
        </span>
      ))}
    </p>
  );
}

function Entry({ id, sid, hidden, title, org, meta, sub, children }) {
  const edit = useContext(EditCtx);
  const layout = useContext(LayoutCtx);
  const body = layout?.timeline ? (
    <div className="resume-entry grid gap-[1.1em]" style={{ gridTemplateColumns: '17% 1fr', breakInside: 'avoid' }}>
      <p className="pt-[0.08em] tabular-nums" style={{ color: MUTED, fontSize: '0.88em' }}>{meta}</p>
      <div className="relative border-l pl-[1.1em]" style={{ borderColor: RULE }}>
        <span aria-hidden="true" className="absolute -left-[0.3em] top-[0.5em] h-[0.55em] w-[0.55em] rounded-full ring-2 ring-white" style={{ background: layout.accent }} />
        <p>
          <span className="font-semibold" style={{ color: INK }}>{title}</span>
          {org && <span style={{ color: INK }}>, {org}</span>}
        </p>
        {sub && <p style={{ color: MUTED, fontSize: '0.92em' }}>{sub}</p>}
        {children}
      </div>
    </div>
  ) : (
    <div className="resume-entry" style={{ breakInside: 'avoid' }}>
      <div className="flex items-baseline justify-between gap-4">
        <p className="min-w-0">
          <span className="font-semibold" style={{ color: INK }}>{title}</span>
          {org && <span style={{ color: INK }}>, {org}</span>}
        </p>
        {meta && <p className="shrink-0 whitespace-nowrap tabular-nums" style={{ color: MUTED, fontSize: '0.92em' }}>{meta}</p>}
      </div>
      {sub && <p style={{ color: MUTED, fontSize: '0.92em' }}>{sub}</p>}
      {children}
    </div>
  );
  if (!edit || !id) return body;
  return (
    <div className={cx('group/entry relative -mx-1 rounded-[3px] px-1 transition-opacity', hidden && 'opacity-35')}>
      {hidden && <span className="absolute -left-1 top-0 bottom-0 w-[2px] rounded bg-[#c2410c]/60" aria-hidden="true" />}
      {body}
      <div contentEditable={false} className={cx('absolute -right-8 top-0 z-10 flex flex-col gap-1 transition-opacity', hidden ? 'opacity-100' : 'opacity-0 group-hover/entry:opacity-100 group-focus-within/entry:opacity-100')}>
        <MarginButton label={hidden ? 'Show on this version' : 'Hide from this version only'} onClick={() => edit.toggleItem(id)}>{hidden ? <LuEye className="h-3 w-3" /> : <LuEyeOff className="h-3 w-3" />}</MarginButton>
        {sid && edit.moveItem && !hidden && (
          <>
            <MarginButton label="Move up (also on your website)" onClick={() => edit.moveItem(sid, id, -1)}><LuArrowUp className="h-3 w-3" /></MarginButton>
            <MarginButton label="Move down (also on your website)" onClick={() => edit.moveItem(sid, id, 1)}><LuArrowDown className="h-3 w-3" /></MarginButton>
          </>
        )}
      </div>
    </div>
  );
}

/** Two editable halves of a date range. */
function Dates({ x, sectionId, startKey = 'start', endKey = 'end' }) {
  const edit = useContext(EditCtx);
  if (!edit) return dateRange(x[startKey], x[endKey]) || null;
  return (
    <>
      <T bind={{ k: 'item', sectionId, itemId: x.id, field: startKey }} value={x[startKey]} placeholder="Start" />
      <span aria-hidden="true"> – </span>
      <T bind={{ k: 'item', sectionId, itemId: x.id, field: endKey }} value={x[endKey]} placeholder="End" />
    </>
  );
}

/** One bullet. Enter starts a new bullet, Backspace in an empty one removes it. */
function Bullet({ x, i, text }) {
  const edit = useContext(EditCtx);
  const el = useRef(null);
  const key = `${x.id}:${i}`;
  useLayoutEffect(() => {
    const f = edit?.focusRef.current;
    if (f?.key === key) {
      edit.focusRef.current = null;
      placeCaret(el.current, f.atEnd);
    }
  });
  if (!edit) return <li className="pl-[0.15em]">{text}</li>;
  const write = (desc) => edit.onText({ k: 'item', sectionId: x._sectionId, itemId: x.id, field: 'description' }, desc);
  return (
    <li className="pl-[0.15em]">
      <InlineText
        elRef={el}
        value={text}
        className="resume-editable"
        placeholder="Start with a verb and a result — e.g. Cut onboarding time 40%"
        onChange={(v) => write(setBullet(x.description, i, v))}
        onEnter={(e, node) => {
          const at = caretOffset(node);
          const full = node.textContent;
          const before = at >= 0 ? full.slice(0, at) : full;
          const after = at >= 0 ? full.slice(at) : '';
          edit.focusRef.current = { key: `${x.id}:${i + 1}`, atEnd: !after.trim() };
          write(insertBullet(setBullet(x.description, i, before.trimEnd()), i, after.trimStart()));
          node.textContent = before.trimEnd();
          return true;
        }}
        onBackspaceEmpty={() => {
          if (i > 0) edit.focusRef.current = { key: `${x.id}:${i - 1}`, atEnd: true };
          write(removeBullet(x.description, i));
        }}
      />
    </li>
  );
}

/** Lead paragraph of an entry. Enter at its end starts the first bullet. */
function Prose({ x }) {
  const edit = useContext(EditCtx);
  if (!edit || !x._sectionId) return x.prose ? <p className="mt-[0.25em]">{x.prose}</p> : null;
  return (
    <InlineText
      as="p"
      value={x.prose}
      className="resume-editable mt-[0.25em] block"
      placeholder="What you did"
      onChange={(v) => edit.onText({ k: 'prose', sectionId: x._sectionId, itemId: x.id }, v)}
      onEnter={() => {
        if (x.bullets?.length) return false;
        edit.focusRef.current = { key: `${x.id}:0`, atEnd: true };
        edit.onText({ k: 'item', sectionId: x._sectionId, itemId: x.id, field: 'description' }, insertBullet(x.description, -1, ''));
        return true;
      }}
    />
  );
}

function Bullets({ x }) {
  const edit = useContext(EditCtx);
  const bullets = x.bullets || [];
  // On the canvas an entry with no text at all offers one empty bullet to type into
  const shown = bullets.length ? bullets : edit && !x.prose ? [''] : [];
  return (
    <>
      {x.prose && <Prose x={x} />}
      {shown.length > 0 && (
        <ul className="mt-[0.25em] space-y-[0.15em] pl-[1.1em]" style={{ listStyle: 'disc' }}>
          {shown.map((b, i) => <Bullet key={i} x={x} i={i} text={b} />)}
        </ul>
      )}
    </>
  );
}

/** Render the body of a block, shared by all templates. */
function BlockBody(props) {
  return (
    <>
      <BlockBodyInner {...props} />
      <AddEntry b={props.b} />
    </>
  );
}

function BlockBodyInner({ b, compactSkills }) {
  const showEmpty = useShowEmpty();
  const gap = { display: 'flex', flexDirection: 'column', gap: 'calc(var(--rg) * 1.1)' };
  const it = (x, field, placeholder, extra = {}) => <T bind={{ k: 'item', sectionId: x._sectionId, itemId: x.id, field }} value={x[field]} placeholder={placeholder} {...extra} />;
  switch (b.key) {
    case 'summary':
      return <T as="p" className="block" multiline bind={{ k: 'resume', field: 'summary' }} value={b.text} placeholder="Two to four sentences on what you do and the results you’re known for" />;
    case 'experience':
      return (
        <div style={gap}>
          {b.items.map((x) => (
            <Entry
              key={x.id}
              id={x.id}
              sid={x._sectionId}
              hidden={x._hidden}
              title={it(x, 'role', 'Role', { keep: true })}
              org={(x.company || showEmpty) && it(x, 'company', 'Company')}
              meta={(x.start || x.end || showEmpty) && <Dates x={x} sectionId={x._sectionId} />}
              sub={(x.location || showEmpty) && it(x, 'location', 'Location')}
            >
              <Bullets x={x} />
            </Entry>
          ))}
        </div>
      );
    case 'projects':
      return (
        <div style={gap}>
          {b.items.map((x) => (
            <Entry
              key={x.id}
              id={x.id}
              sid={x._sectionId}
              hidden={x._hidden}
              title={it(x, 'title', 'Project', { keep: true })}
              meta={(x.role || x.year || showEmpty) && (
                <>
                  {it(x, 'role', 'Role')}
                  {(x.role || showEmpty) && (x.year || showEmpty) && ' · '}
                  {it(x, 'year', 'Year')}
                </>
              )}
              sub={x.liveUrl ? x.liveUrl.replace(/^https?:\/\/(www\.)?/, '') : ''}
            >
              {(x.description || showEmpty) && it(x, 'description', 'What it was and what changed because of it', { as: 'p', className: 'mt-[0.2em] block', multiline: true })}
              {x.tags?.length > 0 && <p className="mt-[0.2em]" style={{ color: MUTED, fontSize: '0.92em' }}>{x.tags.join(' · ')}</p>}
            </Entry>
          ))}
        </div>
      );
    case 'education':
      return (
        <div style={gap}>
          {b.items.map((e) => (
            <Entry
              key={e.id}
              id={e.id}
              sid={e._sectionId}
              hidden={e._hidden}
              title={it(e, 'degree', 'Degree or course', { keep: true })}
              meta={(e.start || e.end || showEmpty) && <Dates x={e} sectionId={e._sectionId} />}
              sub={(e.school || e.details || showEmpty) && (
                <>
                  {it(e, 'school', 'School')}
                  {(e.details || showEmpty) && ' — '}
                  {it(e, 'details', 'Honours, thesis… (optional)')}
                </>
              )}
            />
          ))}
        </div>
      );
    case 'skills': {
      const group = (g) => (g.group || showEmpty) && <T bind={{ k: 'skillGroup', sectionId: g._sectionId, group: g.group }} value={g.group} placeholder="Group" />;
      const names = (g) => <T bind={{ k: 'skillNames', sectionId: g._sectionId, group: g.group }} value={g.names.join(', ')} placeholder="Comma-separated skills" keep />;
      return compactSkills ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'calc(var(--rg) * 0.8)' }}>
          {b.items.map((g) => (
            <div key={g.group || '_'}>
              {(g.group || showEmpty) && <p className="font-semibold" style={{ color: INK }}>{group(g)}</p>}
              <p>{names(g)}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-[0.25em]">
          {b.items.map((g) => (
            <p key={g.group || '_'}>
              {g.group && <span className="font-semibold" style={{ color: INK }}>{group(g)}: </span>}
              {names(g)}
            </p>
          ))}
        </div>
      );
    }
    case 'achievements':
    case 'publications': {
      const subKey = b.key === 'achievements' ? 'issuer' : 'tag';
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'calc(var(--rg) * 0.7)' }}>
          {b.items.map((a) => (
            <Entry key={a.id} id={a.id} sid={a._sectionId} hidden={a._hidden} title={it(a, 'title', 'Title', { keep: true })} meta={(a.date || showEmpty) && it(a, 'date', 'Date')} sub={(a[subKey] || showEmpty) && it(a, subKey, subKey === 'issuer' ? 'Issued by' : 'Type or publication')} />
          ))}
        </div>
      );
    }
    case 'services':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'calc(var(--rg) * 0.7)' }}>
          {b.items.map((a) => (
            <Entry key={a.id} id={a.id} sid={a._sectionId} hidden={a._hidden} title={it(a, 'title', 'Service', { keep: true })} meta={(a.price || showEmpty) && it(a, 'price', 'Price')}>
              {(a.description || showEmpty) && it(a, 'description', 'Description', { as: 'p', className: 'mt-[0.15em] block', multiline: true })}
            </Entry>
          ))}
        </div>
      );
    default:
      return null;
  }
}

function Photo({ src, name, size = '5.2em', round = true, pos }) {
  if (!src) return null;
  return <img src={src} alt={name ? `Photo of ${name}` : ''} style={{ width: size, height: size, objectPosition: pos }} className={cx('shrink-0 object-cover', round ? 'rounded-full' : 'rounded-[4px]')} />;
}

const Name = ({ h, style, as = 'h1' }) => <T as={as} keep bind={h.sectionId ? { k: 'data', sectionId: h.sectionId, field: 'name' } : null} value={h.name || (h.sectionId ? '' : 'Your Name')} placeholder="Your name" style={style} />;
const Headline = ({ h, className, style }) => {
  const showEmpty = useShowEmpty();
  if (!h.headline && !showEmpty) return null;
  return <T as="p" className={cx('block', className)} style={style} bind={{ k: 'resume', field: 'headline' }} value={h.headline} placeholder="Headline for this version — e.g. Senior Product Designer" />;
};
const BlockTitle = ({ b }) => <T bind={{ k: 'blockTitle', key: b.key }} value={b.title} keep placeholder="Heading" />;

// ---------------------------------------------------------------- templates
function Classic({ r, accent, sel }) {
  const { header: h, blocks } = r;
  return (
    <>
      <Selectable id={h.sectionId} {...sel}>
        <header className="relative text-center">
          <HeaderQr h={h} className="absolute right-0 top-0" size="4.4em" />
          {h.photo && <div className="mb-[0.8em] flex justify-center"><Photo src={h.photo} pos={h.photoPos} name={h.name} /></div>}
          <Name h={h} style={{ fontSize: '2.35em', lineHeight: 1.05, color: INK, fontFamily: "'Source Serif 4', Georgia, serif", fontWeight: 600, letterSpacing: '-0.01em' }} />
          <Headline h={h} className="mt-[0.3em]" style={{ fontSize: '1.12em', color: accent }} />
          <Contact h={h} className="mt-[0.5em]" />
        </header>
      </Selectable>
      {blocks.map((b) => (
        <Selectable key={b.key} block={b} id={b.sectionId} {...sel} className="mt-[calc(var(--rg)*1.6)]">
          <section>
            <h2 className="mb-[calc(var(--rg)*0.8)] border-b pb-[0.25em] uppercase" style={{ borderColor: RULE, fontSize: '0.86em', letterSpacing: '0.14em', fontWeight: 700, color: accent }}><BlockTitle b={b} /></h2>
            <BlockBody b={b} />
          </section>
        </Selectable>
      ))}
    </>
  );
}

function ModernHeading({ children, accent }) {
  return (
    <h2 className="mb-[calc(var(--rg)*0.7)] flex items-center gap-[0.5em] uppercase" style={{ fontSize: '0.82em', letterSpacing: '0.13em', fontWeight: 700, color: accent }}>
      {children}
    </h2>
  );
}

function Modern({ r, accent, sel }) {
  const { header: h, blocks } = r;
  const sideKeys = ['skills', 'education', 'achievements'];
  const side = blocks.filter((b) => sideKeys.includes(b.key));
  const main = blocks.filter((b) => !sideKeys.includes(b.key));
  return (
    <>
      <Selectable id={h.sectionId} {...sel}>
        <header className="flex items-center gap-[1.2em] border-b pb-[calc(var(--rg)*1.4)]" style={{ borderColor: RULE }}>
          <Photo src={h.photo} pos={h.photoPos} name={h.name} size="5.6em" round={false} />
          <div className="min-w-0 flex-1">
            <Name h={h} style={{ fontSize: '2.45em', lineHeight: 1.02, color: INK, fontWeight: 700, letterSpacing: '-0.025em' }} />
            <Headline h={h} className="mt-[0.25em] font-medium" style={{ fontSize: '1.15em', color: accent }} />
          </div>
          <HeaderQr h={h} size="4.6em" />
        </header>
      </Selectable>
      <div className="mt-[calc(var(--rg)*1.5)] grid gap-[2em]" style={{ gridTemplateColumns: '31% 1fr' }}>
        <aside className="space-y-[calc(var(--rg)*1.6)]" style={{ fontSize: '0.95em' }}>
          <Selectable id={h.sectionId} {...sel}>
            <ModernHeading accent={accent}>Contact</ModernHeading>
            <Contact h={h} stacked />
          </Selectable>
          {side.map((b) => (
            <Selectable key={b.key} block={b} id={b.sectionId} {...sel}>
              <section>
                <ModernHeading accent={accent}><BlockTitle b={b} /></ModernHeading>
                <BlockBody b={b} compactSkills />
              </section>
            </Selectable>
          ))}
        </aside>
        <div className="space-y-[calc(var(--rg)*1.6)]">
          {main.map((b) => (
            <Selectable key={b.key} block={b} id={b.sectionId} {...sel}>
              <section>
                <ModernHeading accent={accent}><BlockTitle b={b} /></ModernHeading>
                <BlockBody b={b} />
              </section>
            </Selectable>
          ))}
        </div>
      </div>
    </>
  );
}

function Compact({ r, sel }) {
  const { header: h, blocks } = r;
  return (
    <>
      <Selectable id={h.sectionId} {...sel}>
        <header>
          <Name h={h} style={{ fontSize: '1.9em', lineHeight: 1.1, color: INK, fontWeight: 700 }} />
          <Headline h={h} className="font-medium" style={{ fontSize: '1.05em' }} />
          <Contact h={h} sep=" | " className="mt-[0.3em]" />
        </header>
      </Selectable>
      {blocks.map((b) => (
        <Selectable key={b.key} block={b} id={b.sectionId} {...sel} className="mt-[calc(var(--rg)*1.3)]">
          <section>
            <h2 className="mb-[calc(var(--rg)*0.6)] border-b pb-[0.15em] uppercase" style={{ borderColor: INK, fontSize: '0.95em', fontWeight: 700, color: INK, letterSpacing: '0.04em' }}><BlockTitle b={b} /></h2>
            <BlockBody b={b} />
          </section>
        </Selectable>
      ))}
    </>
  );
}

function Executive({ r, accent, sel }) {
  const { header: h, blocks } = r;
  return (
    <>
      <Selectable id={h.sectionId} {...sel}>
        <header className="resume-exec-header -mx-[var(--pad)] -mt-[var(--pad)] mb-[calc(var(--rg)*1.8)] flex items-center gap-[1.2em] px-[var(--pad)] pb-[1.6em] pt-[calc(var(--pad)*0.9)]" style={{ background: accent, color: '#fff' }}>
          <Photo src={h.photo} pos={h.photoPos} name={h.name} size="5.4em" />
          <div className="min-w-0">
            <Name h={h} style={{ fontSize: '2.5em', lineHeight: 1.02, fontWeight: 600, letterSpacing: '-0.01em', fontFamily: "'Source Serif 4', Georgia, serif" }} />
            <Headline h={h} className="mt-[0.3em]" style={{ fontSize: '1.1em', opacity: 0.95 }} />
            <Contact h={h} className="mt-[0.6em]" />
          </div>
          {h.qr && (
            <div className="ml-auto shrink-0 rounded-[4px] bg-white p-[0.3em]">
              <QrCode value={h.qr} size="4.4em" />
            </div>
          )}
        </header>
      </Selectable>
      {blocks.map((b) => (
        <Selectable key={b.key} block={b} id={b.sectionId} {...sel} className="mt-[calc(var(--rg)*1.8)]">
          <section className="grid gap-[1.4em]" style={{ gridTemplateColumns: '22% 1fr' }}>
            <h2 className="pt-[0.1em]" style={{ fontSize: '0.98em', fontWeight: 700, color: accent }}><BlockTitle b={b} /></h2>
            <div><BlockBody b={b} /></div>
          </section>
        </Selectable>
      ))}
    </>
  );
}


/** Minimal: left-aligned, airy, headings as quiet labels in a narrow left column. */
function Minimal({ r, accent, sel }) {
  const { header: h, blocks } = r;
  return (
    <>
      <Selectable id={h.sectionId} {...sel}>
        <header className="relative pb-[calc(var(--rg)*1.2)]">
          <HeaderQr h={h} className="absolute right-0 top-0" size="4.2em" />
          <Name h={h} style={{ fontSize: '2.6em', lineHeight: 1.02, color: INK, fontWeight: 300, letterSpacing: '-0.03em' }} />
          <Headline h={h} className="mt-[0.35em]" style={{ fontSize: '1.1em', color: MUTED }} />
          <Contact h={h} className="mt-[0.7em]" sep="   " />
        </header>
      </Selectable>
      {blocks.map((b) => (
        <Selectable key={b.key} block={b} id={b.sectionId} {...sel} className="mt-[calc(var(--rg)*1.5)]">
          <section className="grid gap-[1.6em]" style={{ gridTemplateColumns: '17% 1fr' }}>
            <h2 className="pt-[0.15em]" style={{ fontSize: '0.8em', letterSpacing: '0.06em', fontWeight: 600, color: accent }}><BlockTitle b={b} /></h2>
            <div><BlockBody b={b} /></div>
          </section>
        </Selectable>
      ))}
    </>
  );
}

/** Timeline: dates in a left rail with a connecting line, like a career map. */
function Timeline({ r, accent, sel }) {
  const { header: h, blocks } = r;
  return (
    <LayoutCtx.Provider value={{ timeline: true, accent }}>
      <Selectable id={h.sectionId} {...sel}>
        <header className="flex items-end justify-between gap-[1em] border-b-[3px] pb-[calc(var(--rg)*1.1)]" style={{ borderColor: accent }}>
          <div className="min-w-0">
            <Name h={h} style={{ fontSize: '2.4em', lineHeight: 1.02, color: INK, fontWeight: 700, letterSpacing: '-0.025em' }} />
            <Headline h={h} className="mt-[0.25em] font-medium" style={{ fontSize: '1.1em', color: accent }} />
            <Contact h={h} className="mt-[0.5em]" />
          </div>
          <Photo src={h.photo} pos={h.photoPos} name={h.name} size="5em" />
          <HeaderQr h={h} size="4.4em" />
        </header>
      </Selectable>
      {blocks.map((b) => (
        <Selectable key={b.key} block={b} id={b.sectionId} {...sel} className="mt-[calc(var(--rg)*1.5)]">
          <section>
            <h2 className="mb-[calc(var(--rg)*0.8)] uppercase" style={{ fontSize: '0.85em', letterSpacing: '0.12em', fontWeight: 700, color: INK }}>
              <span className="mr-[0.5em] inline-block h-[0.55em] w-[0.55em] rounded-full align-middle" style={{ background: accent }} aria-hidden="true" />
              <BlockTitle b={b} />
            </h2>
            <BlockBody b={b} />
          </section>
        </Selectable>
      ))}
    </LayoutCtx.Provider>
  );
}

function SidebarHeading({ b, accent, children }) {
  return <h2 className="mb-[calc(var(--rg)*0.6)] uppercase" style={{ fontSize: '0.8em', letterSpacing: '0.13em', fontWeight: 700, color: accent }}>{b ? <BlockTitle b={b} /> : children}</h2>;
}

/** Sidebar: a tinted full-height column for who you are; experience gets the room. */
function Sidebar({ r, accent, sel }) {
  const { header: h, blocks } = r;
  const sideKeys = ['skills', 'education', 'achievements', 'publications'];
  const side = blocks.filter((b) => sideKeys.includes(b.key));
  const main = blocks.filter((b) => !sideKeys.includes(b.key));
  return (
    <div className="resume-sidebar-wrap -m-[var(--pad)] grid min-h-full" style={{ gridTemplateColumns: '34% 1fr' }}>
      <aside className="resume-sidebar space-y-[calc(var(--rg)*1.6)] px-[1.6em] py-[var(--pad)]" style={{ background: `${accent}12`, fontSize: '0.95em' }}>
        <Selectable id={h.sectionId} {...sel}>
          {h.photo && <div className="mb-[0.9em]"><Photo src={h.photo} pos={h.photoPos} name={h.name} size="6em" /></div>}
          <Name h={h} style={{ fontSize: '2.05em', lineHeight: 1.05, color: INK, fontWeight: 700, letterSpacing: '-0.02em' }} />
          <Headline h={h} className="mt-[0.4em] font-medium" style={{ color: accent }} />
          <div className="mt-[calc(var(--rg)*1.4)]">
            <SidebarHeading accent={accent}>Contact</SidebarHeading>
            <Contact h={h} stacked />
          </div>
          <HeaderQr h={h} size="4.6em" className="mt-[1em] items-start" />
        </Selectable>
        {side.map((b) => (
          <Selectable key={b.key} block={b} id={b.sectionId} {...sel}>
            <section>
              <SidebarHeading accent={accent} b={b} />
              <BlockBody b={b} compactSkills />
            </section>
          </Selectable>
        ))}
      </aside>
      <div className="space-y-[calc(var(--rg)*1.6)] py-[var(--pad)] pl-[1.8em] pr-[var(--pad)]">
        {main.map((b) => (
          <Selectable key={b.key} block={b} id={b.sectionId} {...sel}>
            <section>
              <h2 className="mb-[calc(var(--rg)*0.8)] border-b pb-[0.3em] uppercase" style={{ borderColor: RULE, fontSize: '0.85em', letterSpacing: '0.12em', fontWeight: 700, color: INK }}><BlockTitle b={b} /></h2>
              <BlockBody b={b} />
            </section>
          </Selectable>
        ))}
      </div>
    </div>
  );
}

/** Elegant: centred serif header with small caps and hairline section dividers. */
function Elegant({ r, accent, sel }) {
  const { header: h, blocks } = r;
  const serif = "'Source Serif 4', Georgia, serif";
  return (
    <>
      <Selectable id={h.sectionId} {...sel}>
        <header className="relative text-center">
          <HeaderQr h={h} className="absolute right-0 top-0" size="4.2em" />
          {h.photo && <div className="mb-[0.8em] flex justify-center"><Photo src={h.photo} pos={h.photoPos} name={h.name} /></div>}
          <Name h={h} style={{ fontSize: '2.7em', lineHeight: 1, color: INK, fontFamily: serif, fontWeight: 400, letterSpacing: '0.01em' }} />
          <Headline h={h} className="mt-[0.5em] uppercase" style={{ fontSize: '0.86em', letterSpacing: '0.24em', color: accent }} />
          <Contact h={h} className="mt-[0.7em]" sep="  ·  " />
        </header>
      </Selectable>
      {blocks.map((b) => (
        <Selectable key={b.key} block={b} id={b.sectionId} {...sel} className="mt-[calc(var(--rg)*1.7)]">
          <section>
            <h2 className="mb-[calc(var(--rg)*0.9)] flex items-center gap-[0.9em]" style={{ fontFamily: serif, fontSize: '1.15em', fontWeight: 400, color: INK, fontVariant: 'small-caps', letterSpacing: '0.08em' }}>
              <span className="h-px flex-1" style={{ background: RULE }} aria-hidden="true" />
              <BlockTitle b={b} />
              <span className="h-px flex-1" style={{ background: RULE }} aria-hidden="true" />
            </h2>
            <BlockBody b={b} />
          </section>
        </Selectable>
      ))}
    </>
  );
}

const TEMPLATES = { classic: Classic, modern: Modern, compact: Compact, executive: Executive, minimal: Minimal, timeline: Timeline, sidebar: Sidebar, elegant: Elegant };

/** Cover letter, styled to match the chosen résumé design. Every part is editable on the canvas. */
function Letter({ r, accent, project, sel }) {
  const { header: h, cfg } = r;
  const L = cfg.letter;
  const edit = useContext(EditCtx);
  const draft = draftLetter(project);
  const body = L.body?.trim() ? L.body : draft.body;
  const date = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const serif = ['classic', 'executive', 'elegant'].includes(cfg.template);
  const nameStyle = { fontSize: '2.1em', lineHeight: 1.05, fontWeight: serif ? 600 : 700, letterSpacing: serif ? '-0.01em' : '-0.025em', fontFamily: serif ? "'Source Serif 4', Georgia, serif" : undefined };
  const header =
    cfg.template === 'executive' ? (
      <header className="resume-exec-header -mx-[var(--pad)] -mt-[var(--pad)] mb-[2.2em] px-[var(--pad)] pb-[1.4em] pt-[calc(var(--pad)*0.9)]" style={{ background: accent, color: '#fff' }}>
        <Name h={h} style={nameStyle} />
        <Headline h={h} className="mt-[0.25em]" style={{ opacity: 0.95 }} />
        <Contact h={h} className="mt-[0.5em]" />
      </header>
    ) : (
      <header className={cx('mb-[2.2em] border-b pb-[1.2em]', ['classic', 'elegant'].includes(cfg.template) && 'text-center')} style={{ borderColor: RULE }}>
        <Name h={h} style={{ ...nameStyle, color: INK }} />
        <Headline h={h} className="mt-[0.25em]" style={{ color: accent, fontSize: '1.05em' }} />
        <Contact h={h} className="mt-[0.45em]" sep={cfg.template === 'compact' ? ' | ' : ' · '} />
      </header>
    );
  const L$ = (field, value, placeholder, extra = {}) => <T bind={{ k: 'letter', field }} value={value} placeholder={placeholder} {...extra} />;
  return (
    <>
      <Selectable id={h.sectionId} {...sel}>{header}</Selectable>
      <div style={{ fontSize: '1.05em', lineHeight: 1.6 }}>
        <p style={{ color: MUTED }}>{date}</p>
        {(L.recipient || L.company || L.address || edit) && (
          <div className="mt-[1.4em]" style={{ color: INK }}>
            {L$('recipient', L.recipient, 'Hiring manager’s name', { as: 'p', className: 'block' })}
            {L$('company', L.company, 'Company', { as: 'p', className: 'block' })}
            {L$('address', L.address, 'Address (optional)', { as: 'p', className: 'block', multiline: true })}
          </div>
        )}
        {L$('greeting', L.greeting?.trim() || draft.greeting, 'Dear Hiring Manager,', { as: 'p', className: 'mt-[1.4em] block', style: { color: INK }, keep: true })}
        {edit ? (
          L$('body', body, 'Write your letter…', { as: 'div', className: 'mt-[1em] block', multiline: true, keep: true })
        ) : (
          <div className="mt-[1em] space-y-[0.9em]">
            {paragraphs(body).map((para, i) => <p key={i}>{para}</p>)}
          </div>
        )}
        {L$('closing', L.closing || 'Kind regards,', 'Kind regards,', { as: 'p', className: 'mt-[1.6em] block', keep: true })}
        <p className="mt-[0.4em] font-semibold" style={{ color: INK }}>{h.name}</p>
      </div>
    </>
  );
}

/** Apply a résumé text edit to the project (through the editor's actions). */
export function applyResumeEdit(project, actions, bind, v) {
  switch (bind.k) {
    case 'item':
      return actions.item(bind.sectionId, bind.list || 'items', bind.itemId, { [bind.field]: v }, bind.field);
    case 'prose': {
      const sec = project.sections.find((s) => s.id === bind.sectionId);
      const item = sec?.data.items?.find((x) => x.id === bind.itemId);
      return actions.item(bind.sectionId, 'items', bind.itemId, { description: setProse(item?.description || '', v) }, 'description');
    }
    case 'data':
      return actions.data(bind.sectionId, { [bind.field]: v }, bind.field);
    case 'resume':
      return actions.resume({ [bind.field]: v }, bind.field);
    case 'blockTitle':
      return actions.resume({ blocks: { [bind.key]: { title: v } } }, `title-${bind.key}`);
    case 'letter':
      return actions.resume({ letter: { [bind.field]: v } }, `letter-${bind.field}`);
    case 'skillGroup':
    case 'skillNames': {
      const sec = project.sections.find((s) => s.id === bind.sectionId);
      if (!sec) return;
      const items = sec.data.items || [];
      const inGroup = (s) => (s.group?.trim() || '') === (bind.group || '');
      if (bind.k === 'skillGroup') {
        return actions.data(sec.id, { items: items.map((s) => (inGroup(s) ? { ...s, group: v } : s)) }, `skillgroup-${bind.group}`);
      }
      const names = v.split(',').map((n) => n.trim()).filter(Boolean);
      const old = items.filter(inGroup);
      const fresh = names.map((name) => old.find((s) => s.name === name) || { id: uid(), name, group: bind.group || '', level: 70 });
      const first = items.findIndex(inGroup);
      const rest = items.filter((s) => !inGroup(s));
      rest.splice(first < 0 ? rest.length : first, 0, ...fresh);
      return actions.data(sec.id, { items: rest }, `skills-${bind.group}`);
    }
    default:
  }
}

/**
 * A résumé rendered at true paper width. In print, @page margins replace the
 * vertical padding so every page gets the same margin.
 * Pass `editor` ({ onText, toggleItem }) to make it editable on the canvas.
 */
const ResumeDocument = forwardRef(function ResumeDocument({ project, onSelect, selectedId, contentRef, minHeight, doc = 'resume', editor }, ref) {
  const r = buildResume(project, { withHidden: !!editor });
  const { cfg } = r;
  const focusRef = useRef(null);
  const paper = PAPER[cfg.paper] || PAPER.a4;
  const font = RESUME_FONTS[cfg.font] || RESUME_FONTS.sans;
  // Résumé-only accent overrides the website's; both are contrast-corrected
  const acc = cfg.accentColor ? deriveAccent(cfg.accentColor) : resolveAccent(project.theme);
  // Executive header uses accent as a background: pick the solid (white text passes there) unless it needs dark text.
  let accent = cfg.accent && cfg.template !== 'compact' ? acc.onLight : INK;
  if (cfg.template === 'executive') accent = cfg.accent && !acc.solidFg ? acc.solid : INK;
  const Tpl = TEMPLATES[cfg.template] || Classic;
  const sel = onSelect ? { onSelect, selectedId } : {};
  const pad = `${marginOf(cfg)}mm`;
  return (
    <div
      ref={ref}
      className="resume-paper relative bg-white antialiased"
      style={{
        width: paper.widthPx,
        minHeight: minHeight ? `${minHeight}px` : `${paper.heightMm}mm`,
        padding: pad,
        '--pad': pad,
        '--rg': `${DENSITY[cfg.density] ?? 0.9}em`,
        fontFamily: font.css,
        fontSize: `${(13 * (cfg.scale || 100)) / 100}px`,
        lineHeight: cfg.density === 'compact' ? 1.38 : 1.5,
        color: '#2a2f36',
        boxSizing: 'border-box',
      }}
    >
      <div ref={contentRef}>
        <EditCtx.Provider value={editor ? { ...editor, focusRef, visible: r.blocks.map((b) => b.key) } : null}>
          {doc === 'letter' ? <Letter r={r} accent={accent} project={project} sel={sel} /> : <Tpl r={r} accent={accent} sel={sel} />}
          {doc !== 'letter' && !r.header.name && !r.blocks.length && (
            <p className="mt-10 text-center" style={{ color: MUTED }}>Add a Profile and an Experience section to start your résumé.</p>
          )}
        </EditCtx.Provider>
      </div>
    </div>
  );
});

export default ResumeDocument;
