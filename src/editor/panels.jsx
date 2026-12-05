import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import LiveFrame from '../ui/LiveFrame';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { LuSearch, LuGripVertical, LuEye, LuEyeOff, LuPlus, LuX, LuCircleCheck, LuCircleAlert, LuInfo, LuCheck, LuShieldCheck } from 'react-icons/lu';
import { useEditor } from '../store/editor';
import { SECTIONS, CATEGORIES, sectionLabel, getDef, createSection } from '../sections/registry';
import { ACCENTS, FONT_PAIRS, accentSwatch, buildTokens, deriveAccent, normalizeHex } from '../lib/theme';
import { analyse } from '../lib/health';
import { Segmented, Toggle, useThemeFonts } from '../ui';
import { cx } from '../lib/utils';

export function PanelShell({ title, subtitle, children, onClose, footer }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-2 border-b border-ink/10 px-4 pb-3 pt-3.5">
        <div>
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[12px] text-ink-600">{subtitle}</p>}
        </div>
        <button onClick={onClose} className="icon-btn -mr-1.5" aria-label="Close panel"><LuX className="h-4 w-4" /></button>
      </div>
      <div className="thin-scroll flex-1 overflow-y-auto">{children}</div>
      {footer}
    </div>
  );
}

// ---------------------------------------------------------------- Add
/** Floating live preview of a section type, rendered with the portfolio's own theme. */
function SectionPreview({ type, project }) {
  const preview = useMemo(() => {
    if (!type) return null;
    return { ...project, sections: [{ ...createSection(type), touched: true }], settings: { ...project.settings, nav: { ...project.settings.nav, show: false }, footer: { ...project.settings.footer, show: false } } };
  }, [type, project.theme]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!preview) return null;
  const def = getDef(type);
  return createPortal(
    <div className="buildit-pop pointer-events-none fixed left-[368px] top-[72px] z-[60] w-[480px] overflow-hidden rounded-xl bg-white shadow-pop ring-1 ring-ink/10" style={{ transformOrigin: 'top left' }} aria-hidden="true">
      <div className="flex items-center justify-between border-b border-ink/10 px-3 py-2">
        <span className="text-[12.5px] font-semibold text-ink">{def.label}</span>
        <span className="text-[11.5px] text-ink-600">{def.variants.length > 1 ? `${def.variants.length} layouts · ` : ''}click to add</span>
      </div>
      <div className="relative">
        <LiveFrame key={type} project={preview} width={1100} height={620} title={`${def.label} preview`} className="w-full" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
      </div>
    </div>,
    document.body
  );
}

export function AddPanel({ insertAt, setInsertAt, onClose }) {
  const { project, actions } = useEditor();
  const [q, setQ] = useState('');
  const [hover, setHover] = useState(null);
  const hoverTimer = useRef(0);
  const hoverOn = (type) => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setHover(type), type ? 160 : 60);
  };
  useEffect(() => () => clearTimeout(hoverTimer.current), []);
  const used = useMemo(() => new Set(project.sections.map((s) => s.type)), [project.sections]);
  const query = q.trim().toLowerCase();
  const list = Object.entries(SECTIONS).filter(([, d]) => !query || d.label.toLowerCase().includes(query) || d.description.toLowerCase().includes(query));
  const after = insertAt != null && insertAt > 0 ? project.sections[insertAt - 1] : null;

  const add = (type) => {
    actions.add(type, insertAt ?? undefined);
    // keep inserting in sequence after the block just added
    setInsertAt(insertAt != null ? insertAt + 1 : null);
  };

  return (
    <PanelShell title="Add a section" subtitle={`${Object.keys(SECTIONS).length} building blocks for your site and résumé`} onClose={onClose}>
      <div className="sticky top-0 z-10 space-y-2 bg-white px-4 pb-3 pt-3">
        <div className="relative">
          <LuSearch aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search sections" className="input pl-8" aria-label="Search sections" />
        </div>
        {insertAt != null && (
          <div className="flex items-center justify-between gap-2 rounded-md bg-flame-50 px-2.5 py-1.5 text-[12px] text-flame-800">
            <span className="truncate">{insertAt === 0 ? 'Inserting at the top' : `Inserting after “${sectionLabel(after)}”`}</span>
            <button className="font-semibold underline underline-offset-2" onClick={() => setInsertAt(null)}>Add at end</button>
          </div>
        )}
      </div>
      <div className="px-2 pb-6">
        {CATEGORIES.map((cat) => {
          const items = list.filter(([, d]) => d.category === cat.id);
          if (!items.length) return null;
          return (
            <div key={cat.id} className="mb-3">
              <p className="eyebrow px-2 pb-1 pt-2">{cat.label}</p>
              {items.map(([type, d]) => (
                <button key={type} onClick={() => add(type)} onMouseEnter={() => hoverOn(type)} onMouseLeave={() => hoverOn(null)} onFocus={() => hoverOn(type)} onBlur={() => hoverOn(null)} className="group flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition-transform hover:bg-ink/[0.045] active:scale-[0.98]">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-ink/10 bg-paper-50 text-ink-600 transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-paper-50">
                    <LuPlus className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-[13px] font-medium text-ink">
                      {d.label}
                      {used.has(type) && <span className="rounded bg-ink/[0.06] px-1.5 py-px text-[10.5px] font-normal text-ink-600">on page</span>}
                    </span>
                    <span className="block text-[12px] leading-snug text-ink-600">{d.description}</span>
                  </span>
                </button>
              ))}
            </div>
          );
        })}
        {!list.length && <p className="px-2 py-8 text-center text-[13px] text-ink-600">Nothing matches “{q}”.</p>}
      </div>
      {hover && !['divider', 'spacer'].includes(hover) && <SectionPreview type={hover} project={project} />}
    </PanelShell>
  );
}

