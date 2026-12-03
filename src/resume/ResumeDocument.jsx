import { forwardRef, createContext, useContext } from 'react';
import { LuEye, LuEyeOff } from 'react-icons/lu';
import QrCode from './QrCode';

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
import { buildResume, dateRange, draftLetter, RESUME_FONTS, PAPER, marginOf } from '../lib/resume';
import { resolveAccent, deriveAccent } from '../lib/theme';

/** Present only on the editor canvas: lets entries be hidden per résumé version. */
const EditCtx = createContext(null);
import { cx, href, paragraphs } from '../lib/utils';

const INK = '#16181d';
const MUTED = '#4b525c'; // 7.6:1 on white
const RULE = '#d6d9de';

const DENSITY = { compact: 0.6, normal: 0.9, relaxed: 1.25 };

function Selectable({ id, onSelect, selectedId, children, className }) {
  if (!onSelect) return <div className={className}>{children}</div>;
  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        id && onSelect(id);
      }}
      className={cx('-mx-1.5 cursor-pointer rounded-[3px] px-1.5 outline-offset-2 transition-[outline-color]', id === selectedId ? 'outline outline-2 outline-[#c2410c]' : 'outline outline-1 outline-transparent hover:outline-[#c2410c]/50', className)}
    >
      {children}
    </div>
  );
}

function Contact({ h, sep = ' · ', className, stacked }) {
  const parts = [
    h.location && { text: h.location },
    h.email && { text: h.email, url: `mailto:${h.email}` },
    h.phone && { text: h.phone, url: `tel:${h.phone.replace(/[^\d+]/g, '')}` },
    ...h.links.map((l) => ({ text: l.label, url: href(l.url) })),
  ].filter(Boolean);
  if (stacked) {
    return (
      <ul className={cx('space-y-[0.3em]', className)}>
        {parts.map((p) => (
          <li key={p.text} className="break-words">{p.url ? <a href={p.url} style={{ color: 'inherit' }}>{p.text}</a> : p.text}</li>
        ))}
      </ul>
    );
  }
  return (
    <p className={className}>
      {parts.map((p, i) => (
        <span key={p.text}>
          {i > 0 && <span aria-hidden="true">{sep}</span>}
          {p.url ? <a href={p.url} style={{ color: 'inherit' }}>{p.text}</a> : p.text}
        </span>
      ))}
    </p>
  );
}

function Entry({ id, hidden, title, org, meta, sub, children }) {
  const edit = useContext(EditCtx);
  const body = (
    <div className="resume-entry" style={{ breakInside: 'avoid' }}>
      <div className="flex items-baseline justify-between gap-4">
        <p className="min-w-0">
          <span className="font-semibold" style={{ color: INK }}>{title}</span>
          {org && <span style={{ color: INK }}>{title ? ', ' : ''}{org}</span>}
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
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          edit.toggleItem(id);
        }}
        title={hidden ? 'Show on this version' : 'Hide from this version only'}
        aria-label={hidden ? 'Show this entry on this résumé version' : 'Hide this entry from this résumé version'}
        className={cx('absolute right-0 top-0 z-10 flex h-6 w-6 -translate-y-1/3 translate-x-1/3 items-center justify-center rounded-full bg-[#16140f] text-white shadow-md ring-2 ring-white transition-[opacity,transform] hover:scale-110 active:scale-95', hidden ? 'opacity-100' : 'opacity-0 group-hover/entry:opacity-100 focus-visible:opacity-100')}
      >
        {hidden ? <LuEye className="h-3 w-3" /> : <LuEyeOff className="h-3 w-3" />}
      </button>
    </div>
  );
}

function Bullets({ prose, bullets }) {
  return (
    <>
      {prose && <p className="mt-[0.25em]">{prose}</p>}
      {bullets?.length > 0 && (
        <ul className="mt-[0.25em] space-y-[0.15em] pl-[1.1em]" style={{ listStyle: 'disc' }}>
          {bullets.map((b, i) => <li key={i} className="pl-[0.15em]">{b}</li>)}
        </ul>
      )}
    </>
  );
}

