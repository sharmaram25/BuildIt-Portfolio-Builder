import { useMemo, useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { LuCircleAlert, LuInfo, LuCircleCheck, LuGripVertical, LuPrinter, LuFileText, LuCopy, LuFileDown, LuPlus, LuLightbulb, LuCheck, LuTrash2, LuPencil, LuChevronDown, LuWandSparkles, LuFileJson, LuX } from 'react-icons/lu';
import { useEditor } from '../store/editor';
import { useToast } from '../store/toast';
import { PanelShell } from '../editor/panels';
import { Segmented, Toggle, Menu } from '../ui';
import { normalizeResume, buildResume, draftLetter, letterToText, RESUME_BLOCKS, RESUME_TEMPLATES, RESUME_FONTS, PAPER, resumeToText, resumeToMarkdown, resumeTips } from '../lib/resume';
import { matchKeywords } from '../lib/jobmatch';
import { deriveAccent, normalizeHex } from '../lib/theme';
import { toJsonResume } from '../lib/jsonresume';
import { reviewWriting, fixPatch } from '../lib/writing';
import { placeCaret } from '../ui/InlineText';
import { getDef, createSection } from '../sections/registry';
import { download, slugify, cx, uid } from '../lib/utils';
import { siteName } from '../sections/SiteRenderer';
import { printResume } from '../lib/print';
import { findFit } from './fit';

/** Tiny schematic of each résumé layout so the choice is visual, not a guess. */
function TemplateGlyph({ id }) {
  const bar = (w, extra = '') => <span className={cx('block h-[3px] rounded-full bg-ink/25', extra)} style={{ width: w }} />;
  if (id === 'modern') {
    return (
      <span className="flex h-full gap-1.5 p-2">
        <span className="flex w-[34%] flex-col gap-1 border-r border-ink/10 pr-1.5">{bar('80%', 'bg-flame/70')}{bar('60%')}{bar('70%')}{bar('50%')}</span>
        <span className="flex flex-1 flex-col gap-1">{bar('70%', '!bg-ink/60 h-[5px]')}{bar('90%')}{bar('85%')}{bar('60%')}{bar('90%')}</span>
      </span>
    );
  }
  if (id === 'executive') {
    return (
      <span className="flex h-full flex-col">
        <span className="flex h-[38%] items-center bg-ink/70 px-2"><span className="block h-[5px] w-1/2 rounded-full bg-white/80" /></span>
        <span className="flex flex-1 flex-col gap-1 p-2">{bar('90%')}{bar('75%')}{bar('85%')}</span>
      </span>
    );
  }
  if (id === 'sidebar') {
    return (
      <span className="flex h-full">
        <span className="flex w-[36%] flex-col gap-1 bg-flame/15 p-2">{bar('85%', '!bg-ink/60 h-[5px]')}{bar('60%', 'bg-flame/70')}{bar('70%')}{bar('55%')}</span>
        <span className="flex flex-1 flex-col gap-1 p-2">{bar('50%', '!bg-ink/50')}{bar('90%')}{bar('85%')}{bar('60%')}{bar('90%')}</span>
      </span>
    );
  }
  if (id === 'timeline') {
    return (
      <span className="flex h-full flex-col gap-1 p-2">
        {bar('55%', '!bg-ink/60 h-[5px]')}
        <span className="block h-[2px] w-full bg-flame/60" />
        {[0, 1, 2].map((i) => (
          <span key={i} className="mt-0.5 flex items-center gap-1.5">
            <span className="block h-[3px] w-[18%] rounded-full bg-ink/20" />
            <span className="block h-1.5 w-1.5 shrink-0 rounded-full bg-flame/70" />
            <span className="block h-[3px] flex-1 rounded-full bg-ink/25" />
          </span>
        ))}
      </span>
    );
  }
  if (id === 'minimal') {
    return (
      <span className="flex h-full flex-col gap-1 p-2.5">
        {bar('60%', '!bg-ink/40 h-[6px]')}
        {bar('35%')}
        {[0, 1].map((i) => (
          <span key={i} className="mt-1.5 flex gap-2">
            <span className="block h-[3px] w-[16%] rounded-full bg-flame/60" />
            <span className="flex flex-1 flex-col gap-1">{bar('90%')}{bar('70%')}</span>
          </span>
        ))}
      </span>
    );
  }
  if (id === 'elegant') {
    return (
      <span className="flex h-full flex-col items-center gap-1 p-2">
        {bar('50%', '!bg-ink/50 h-[5px]')}
        {bar('30%', 'bg-flame/60')}
        <span className="mt-1 flex w-full items-center gap-1"><span className="h-px flex-1 bg-ink/20" /><span className="block h-[3px] w-1/4 rounded-full bg-ink/40" /><span className="h-px flex-1 bg-ink/20" /></span>
        {bar('90%')}{bar('80%')}
      </span>
    );
  }
  return (
    <span className={cx('flex h-full flex-col gap-1 p-2', id === 'classic' && 'items-center')}>
      {bar('55%', '!bg-ink/60 h-[5px]')}
      {bar('40%', id === 'classic' ? 'bg-flame/70' : '')}
      <span className="mt-1 block h-px w-full bg-ink/15" />
      {bar('90%')}{bar('80%')}{bar('85%')}
    </span>
  );
}

// ---------------------------------------------------------------- versions
function VersionBar({ cfg }) {
  const { project, actions } = useEditor();
  const toast = useToast();
  const [naming, setNaming] = useState(null); // 'new' | 'rename'
  const [name, setName] = useState('');
  const versions = project.resumeVersions || [];

  const submit = (e) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return setNaming(null);
    if (naming === 'new') {
      actions.resumeNew(n);
      toast.success(`Created “${n}” — tailor it without touching your other versions`);
    } else actions.resume({ name: n });
    setNaming(null);
  };

  if (naming) {
    return (
      <form onSubmit={submit} className="flex gap-1.5">
        <input autoFocus className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={naming === 'new' ? 'e.g. Acme — Senior Designer' : 'Version name'} maxLength={50} aria-label="Version name" />
        <button type="submit" className="btn btn-sm btn-primary h-[34px]">{naming === 'new' ? 'Create' : 'Save'}</button>
        <button type="button" onClick={() => setNaming(null)} className="icon-btn h-[34px]" aria-label="Cancel"><LuX className="h-4 w-4" /></button>
      </form>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <Menu
        align="left"
        width="w-[268px]"
        trigger={({ toggle }) => (
          <button onClick={toggle} className="flex h-[34px] min-w-0 flex-1 items-center gap-2 rounded-md border border-ink/15 bg-white px-2.5 text-left text-[13px] hover:border-ink/30" aria-label="Choose résumé version">
            <span className="min-w-0 flex-1 truncate font-medium text-ink">{cfg.name}</span>
            <span className="shrink-0 text-[11.5px] text-ink-600">{versions.length + 1} version{versions.length ? 's' : ''}</span>
            <LuChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-500" />
          </button>
        )}
        items={[
          ...versions.map((v) => ({ label: v.name, icon: LuFileText, onClick: () => actions.resumeSwitch(v.id) })),
          versions.length ? { divider: true } : null,
          { label: 'New version from this one', icon: LuPlus, onClick: () => { setName(''); setNaming('new'); } },
          { label: 'Rename this version', icon: LuPencil, onClick: () => { setName(cfg.name); setNaming('rename'); } },
          versions.length ? { label: 'Delete this version', icon: LuTrash2, danger: true, onClick: () => { actions.resumeDelete(); toast.info(`Deleted “${cfg.name}”`, { action: { label: 'Undo', onClick: actions.undo } }); } } : null,
        ]}
      />
      <button onClick={() => { setName(''); setNaming('new'); }} className="icon-btn h-[34px] w-[34px] border border-ink/15" title="New version for a specific application" aria-label="New résumé version"><LuPlus className="h-4 w-4" /></button>
    </div>
  );
}

// ---------------------------------------------------------------- design tab
function DesignTab({ cfg, pages, model }) {
  const { project, actions } = useEditor();
  const toast = useToast();
  const set = (patch, key) => actions.resume(patch, key);
  const present = new Set(model.blocks.map((b) => b.key));

  const onDragEnd = ({ source, destination }) => {
    if (!destination || source.index === destination.index) return;
    const order = [...cfg.order];
    const [m] = order.splice(source.index, 1);
    order.splice(destination.index, 0, m);
    set({ order });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="field-label">Design</p>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(RESUME_TEMPLATES).map(([id, t]) => (
            <button key={id} onClick={() => set({ template: id })} aria-pressed={cfg.template === id} title={t.note} className="group text-left">
              <span className={cx('block aspect-[4/3] overflow-hidden rounded-lg border bg-white transition-colors', cfg.template === id ? 'border-ink ring-1 ring-ink' : 'border-ink/15 group-hover:border-ink/35')}>
                <TemplateGlyph id={id} />
              </span>
              <span className="mt-1 flex items-center gap-1 text-[12px] font-medium text-ink">{cfg.template === id && <LuCheck className="h-3 w-3" />}{t.label}</span>
            </button>
          ))}
        </div>
        <p className="field-hint">{RESUME_TEMPLATES[cfg.template]?.note}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="field-label">Paper</p>
          <Segmented value={cfg.paper} onChange={(v) => set({ paper: v })} options={Object.entries(PAPER).map(([value, p]) => ({ value, label: p.label }))} size="sm" label="Paper size" />
        </div>
        <div>
          <label className="field-label" htmlFor="rfont">Font</label>
          <select id="rfont" value={cfg.font} onChange={(e) => set({ font: e.target.value })} className="input h-[30px] py-1">
            {Object.entries(RESUME_FONTS).map(([id, f]) => <option key={id} value={id}>{f.label}</option>)}
          </select>
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <p className="field-label">Fit</p>
          <span className={cx('font-mono text-[11px]', pages > 2 ? 'text-red-700' : 'text-ink-600')}>{pages} page{pages > 1 ? 's' : ''}</span>
        </div>
        <Segmented value={cfg.density} onChange={(v) => set({ density: v })} options={[{ value: 'compact', label: 'Compact' }, { value: 'normal', label: 'Normal' }, { value: 'relaxed', label: 'Relaxed' }]} size="sm" label="Density" />
        <div className="mt-3 flex items-center gap-3">
          <span className="text-[12px] text-ink-700">Text size</span>
          <input type="range" min={85} max={115} step={1} value={cfg.scale} onChange={(e) => set({ scale: Number(e.target.value) }, 'scale')} className="flex-1 accent-ink" aria-label="Text size" />
          <span className="w-10 text-right font-mono text-[11.5px] text-ink-700">{cfg.scale}%</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          {[1, 2].map((n) => (
            <button
              key={n}
              className={cx('btn btn-sm', pages > n ? 'btn-primary' : 'btn-secondary')}
              onClick={() => {
                const r = findFit(project, n);
                if (!r) return;
                set(r.patch);
                const changed = [r.patch.density === 'compact' && 'compact spacing', r.patch.scale < 100 && `${r.patch.scale}% text`, r.patch.margin === 'narrow' && 'narrow margins', r.patch.maxProjects < (cfg.maxProjects || 99) && `${r.patch.maxProjects} project${r.patch.maxProjects > 1 ? 's' : ''}`].filter(Boolean);
                if (r.fits) toast.success(changed.length ? `Fits on ${n} page${n > 1 ? 's' : ''} with ${changed.join(', ')}` : `Already fits on ${n} page${n > 1 ? 's' : ''} at full size`);
                else toast.info(`Still ${r.pages} pages at the tightest settings — hide a few entries (hover one and click the eye) or shorten bullets.`);
              }}
              title={`Adjust spacing, text size, margins and projects until it fits on ${n} page${n > 1 ? 's' : ''}`}
            >
              Fit to {n} page{n > 1 ? 's' : ''}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="field-label">Margins</p>
        <Segmented value={cfg.margin || 'normal'} onChange={(v) => set({ margin: v })} options={[{ value: 'narrow', label: 'Narrow' }, { value: 'normal', label: 'Normal' }, { value: 'wide', label: 'Wide' }]} size="sm" label="Margins" />
      </div>

      <HiddenEntries cfg={cfg} />

      {cfg.template !== 'compact' && (
        <div className="space-y-3">
          <Toggle checked={cfg.accent} onChange={(v) => set({ accent: v })} label="Use accent colour" hint={cfg.accentColor ? 'Using a résumé-only colour.' : 'Taken from your website theme.'} />
          {cfg.accent && <ResumeAccent cfg={cfg} set={set} />}
          <Toggle checked={cfg.showPhoto} onChange={(v) => set({ showPhoto: v })} label="Show photo" hint="Uses the photo from your Profile section." />
          <Toggle checked={!!cfg.qr} onChange={(v) => set({ qr: v })} label="QR code to your portfolio" hint="Lets people reading a printed copy open your website with their phone." />
          {cfg.qr && !/^https?:\/\/\S+\.\S+/.test(cfg.website || '') && (
            <div>
              <label className="field-label" htmlFor="qrurl">Portfolio URL for the QR code</label>
              <input id="qrurl" className="input" value={cfg.website} placeholder="https://yourname.com" onChange={(e) => set({ website: e.target.value }, 'website')} />
              <p className="field-hint !text-amber-800">Add the full address of your published site to show the code.</p>
            </div>
          )}
        </div>
      )}

      <div className="border-t border-ink/10 pt-5">
        <p className="eyebrow">Sections</p>
        <p className="mb-2 mt-1 text-[11.5px] text-ink-600">Drag to reorder, rename headings, switch sections on or off. Sections hidden on your website can still appear here.</p>
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="resume-order">
            {(prov) => (
              <ol ref={prov.innerRef} {...prov.droppableProps} className="space-y-1">
                {cfg.order.map((key, i) => {
                  const def = RESUME_BLOCKS[key];
                  const b = cfg.blocks[key];
                  const missing = b.include && !present.has(key);
                  return (
                    <Draggable key={key} draggableId={`r-${key}`} index={i}>
                      {(p, snap) => (
                        <li ref={p.innerRef} {...p.draggableProps} className={cx('rounded-lg border bg-white', snap.isDragging ? 'border-ink/20 shadow-pop' : 'border-ink/10')}>
                          <div className="flex items-center gap-1 pr-2">
                            <span {...p.dragHandleProps} className="flex h-9 w-6 cursor-grab items-center justify-center text-ink-400 hover:text-ink-700" aria-label={`Reorder ${def.label}`}><LuGripVertical className="h-4 w-4" /></span>
                            <input
                              className={cx('min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-1 text-[13px] font-medium hover:border-ink/15 focus:border-ink/30 focus:outline-none', b.include ? 'text-ink' : 'text-ink-500')}
                              value={b.title}
                              placeholder={def.defaultTitle}
                              onChange={(e) => set({ blocks: { [key]: { title: e.target.value } } }, `title-${key}`)}
                              aria-label={`${def.label} heading`}
                            />
                            <button
                              role="switch"
                              aria-checked={b.include}
                              aria-label={`Include ${def.label}`}
                              onClick={() => set({ blocks: { [key]: { include: !b.include } } })}
                              className={cx('relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors', b.include ? 'bg-ink' : 'bg-ink/20')}
                            >
                              <span className={cx('inline-block h-3 w-3 rounded-full bg-white shadow transition-transform', b.include ? 'translate-x-[14px]' : 'translate-x-0.5')} />
                            </button>
                          </div>
                          {missing && def.source && <MissingSource source={def.source} />}
                          {key === 'projects' && b.include && present.has('projects') && (
                            <div className="flex items-center justify-between border-t border-ink/10 px-2.5 py-1.5 text-[11.5px] text-ink-600">
                              Show up to
                              <select value={cfg.maxProjects} onChange={(e) => set({ maxProjects: Number(e.target.value) })} className="rounded border border-ink/15 bg-white px-1 py-0.5 text-[11.5px] text-ink" aria-label="Maximum projects">
                                {[1, 2, 3, 4, 5, 6, 99].map((n) => <option key={n} value={n}>{n === 99 ? 'All' : n}</option>)}
                              </select>
                            </div>
                          )}
                        </li>
                      )}
                    </Draggable>
                  );
                })}
                {prov.placeholder}
              </ol>
            )}
          </Droppable>
        </DragDropContext>
      </div>
    </div>
  );
}

function HiddenEntries({ cfg }) {
  const { actions } = useEditor();
  const count = Object.values(cfg.hiddenItems || {}).filter(Boolean).length;
  return (
    <div className="rounded-lg border border-ink/10 bg-paper-50 p-3 text-[12px] leading-snug text-ink-700">
      <p>
        <span className="font-semibold text-ink">Tip:</span> hover any entry on the page and click the eye to hide it from <em>this version only</em>. It stays on your website and in other versions.
      </p>
      {count > 0 && (
        <p className="mt-2 flex items-center justify-between gap-2">
          <span>{count} entr{count === 1 ? 'y' : 'ies'} hidden here</span>
          <button className="font-semibold text-ink underline underline-offset-2" onClick={() => actions.resume({ hiddenItems: {} })}>Show all</button>
        </p>
      )}
    </div>
  );
}

function ResumeAccent({ cfg, set }) {
  const custom = !!cfg.accentColor;
  const value = normalizeHex(cfg.accentColor) || '#1d4ed8';
  return (
    <div className="flex items-center gap-2 pl-0.5">
      <Segmented
        value={custom ? 'custom' : 'site'}
        onChange={(v) => set({ accentColor: v === 'custom' ? value : '' })}
        options={[{ value: 'site', label: 'Website colour' }, { value: 'custom', label: 'Custom' }]}
        size="sm"
        label="Résumé accent source"
      />
      {custom && (
        <label className="relative h-7 w-9 shrink-0 cursor-pointer overflow-hidden rounded-md border border-black/10" style={{ background: deriveAccent(value).onLight }} title="Pick a résumé accent">
          <input type="color" value={value} onChange={(e) => set({ accentColor: e.target.value }, 'raccent')} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label="Résumé accent colour" />
        </label>
      )}
    </div>
  );
}

function MissingSource({ source }) {
  const { actions } = useEditor();
  const add = (hidden) => actions.insert({ ...createSection(source), hidden });
  return (
    <div className="border-t border-ink/10 px-2.5 py-1.5 text-[11.5px] text-ink-600">
      No {getDef(source).label} content yet.{' '}
      <button className="font-semibold text-ink hover:underline" onClick={() => add(true)}>Add for résumé only</button>
      {' · '}
      <button className="font-semibold text-ink hover:underline" onClick={() => add(false)}>Add to website too</button>
    </div>
  );
}

// ---------------------------------------------------------------- tailor tab
function TailorTab({ cfg, model }) {
  const { project, actions } = useEditor();
  const toast = useToast();
  const set = (patch, key) => actions.resume(patch, key);
  const result = useMemo(() => (cfg.jobDescription.trim().length > 80 ? matchKeywords(cfg.jobDescription, resumeToText(project)) : null), [cfg.jobDescription, project]);

  const addSkill = (term) => {
    const skills = project.sections.find((s) => s.type === 'skills');
    const item = { id: uid(), name: term, group: '', level: 70 };
    if (skills) actions.data(skills.id, { items: [...(skills.data.items || []), item] });
    else actions.insert({ ...createSection('skills', { title: 'Skills', items: [item] }), hidden: true });
    toast.success(`Added “${term}” to your skills — only add skills you genuinely have`);
  };

  const tone = !result ? '' : result.score >= 70 ? 'text-emerald-800' : result.score >= 45 ? 'text-amber-800' : 'text-red-700';

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div>
          <label className="field-label" htmlFor="rheadline">Headline for this version</label>
          <input id="rheadline" className="input" value={cfg.headline} placeholder={model.header.headline || 'e.g. Senior Product Designer'} onChange={(e) => set({ headline: e.target.value }, 'headline')} />
        </div>
        <div>
          <label className="field-label" htmlFor="rsummary">Summary for this version</label>
          <textarea id="rsummary" rows={4} className="input resize-y leading-relaxed" value={cfg.summary} placeholder="Leave empty to use your Profile bio or About text." onChange={(e) => set({ summary: e.target.value }, 'summary')} />
          <p className="field-hint">Speak to the role you’re applying for. Your website isn’t affected.</p>
        </div>
        <div>
          <label className="field-label" htmlFor="rweb">Portfolio URL</label>
          <input id="rweb" className="input" value={cfg.website} placeholder="https://yourname.com" onChange={(e) => set({ website: e.target.value }, 'website')} />
        </div>
      </div>

      <div className="border-t border-ink/10 pt-5">
        <p className="eyebrow">Job posting match</p>
        <label className="field-label mt-2" htmlFor="jd">Paste the job description</label>
        <textarea id="jd" rows={6} className="input resize-y text-[12.5px] leading-relaxed" value={cfg.jobDescription} onChange={(e) => set({ jobDescription: e.target.value }, 'jd')} placeholder="Copy the full posting from the job site and paste it here." />
        <p className="field-hint">Checked on your device. Nothing is sent anywhere.</p>

        {result && (
          <div className="mt-4 rounded-lg border border-ink/10 bg-white p-3">
            <div className="flex items-baseline justify-between">
              <p className="text-[13px] font-semibold text-ink">Keyword coverage</p>
              <p className={cx('font-mono text-[18px] font-medium', tone)}>{result.score}%</p>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.score} aria-label="Keyword coverage">
              <div className="h-full rounded-full bg-ink" style={{ width: `${result.score}%` }} />
            </div>
            {result.missing.length > 0 && (
              <>
                <p className="mt-4 text-[12px] font-medium text-ink-700">Not on your résumé ({result.missing.length})</p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {result.missing.map((k) => (
                    <li key={k.term}>
                      <button onClick={() => addSkill(k.display)} className="inline-flex items-center gap-1 rounded-full border border-dashed border-ink/30 px-2 py-0.5 text-[12px] text-ink-800 hover:border-ink hover:bg-paper-50" title="Add to skills">
                        <LuPlus className="h-3 w-3" /> {k.display}
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[11.5px] leading-snug text-ink-600">Where it’s true, work these words into your experience bullets — that reads better than a long skills list.</p>
              </>
            )}
            {result.matched.length > 0 && (
              <>
                <p className="mt-4 text-[12px] font-medium text-ink-700">Already covered ({result.matched.length})</p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {result.matched.map((k) => (
                    <li key={k.term} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[12px] text-emerald-900 ring-1 ring-emerald-200">
                      <LuCheck className="h-3 w-3" /> {k.display}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
        {!result && cfg.jobDescription.trim().length > 0 && <p className="mt-3 text-[12px] text-ink-600">Paste a little more of the posting to analyse it.</p>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- review tab
/** Scroll to a line on the résumé paper and put the cursor in it. */
function showLine(issue) {
  const els = Array.from(document.querySelectorAll('.resume-paper .resume-editable'));
  const el = els.find((e) => e.textContent.trim() === issue.quote.trim()) || els.find((e) => e.textContent.includes(issue.quote.slice(0, 30)));
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  placeCaret(el, true);
  el.animate?.([{ backgroundColor: 'rgba(194,65,12,0.25)' }, { backgroundColor: 'transparent' }], { duration: 1400 });
}

function ReviewTab() {
  const { project, actions } = useEditor();
  const { issues, bullets, withNumbers, score } = useMemo(() => reviewWriting(project), [project]);
  const warn = issues.filter((i) => i.level === 'warn');
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-ink/10 bg-white p-3">
        <div className="flex items-baseline justify-between">
          <p className="text-[13px] font-semibold text-ink">Measurable results</p>
          <p className="font-mono text-[13px] text-ink-700">{bullets ? `${withNumbers}/${bullets}` : '—'}</p>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score ?? 0} aria-label="Lines with a measurable result">
          <div className={cx('h-full rounded-full transition-[width] duration-500', (score ?? 0) >= 50 ? 'bg-emerald-700' : 'bg-amber-600')} style={{ width: `${score ?? 0}%` }} />
        </div>
        <p className="mt-2 text-[11.5px] leading-snug text-ink-600">Experience lines that include a number — people, %, money, time. Recruiters skim for these first.</p>
      </div>

      {!issues.length ? (
        <div className="flex gap-2.5 rounded-lg bg-emerald-50 p-3 text-[12.5px] text-emerald-900 ring-1 ring-emerald-200">
          <LuCircleCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          {bullets ? 'No common writing problems found. Nicely done.' : 'Add experience with a few bullet points and it will be reviewed here.'}
        </div>
      ) : (
        <div>
          <p className="eyebrow">{warn.length ? `${warn.length} to fix · ${issues.length - warn.length} to consider` : `${issues.length} to consider`}</p>
          <ul className="mt-2 space-y-1.5">
            {issues.map((i) => (
              <li key={i.id} className="rounded-lg border border-ink/10 bg-white p-2.5">
                <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
                  {i.level === 'warn' ? <LuCircleAlert aria-hidden="true" className="h-3.5 w-3.5 text-amber-700" /> : <LuInfo aria-hidden="true" className="h-3.5 w-3.5 text-ink-500" />}
                  {i.title}
                </p>
                <p className="mt-1 text-[12px] leading-snug text-ink-700">{i.detail}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {i.fix && fixPatch(project, i) && (
                    <button
                      className="inline-flex items-center gap-1 rounded-md bg-ink px-2 py-1 text-[11.5px] font-semibold text-paper-50 hover:bg-ink-800"
                      onClick={() => {
                        const p = fixPatch(project, i);
                        actions.item(p.sectionId, 'items', p.itemId, { description: p.description });
                      }}
                    >
                      <LuWandSparkles className="h-3 w-3" /> {i.fix.label}
                    </button>
                  )}
                  {i.quote ? (
                    <button className="text-[11.5px] font-semibold text-ink underline underline-offset-2" onClick={() => showLine(i)}>Show me</button>
                  ) : (
                    i.sectionId && <button className="text-[11.5px] font-semibold text-ink underline underline-offset-2" onClick={() => actions.select(i.sectionId)}>Edit this section</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-[11.5px] leading-snug text-ink-600">These are guidelines, not rules. Checked on your device; nothing is sent anywhere.</p>
    </div>
  );
}

// ---------------------------------------------------------------- cover letter tab
function LetterTab({ cfg, fileBase }) {
  const { project, actions } = useEditor();
  const toast = useToast();
  const L = cfg.letter;
  const set = (patch, key) => actions.resume({ letter: patch }, `letter-${key}`);
  const draft = useMemo(() => draftLetter(project), [project]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="field-label" htmlFor="lrole">Role</label>
          <input id="lrole" className="input" value={L.role} onChange={(e) => set({ role: e.target.value }, 'role')} placeholder="Product Designer" />
        </div>
        <div>
          <label className="field-label" htmlFor="lco">Company</label>
          <input id="lco" className="input" value={L.company} onChange={(e) => set({ company: e.target.value }, 'company')} placeholder="Acme Ltd" />
        </div>
      </div>
      <div>
        <label className="field-label" htmlFor="lrec">Addressed to</label>
        <input id="lrec" className="input" value={L.recipient} onChange={(e) => set({ recipient: e.target.value }, 'recipient')} placeholder="Name of the hiring manager, if you know it" />
      </div>
      <div>
        <label className="field-label" htmlFor="laddr">Company address (optional)</label>
        <textarea id="laddr" rows={2} className="input resize-none" value={L.address} onChange={(e) => set({ address: e.target.value }, 'address')} />
      </div>
      <div>
        <label className="field-label" htmlFor="lgreet">Greeting</label>
        <input id="lgreet" className="input" value={L.greeting} onChange={(e) => set({ greeting: e.target.value }, 'greeting')} placeholder={draft.greeting} />
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <label className="field-label" htmlFor="lbody">Letter</label>
          {L.body && <button className="text-[11.5px] text-ink-600 hover:text-ink" onClick={() => set({ body: '' }, 'body')}>Clear</button>}
        </div>
        <textarea id="lbody" rows={12} className="input resize-y leading-relaxed" value={L.body} onChange={(e) => set({ body: e.target.value }, 'body')} placeholder="Write your letter, or start from a draft built from your résumé." />
        {!L.body && (
          <button onClick={() => set({ body: draft.body }, 'body')} className="btn btn-sm btn-secondary mt-2 w-full">
            <LuWandSparkles className="h-3.5 w-3.5" /> Start from a draft of my experience
          </button>
        )}
        <p className="field-hint">The draft uses your own summary, latest role and skills. Replace anything in [brackets] — and make it sound like you.</p>
      </div>
      <div>
        <label className="field-label" htmlFor="lclose">Sign-off</label>
        <input id="lclose" className="input" value={L.closing} onChange={(e) => set({ closing: e.target.value }, 'closing')} />
      </div>
      <div className="grid grid-cols-2 gap-1.5 border-t border-ink/10 pt-4">
        <button
          onClick={() => printResume(project, 'letter').catch(() => toast.error('Couldn’t open the print dialog — try again.'))}
          className="btn btn-sm btn-primary"
        >
          <LuPrinter className="h-3.5 w-3.5" /> Letter PDF
        </button>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(letterToText(project));
              toast.success('Letter copied as plain text');
            } catch {
              download(`${fileBase.replace('-resume', '')}-cover-letter.txt`, letterToText(project));
            }
          }}
          className="btn btn-sm btn-secondary"
        >
          <LuCopy className="h-3.5 w-3.5" /> Copy text
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- panel
export default function ResumePanel({ onClose, pages, doc, setDoc }) {
  const { project } = useEditor();
  const toast = useToast();
  const cfg = normalizeResume(project.resume);
  const model = useMemo(() => buildResume(project), [project]);
  const tips = useMemo(() => resumeTips(project, pages), [project, pages]);
  const [tab, setTabState] = useState(doc === 'letter' ? 'letter' : 'design');
  const fileBase = `${slugify(model.header.name || siteName(project))}-resume`;
  const setTab = (t) => {
    setTabState(t);
    setDoc?.(t === 'letter' ? 'letter' : 'resume');
  };

  const printPdf = () => printResume(project, 'resume').catch(() => toast.error('Couldn’t open the print dialog — try again.'));

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(resumeToText(project));
      toast.success('Plain-text résumé copied — paste it into application forms');
    } catch {
      toast.error('Copy failed. Use “Download .txt” instead.');
    }
  };

  return (
    <PanelShell title="Résumé" subtitle="Same content as your website" onClose={onClose}>
      <div className="space-y-4 border-b border-ink/10 px-4 py-4">
        <VersionBar cfg={cfg} />
        <div className="space-y-1.5">
          <button onClick={printPdf} className="btn btn-md btn-accent w-full"><LuPrinter className="h-4 w-4" /> Download résumé PDF</button>
          <div className="grid grid-cols-4 gap-1.5">
            <button onClick={copyText} className="btn btn-sm btn-secondary px-0" title="Copy as plain text"><LuCopy className="h-3.5 w-3.5" /> Text</button>
            <button onClick={() => download(`${fileBase}.txt`, resumeToText(project))} className="btn btn-sm btn-secondary px-0" title="Download plain text (.txt)"><LuFileText className="h-3.5 w-3.5" /> .txt</button>
            <button onClick={() => download(`${fileBase}.md`, resumeToMarkdown(project), 'text/markdown')} className="btn btn-sm btn-secondary px-0" title="Download Markdown (.md)"><LuFileDown className="h-3.5 w-3.5" /> .md</button>
            <button onClick={() => download(`${fileBase}.json`, JSON.stringify(toJsonResume(project), null, 2), 'application/json')} className="btn btn-sm btn-secondary px-0" title="Download JSON Resume (works with other résumé tools)"><LuFileJson className="h-3.5 w-3.5" /> JSON</button>
          </div>
        </div>
        <Segmented value={tab} onChange={setTab} label="Résumé panel section" options={[{ value: 'design', label: 'Design' }, { value: 'tailor', label: 'Tailor' }, { value: 'review', label: 'Review' }, { value: 'letter', label: 'Letter' }]} />
      </div>

      <div className="px-4 py-5">
        {tab === 'design' && <DesignTab cfg={cfg} pages={pages} model={model} />}
        {tab === 'tailor' && <TailorTab cfg={cfg} model={model} />}
        {tab === 'review' && <ReviewTab />}
        {tab === 'letter' && <LetterTab cfg={cfg} fileBase={fileBase} />}

        {tab !== 'letter' && tab !== 'review' && tips.length > 0 && (
          <div className="mt-6 rounded-lg bg-paper-100 p-3">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink"><LuLightbulb className="h-3.5 w-3.5" /> Suggestions</p>
            <ul className="mt-1.5 space-y-1.5 text-[12px] leading-snug text-ink-700">
              {tips.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
        )}
      </div>
    </PanelShell>
  );
}