// ---------------------------------------------------------------- Layers
export function LayersPanel({ onClose, onAdd }) {
  const { project, selectedId, actions } = useEditor();
  const onDragEnd = ({ source, destination, draggableId }) => {
    if (!destination || source.index === destination.index) return;
    actions.move(draggableId, destination.index);
  };
  return (
    <PanelShell
      title="Page outline"
      subtitle="Drag to reorder · click to edit"
      onClose={onClose}
      footer={
        <div className="border-t border-ink/10 p-3">
          <button onClick={onAdd} className="btn btn-md btn-secondary w-full"><LuPlus className="h-4 w-4" /> Add section</button>
        </div>
      }
    >
      <div className="px-2 py-2">
        <div className="mb-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px] text-ink-600">
          <span className="font-mono text-[10.5px] uppercase tracking-wider">Nav</span>
          <span>{project.settings?.nav?.show === false ? 'Hidden' : 'Top navigation'}</span>
        </div>
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="layers">
            {(prov) => (
              <ol ref={prov.innerRef} {...prov.droppableProps} className="space-y-0.5">
                {project.sections.map((s, i) => (
                  <Draggable key={s.id} draggableId={s.id} index={i}>
                    {(p, snap) => (
                      <li ref={p.innerRef} {...p.draggableProps} className={cx('group flex items-center gap-1 rounded-lg pr-1', s.id === selectedId ? 'bg-ink text-paper-50' : 'hover:bg-ink/[0.05]', snap.isDragging && 'bg-white shadow-pop ring-1 ring-ink/10')}>
                        <span {...p.dragHandleProps} className={cx('flex h-9 w-6 shrink-0 cursor-grab items-center justify-center', s.id === selectedId ? 'text-paper-300' : 'text-ink-400 hover:text-ink-700')} aria-label={`Reorder ${sectionLabel(s)}`}>
                          <LuGripVertical className="h-4 w-4" />
                        </span>
                        <button onClick={() => actions.select(s.id)} className={cx('min-w-0 flex-1 py-1.5 text-left', s.hidden && 'opacity-60')}>
                          <span className="block truncate text-[13px] font-medium">{sectionLabel(s)}</span>
                          <span className={cx('block text-[11.5px]', s.id === selectedId ? 'text-paper-300' : 'text-ink-600')}>
                            {getDef(s.type).label}
                            {s.style?.inNav && s.style?.anchor ? ` · #${s.style.anchor}` : ''}
                          </span>
                        </button>
                        {!s.touched && <span title="Sample content" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />}
                        <button
                          onClick={() => actions.toggleHidden(s.id)}
                          className={cx('flex h-7 w-7 items-center justify-center rounded-md', s.id === selectedId ? 'text-paper-200 hover:bg-white/10' : 'text-ink-500 hover:bg-ink/10 hover:text-ink', !s.hidden && 'opacity-0 focus:opacity-100 group-hover:opacity-100')}
                          aria-label={s.hidden ? `Show ${sectionLabel(s)}` : `Hide ${sectionLabel(s)}`}
                          title={s.hidden ? 'Hidden — click to show' : 'Hide from site'}
                        >
                          {s.hidden ? <LuEyeOff className="h-3.5 w-3.5" /> : <LuEye className="h-3.5 w-3.5" />}
                        </button>
                      </li>
                    )}
                  </Draggable>
                ))}
                {prov.placeholder}
              </ol>
            )}
          </Droppable>
        </DragDropContext>
        {!project.sections.length && <p className="px-2 py-6 text-center text-[13px] text-ink-600">No sections yet.</p>}
        <div className="mt-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px] text-ink-600">
          <span className="font-mono text-[10.5px] uppercase tracking-wider">Footer</span>
          <span>{project.settings?.footer?.show === false ? 'Hidden' : 'Site footer'}</span>
        </div>
      </div>
    </PanelShell>
  );
}