/** Render the body of a block, shared by all templates. */
function BlockBody({ b, compactSkills }) {
  const gap = { display: 'flex', flexDirection: 'column', gap: 'calc(var(--rg) * 1.1)' };
  switch (b.key) {
    case 'summary':
      return <p>{b.text}</p>;
    case 'experience':
      return (
        <div style={gap}>
          {b.items.map((x) => (
            <Entry key={x.id} id={x.id} hidden={x._hidden} title={x.role} org={x.company} meta={dateRange(x.start, x.end)} sub={x.location}>
              <Bullets prose={x.prose} bullets={x.bullets} />
            </Entry>
          ))}
        </div>
      );
    case 'projects':
      return (
        <div style={gap}>
          {b.items.map((x) => (
            <Entry key={x.id} id={x.id} hidden={x._hidden} title={x.title} meta={[x.role, x.year].filter(Boolean).join(' · ')} sub={x.liveUrl ? x.liveUrl.replace(/^https?:\/\/(www\.)?/, '') : ''}>
              {x.description && <p className="mt-[0.2em]">{x.description}</p>}
              {x.tags?.length > 0 && <p className="mt-[0.2em]" style={{ color: MUTED, fontSize: '0.92em' }}>{x.tags.join(' · ')}</p>}
            </Entry>
          ))}
        </div>
      );
    case 'education':
      return (
        <div style={gap}>
          {b.items.map((e) => (
            <Entry key={e.id} id={e.id} hidden={e._hidden} title={e.degree} meta={dateRange(e.start, e.end)} sub={[e.school, e.details].filter(Boolean).join(' — ')} />
          ))}
        </div>
      );
    case 'skills':
      return compactSkills ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'calc(var(--rg) * 0.8)' }}>
          {b.items.map((g) => (
            <div key={g.group || '_'}>
              {g.group && <p className="font-semibold" style={{ color: INK }}>{g.group}</p>}
              <p>{g.names.join(', ')}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-[0.25em]">
          {b.items.map((g) => (
            <p key={g.group || '_'}>
              {g.group && <span className="font-semibold" style={{ color: INK }}>{g.group}: </span>}
              {g.names.join(', ')}
            </p>
          ))}
        </div>
      );
    case 'achievements':
    case 'publications':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'calc(var(--rg) * 0.7)' }}>
          {b.items.map((a) => (
            <Entry key={a.id} id={a.id} hidden={a._hidden} title={a.title} meta={a.date} sub={a.issuer || a.tag || ''} />
          ))}
        </div>
      );
    case 'services':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'calc(var(--rg) * 0.7)' }}>
          {b.items.map((a) => (
            <Entry key={a.id} id={a.id} hidden={a._hidden} title={a.title} meta={a.price}>{a.description && <p className="mt-[0.15em]">{a.description}</p>}</Entry>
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

// ---------------------------------------------------------------- templates
function Classic({ r, accent, sel }) {
  const { header: h, blocks } = r;
  return (
    <>
      <Selectable id={h.sectionId} {...sel}>
        <header className="relative text-center">
          <HeaderQr h={h} className="absolute right-0 top-0" size="4.4em" />
          {h.photo && <div className="mb-[0.8em] flex justify-center"><Photo src={h.photo} pos={h.photoPos} name={h.name} /></div>}
          <h1 style={{ fontSize: '2.35em', lineHeight: 1.05, color: INK, fontFamily: "'Source Serif 4', Georgia, serif", fontWeight: 600, letterSpacing: '-0.01em' }}>{h.name || 'Your Name'}</h1>
          {h.headline && <p className="mt-[0.3em]" style={{ fontSize: '1.12em', color: accent }}>{h.headline}</p>}
          <Contact h={h} className="mt-[0.5em]" />
        </header>
      </Selectable>
      {blocks.map((b) => (
        <Selectable key={b.key} id={b.sectionId} {...sel} className="mt-[calc(var(--rg)*1.6)]">
          <section>
            <h2 className="mb-[calc(var(--rg)*0.8)] border-b pb-[0.25em] uppercase" style={{ borderColor: RULE, fontSize: '0.86em', letterSpacing: '0.14em', fontWeight: 700, color: accent }}>{b.title}</h2>
            <BlockBody b={b} />
          </section>
        </Selectable>
      ))}
    </>
  );
}

function Modern({ r, accent, sel }) {
  const { header: h, blocks } = r;
  const sideKeys = ['skills', 'education', 'achievements'];
  const side = blocks.filter((b) => sideKeys.includes(b.key));
  const main = blocks.filter((b) => !sideKeys.includes(b.key));
  const Heading = ({ children }) => (
    <h2 className="mb-[calc(var(--rg)*0.7)] flex items-center gap-[0.5em] uppercase" style={{ fontSize: '0.82em', letterSpacing: '0.13em', fontWeight: 700, color: accent }}>
      {children}
    </h2>
  );
  return (
    <>
      <Selectable id={h.sectionId} {...sel}>
        <header className="flex items-center gap-[1.2em] border-b pb-[calc(var(--rg)*1.4)]" style={{ borderColor: RULE }}>
          <Photo src={h.photo} pos={h.photoPos} name={h.name} size="5.6em" round={false} />
          <div className="min-w-0 flex-1">
            <h1 style={{ fontSize: '2.45em', lineHeight: 1.02, color: INK, fontWeight: 700, letterSpacing: '-0.025em' }}>{h.name || 'Your Name'}</h1>
            {h.headline && <p className="mt-[0.25em] font-medium" style={{ fontSize: '1.15em', color: accent }}>{h.headline}</p>}
          </div>
          <HeaderQr h={h} size="4.6em" />
        </header>
      </Selectable>
      <div className="mt-[calc(var(--rg)*1.5)] grid gap-[2em]" style={{ gridTemplateColumns: '31% 1fr' }}>
        <aside className="space-y-[calc(var(--rg)*1.6)]" style={{ fontSize: '0.95em' }}>
          <Selectable id={h.sectionId} {...sel}>
            <Heading>Contact</Heading>
            <Contact h={h} stacked />
          </Selectable>
          {side.map((b) => (
            <Selectable key={b.key} id={b.sectionId} {...sel}>
              <section>
                <Heading>{b.title}</Heading>
                <BlockBody b={b} compactSkills />
              </section>
            </Selectable>
          ))}
        </aside>
        <div className="space-y-[calc(var(--rg)*1.6)]">
          {main.map((b) => (
            <Selectable key={b.key} id={b.sectionId} {...sel}>
              <section>
                <Heading>{b.title}</Heading>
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
          <h1 style={{ fontSize: '1.9em', lineHeight: 1.1, color: INK, fontWeight: 700 }}>{h.name || 'Your Name'}</h1>
          {h.headline && <p className="font-medium" style={{ fontSize: '1.05em' }}>{h.headline}</p>}
          <Contact h={h} sep=" | " className="mt-[0.3em]" />
        </header>
      </Selectable>
      {blocks.map((b) => (
        <Selectable key={b.key} id={b.sectionId} {...sel} className="mt-[calc(var(--rg)*1.3)]">
          <section>
            <h2 className="mb-[calc(var(--rg)*0.6)] border-b pb-[0.15em] uppercase" style={{ borderColor: INK, fontSize: '0.95em', fontWeight: 700, color: INK, letterSpacing: '0.04em' }}>{b.title}</h2>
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
            <h1 style={{ fontSize: '2.5em', lineHeight: 1.02, fontWeight: 600, letterSpacing: '-0.01em', fontFamily: "'Source Serif 4', Georgia, serif" }}>{h.name || 'Your Name'}</h1>
            {h.headline && <p className="mt-[0.3em]" style={{ fontSize: '1.1em', opacity: 0.95 }}>{h.headline}</p>}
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
        <Selectable key={b.key} id={b.sectionId} {...sel} className="mt-[calc(var(--rg)*1.8)]">
          <section className="grid gap-[1.4em]" style={{ gridTemplateColumns: '22% 1fr' }}>
            <h2 className="pt-[0.1em]" style={{ fontSize: '0.98em', fontWeight: 700, color: accent }}>{b.title}</h2>
            <div><BlockBody b={b} /></div>
          </section>
        </Selectable>
      ))}
    </>
  );
}

const TEMPLATES = { classic: Classic, modern: Modern, compact: Compact, executive: Executive };

/** Cover letter, styled to match the chosen résumé design. */
function Letter({ r, accent, project, sel }) {
  const { header: h, cfg } = r;
  const L = cfg.letter;
  const draft = draftLetter(project);
  const body = L.body?.trim() ? L.body : draft.body;
  const date = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const serif = cfg.template === 'classic' || cfg.template === 'executive';
  const nameStyle = { fontSize: '2.1em', lineHeight: 1.05, fontWeight: serif ? 600 : 700, letterSpacing: serif ? '-0.01em' : '-0.025em', fontFamily: serif ? "'Source Serif 4', Georgia, serif" : undefined };
  const header =
    cfg.template === 'executive' ? (
      <header className="resume-exec-header -mx-[var(--pad)] -mt-[var(--pad)] mb-[2.2em] px-[var(--pad)] pb-[1.4em] pt-[calc(var(--pad)*0.9)]" style={{ background: accent, color: '#fff' }}>
        <h1 style={nameStyle}>{h.name || 'Your Name'}</h1>
        {h.headline && <p className="mt-[0.25em]" style={{ opacity: 0.95 }}>{h.headline}</p>}
        <Contact h={h} className="mt-[0.5em]" />
      </header>
    ) : (
      <header className={cx('mb-[2.2em] border-b pb-[1.2em]', cfg.template === 'classic' && 'text-center')} style={{ borderColor: RULE }}>
        <h1 style={{ ...nameStyle, color: INK }}>{h.name || 'Your Name'}</h1>
        {h.headline && <p className="mt-[0.25em]" style={{ color: accent, fontSize: '1.05em' }}>{h.headline}</p>}
        <Contact h={h} className="mt-[0.45em]" sep={cfg.template === 'compact' ? ' | ' : ' · '} />
      </header>
    );
  return (
    <>
      <Selectable id={h.sectionId} {...sel}>{header}</Selectable>
      <div style={{ fontSize: '1.05em', lineHeight: 1.6 }}>
        <p style={{ color: MUTED }}>{date}</p>
        {(L.recipient || L.company || L.address) && (
          <p className="mt-[1.4em] whitespace-pre-line" style={{ color: INK }}>
            {[L.recipient, L.company, L.address].filter(Boolean).join('\n')}
          </p>
        )}
        <p className="mt-[1.4em]" style={{ color: INK }}>{L.greeting?.trim() || draft.greeting}</p>
        <div className="mt-[1em] space-y-[0.9em]">
          {paragraphs(body).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
        <p className="mt-[1.6em]">{L.closing || 'Kind regards,'}</p>
        <p className="mt-[0.4em] font-semibold" style={{ color: INK }}>{h.name}</p>
      </div>
    </>
  );
}

/**
 * A résumé rendered at true paper width. In print, @page margins replace the
 * vertical padding so every page gets the same margin.
 */
const ResumeDocument = forwardRef(function ResumeDocument({ project, onSelect, selectedId, contentRef, minHeight, doc = 'resume', onToggleItem }, ref) {
  const r = buildResume(project, { withHidden: !!onToggleItem });
  const { cfg } = r;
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
        <EditCtx.Provider value={onToggleItem ? { toggleItem: onToggleItem } : null}>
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