// ---------------------------------------------------------------- Theme
function FontOption({ pair, active, onClick }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={cx('flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors', active ? 'border-ink bg-ink/[0.03] ring-1 ring-ink' : 'border-ink/15 hover:border-ink/35')}>
      <span className="w-10 shrink-0 text-[26px] leading-none text-ink" style={{ fontFamily: pair.heading, fontWeight: pair.weight, letterSpacing: pair.tracking }}>Aa</span>
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-ink">{pair.label}</span>
        <span className="block truncate text-[11.5px] text-ink-600">{pair.note}</span>
      </span>
      {active && <LuCheck aria-hidden="true" className="ml-auto h-4 w-4 shrink-0 text-ink" />}
    </button>
  );
}

function FontLoader({ id }) {
  useThemeFonts(id);
  return null;
}

export function ThemePanel({ onClose }) {
  const { project, actions } = useEditor();
  const t = project.theme;
  const set = (patch, key) => actions.theme(patch, key);
  const tokens = useMemo(() => buildTokens(t), [t]);
  return (
    <PanelShell title="Theme" subtitle="Applies to every section" onClose={onClose}>
      {Object.keys(FONT_PAIRS).map((id) => <FontLoader key={id} id={id} />)}
      <div className="space-y-6 px-4 py-4">
        {/* live mini preview */}
        <div className="overflow-hidden rounded-xl border border-ink/10" style={{ background: tokens.default.bg }}>
          <div className="px-4 pb-4 pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: tokens.default.accentText }}>Preview</p>
            <p className="mt-1 text-[22px] leading-tight" style={{ color: tokens.default.text, fontFamily: FONT_PAIRS[t.fonts]?.heading, fontWeight: FONT_PAIRS[t.fonts]?.weight, letterSpacing: FONT_PAIRS[t.fonts]?.tracking }}>Work worth showing.</p>
            <p className="mt-1 text-[12.5px]" style={{ color: tokens.default.muted, fontFamily: FONT_PAIRS[t.fonts]?.body }}>Body text stays comfortably readable.</p>
            <span className="mt-3 inline-block px-3 py-1.5 text-[12px] font-medium" style={{ background: tokens.default.accent, color: tokens.default.accentFg, borderRadius: t.buttons === 'pill' ? 999 : { none: 0, small: 5, medium: 9, large: 12 }[t.radius] }}>Primary button</span>
          </div>
          <div className="flex h-2">
            {['default', 'muted', 'dark', 'accent'].map((k) => <span key={k} className="flex-1" style={{ background: tokens[k].bg }} />)}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="field-label">Mode</p>
            <Segmented value={t.mode} onChange={(v) => set({ mode: v })} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} label="Mode" />
          </div>
          <div>
            <p className="field-label">Neutrals</p>
            <Segmented value={t.neutral} onChange={(v) => set({ neutral: v })} options={[{ value: 'cool', label: 'Cool' }, { value: 'warm', label: 'Warm' }]} label="Neutrals" />
          </div>
        </div>

        <div>
          <p className="field-label">Accent colour</p>
          <div className="grid grid-cols-5 gap-2">
            {Object.entries(ACCENTS).map(([id, a]) => (
              <button key={id} onClick={() => set({ accent: id })} aria-pressed={t.accent === id} title={a.label} className="group flex flex-col items-center gap-1">
                <span className={cx('flex h-9 w-full items-center justify-center rounded-lg border transition-transform group-hover:scale-[1.04]', t.accent === id ? 'border-ink ring-2 ring-ink ring-offset-2' : 'border-black/10')} style={{ background: accentSwatch(id, t.mode) }}>
                  {t.accent === id && <LuCheck aria-hidden="true" className="h-4 w-4" style={{ color: tokens.default.accentFg }} />}
                </span>
                <span className="text-[10.5px] text-ink-600">{a.label}</span>
              </button>
            ))}
          </div>
          <CustomAccent theme={t} set={set} />
        </div>

        <div>
          <p className="field-label">Typography</p>
          <div className="space-y-1.5">
            {Object.entries(FONT_PAIRS).map(([id, pair]) => <FontOption key={id} pair={pair} active={t.fonts === id} onClick={() => set({ fonts: id })} />)}
          </div>
        </div>

        <div>
          <p className="field-label">Corners</p>
          <Segmented value={t.radius} onChange={(v) => set({ radius: v })} options={[{ value: 'none', label: 'Square' }, { value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }]} label="Corners" size="sm" />
        </div>
        <div>
          <p className="field-label">Buttons</p>
          <Segmented value={t.buttons} onChange={(v) => set({ buttons: v })} options={[{ value: 'match', label: 'Match corners' }, { value: 'pill', label: 'Pill' }]} label="Buttons" />
        </div>
        <div>
          <p className="field-label">Content width</p>
          <Segmented value={t.width} onChange={(v) => set({ width: v })} options={[{ value: 'narrow', label: 'Narrow' }, { value: 'normal', label: 'Normal' }, { value: 'wide', label: 'Wide' }]} label="Content width" />
        </div>
        <div>
          <p className="field-label">Motion</p>
          <Segmented value={t.motion || 'subtle'} onChange={(v) => set({ motion: v })} options={[{ value: 'none', label: 'None' }, { value: 'subtle', label: 'Subtle' }, { value: 'expressive', label: 'Expressive' }]} label="Motion" />
          <p className="field-hint">Sections ease in as visitors scroll. Visitors who prefer reduced motion never see it. Try it in Preview.</p>
        </div>

        <div className="flex gap-2.5 rounded-lg bg-paper-100 p-3 text-[12px] leading-relaxed text-ink-700">
          <LuShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          Every colour combination here is checked against WCAG AA contrast (4.5:1) — body text, muted text, links and buttons, on every background style.
        </div>
      </div>
    </PanelShell>
  );
}

function CustomAccent({ theme, set }) {
  const active = theme.accent === 'custom';
  const [text, setText] = useState(theme.customAccent || '#2f6f4f');
  const derived = deriveAccent(theme.customAccent);
  const commit = (v) => {
    const hex = normalizeHex(v);
    if (hex) set({ accent: 'custom', customAccent: hex }, 'customAccent');
  };
  const adjusted = active && normalizeHex(theme.customAccent) !== derived.solid;
  return (
    <div className={cx('mt-3 rounded-lg border p-2.5 transition-colors', active ? 'border-ink ring-1 ring-ink' : 'border-ink/15')}>
      <div className="flex items-center gap-2">
        <label className="relative h-8 w-8 shrink-0 cursor-pointer overflow-hidden rounded-md border border-black/10" style={{ background: theme.customAccent }} title="Pick any colour">
          <input type="color" value={normalizeHex(theme.customAccent) || '#2f6f4f'} onChange={(e) => { setText(e.target.value); commit(e.target.value); }} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label="Custom accent colour" />
        </label>
        <input
          className="input h-8 font-mono text-[12px] uppercase"
          value={text}
          maxLength={7}
          onChange={(e) => {
            setText(e.target.value);
            if (normalizeHex(e.target.value)?.length === 7) commit(e.target.value);
          }}
          onBlur={() => setText(normalizeHex(text) || theme.customAccent)}
          aria-label="Custom accent hex code"
        />
        <button onClick={() => commit(text)} className={cx('btn btn-sm h-8 shrink-0', active ? 'btn-primary' : 'btn-secondary')}>{active ? 'In use' : 'Use'}</button>
      </div>
      <p className="mt-2 text-[11.5px] leading-snug text-ink-600">
        Any brand colour works. {adjusted ? 'It’s been fine-tuned slightly so text on it stays readable.' : 'Text shades are tuned automatically for contrast.'}
      </p>
      {active && (
        <div className="mt-2 flex gap-1.5" aria-hidden="true">
          {[derived.solid, derived.onLight, derived.onDark].map((c, i) => (
            <span key={i} className="h-3 flex-1 rounded-sm ring-1 ring-black/10" style={{ background: c }} title={['Buttons', 'Text on light', 'Text on dark'][i]} />
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Settings
function Counter({ value = '', max }) {
  const n = value.length;
  return <span className={cx('font-mono text-[11px]', n > max ? 'text-red-700' : 'text-ink-500')}>{n}/{max}</span>;
}

export function SettingsPanel({ onClose }) {
  const { project, actions } = useEditor();
  const s = project.settings;
  const set = (patch, key) => actions.settings(patch, key);
  return (
    <PanelShell title="Site settings" subtitle="Navigation, footer, search & sharing" onClose={onClose}>
      <div className="space-y-7 px-4 py-4">
        <section className="space-y-3">
          <p className="eyebrow">General</p>
          <div>
            <label className="field-label" htmlFor="sitename">Site name</label>
            <input id="sitename" className="input" value={s.siteName} placeholder="Defaults to the name in your Profile" onChange={(e) => set({ siteName: e.target.value }, 'siteName')} />
            <p className="field-hint">Shown in the navigation and footer.</p>
          </div>
          <div>
            <label className="field-label" htmlFor="lang">Language code</label>
            <input id="lang" className="input font-mono" value={s.lang} placeholder="en" onChange={(e) => set({ lang: e.target.value.slice(0, 10) }, 'lang')} />
            <p className="field-hint">Helps screen readers pronounce your content (e.g. en, pt, de, fr).</p>
          </div>
        </section>

        <section className="space-y-3 border-t border-ink/10 pt-6">
          <p className="eyebrow">Navigation</p>
          <Toggle checked={s.nav.show} onChange={(v) => set({ nav: { show: v } })} label="Show top navigation" hint="Links come from sections with “Show in navigation” turned on." />
          {s.nav.show && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="field-label" htmlFor="navcta">Button text</label>
                <input id="navcta" className="input" value={s.nav.ctaLabel} placeholder="Optional" onChange={(e) => set({ nav: { ctaLabel: e.target.value } }, 'navcta')} />
              </div>
              <div>
                <label className="field-label" htmlFor="navhref">Button link</label>
                <input id="navhref" className="input" value={s.nav.ctaHref} placeholder="#contact" onChange={(e) => set({ nav: { ctaHref: e.target.value } }, 'navhref')} />
              </div>
            </div>
          )}
        </section>

        <section className="space-y-3 border-t border-ink/10 pt-6">
          <p className="eyebrow">Footer</p>
          <Toggle checked={s.footer.show} onChange={(v) => set({ footer: { show: v } })} label="Show footer" />
          {s.footer.show && (
            <>
              <div>
                <label className="field-label" htmlFor="foottext">Footer note</label>
                <input id="foottext" className="input" value={s.footer.text} placeholder="e.g. Built in Lisbon" onChange={(e) => set({ footer: { text: e.target.value } }, 'foottext')} />
              </div>
              <Toggle checked={s.footer.credit} onChange={(v) => set({ footer: { credit: v } })} label="“Made with BuildIt” credit" hint="Optional — turn it off any time." />
            </>
          )}
        </section>

        <section className="space-y-3 border-t border-ink/10 pt-6">
          <p className="eyebrow">Search & social previews</p>
          <div>
            <div className="flex items-baseline justify-between"><label className="field-label" htmlFor="seotitle">Page title</label><Counter value={s.seo.title} max={60} /></div>
            <input id="seotitle" className="input" value={s.seo.title} placeholder="e.g. Lena Vogt — Product Designer, Berlin" onChange={(e) => set({ seo: { title: e.target.value } }, 'seotitle')} />
          </div>
          <div>
            <div className="flex items-baseline justify-between"><label className="field-label" htmlFor="seodesc">Description</label><Counter value={s.seo.description} max={155} /></div>
            <textarea id="seodesc" rows={3} className="input resize-none" value={s.seo.description} placeholder="One or two sentences about who you are and what you do." onChange={(e) => set({ seo: { description: e.target.value } }, 'seodesc')} />
          </div>
          {/* Google-style preview */}
          <div className="rounded-lg border border-ink/10 bg-white p-3">
            <p className="text-[11px] text-ink-600">yourname.com</p>
            <p className="truncate text-[15px] leading-snug text-[#1a0dab]">{s.seo.title || s.siteName || 'Your page title'}</p>
            <p className="line-clamp-2 text-[12.5px] leading-snug text-[#4d5156]">{s.seo.description || 'Add a description so search engines and link previews show something useful.'}</p>
          </div>
          <div>
            <label className="field-label" htmlFor="ogimg">Social share image URL</label>
            <input id="ogimg" className="input" value={s.seo.image} placeholder="https://…/preview.jpg (1200×630)" onChange={(e) => set({ seo: { image: e.target.value } }, 'ogimg')} />
            <p className="field-hint">Shown when your link is shared on LinkedIn, Slack, iMessage…</p>
          </div>
          <div>
            <label className="field-label" htmlFor="fav">Favicon</label>
            <input id="fav" className="input" value={s.seo.favicon} placeholder="An emoji like ✦ or an image URL" onChange={(e) => set({ seo: { favicon: e.target.value } }, 'fav')} />
          </div>
        </section>

        <section className="space-y-3 border-t border-ink/10 pt-6">
          <p className="eyebrow">Advanced</p>
          <div>
            <label className="field-label" htmlFor="head">Custom &lt;head&gt; code</label>
            <textarea id="head" rows={4} className="input resize-y font-mono text-[12px]" value={s.customHead} placeholder={'<!-- e.g. Plausible or Google Analytics snippet -->'} onChange={(e) => set({ customHead: e.target.value }, 'customHead')} spellCheck={false} />
            <p className="field-hint">Added to the exported HTML only — for analytics or site verification. Only paste code you trust.</p>
          </div>
        </section>
      </div>
    </PanelShell>
  );
}

// ---------------------------------------------------------------- Checklist
export function ChecklistPanel({ onClose, openPanel }) {
  const { project, actions } = useEditor();
  const { checks } = useMemo(() => analyse(project), [project]);
  const icon = { error: LuCircleAlert, warn: LuCircleAlert, info: LuInfo };
  const tone = { error: 'text-red-700', warn: 'text-amber-700', info: 'text-ink-500' };
  const problems = checks.filter((c) => c.level !== 'info');
  return (
    <PanelShell title="Launch checklist" subtitle={problems.length ? `${problems.length} thing${problems.length > 1 ? 's' : ''} to review before publishing` : 'Ready to publish'} onClose={onClose}>
      <div className="px-3 py-3">
        {!problems.length && (
          <div className="mb-3 flex items-start gap-3 rounded-lg bg-emerald-50 p-3 text-[13px] text-emerald-900">
            <LuCircleCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Looks good. Export your site or share a link when you’re ready.</span>
          </div>
        )}
        <ul className="space-y-1">
          {checks.map((c) => {
            const Icon = icon[c.level];
            const clickable = c.sectionId || c.fix;
            return (
              <li key={c.id}>
                <div className={cx('flex gap-3 rounded-lg px-2.5 py-2.5', clickable && 'hover:bg-ink/[0.04]')}>
                  <Icon aria-hidden="true" className={cx('mt-0.5 h-4 w-4 shrink-0', tone[c.level])} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium leading-snug text-ink">{c.title}</p>
                    <p className="mt-0.5 text-[12px] leading-snug text-ink-600">{c.detail}</p>
                    <div className="mt-1.5 flex gap-3">
                      {c.sectionId && (
                        <button className="text-[12px] font-semibold text-ink underline underline-offset-2" onClick={() => actions.select(c.sectionId)}>Go to section</button>
                      )}
                      {c.id.startsWith('sample-') && (
                        <button className="text-[12px] font-medium text-ink-700 hover:text-ink" onClick={() => actions.markDone(c.sectionId)}>Mark as reviewed</button>
                      )}
                      {c.fix === 'settings' && <button className="text-[12px] font-semibold text-ink underline underline-offset-2" onClick={() => openPanel('settings')}>Open settings</button>}
                      {c.fix === 'add' && <button className="text-[12px] font-semibold text-ink underline underline-offset-2" onClick={() => openPanel('add')}>Add a section</button>}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </PanelShell>
  );
}
