import { useState, useMemo, useEffect } from 'react';
import { LuClipboard, LuEllipsis, LuCopy, LuEyeOff, LuEye, LuTrash2, LuX, LuArrowUp, LuArrowDown, LuMousePointerClick } from 'react-icons/lu';
import { useEditor } from '../store/editor';
import { getDef, TONES, SPACING } from '../sections/registry';
import { buildTokens } from '../lib/theme';
import { Field, ImageField } from './fields';
import { Segmented, Toggle, Menu, mod } from '../ui';
import { cx, slugify } from '../lib/utils';
import { copySection } from '../lib/clipboard';
import { useToast } from '../store/toast';

function groupFields(fields) {
  const out = [];
  let current = null;
  for (const f of fields) {
    if (f.group) {
      if (!current || current.group !== f.group) {
        current = { group: f.group, fields: [] };
        out.push(current);
      }
      current.fields.push(f);
    } else {
      current = null;
      out.push(f);
    }
  }
  return out;
}

function ContentTab({ section, actions, focusItem }) {
  const def = getDef(section.type);
  const set = (key) => (value, coalesceKey) => actions.data(section.id, { [key]: value }, coalesceKey || key);
  if (!def.fields.length) return <p className="text-[13px] text-ink-600">This block has no content. Use the Layout tab to change how it looks.</p>;
  return (
    <div className="space-y-5">
      {groupFields(def.fields).map((f) =>
        f.group ? (
          <fieldset key={f.group} className="space-y-3 rounded-lg border border-ink/10 bg-paper-50 p-3">
            <legend className="px-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-600">{f.group}</legend>
            {f.fields.map((ff) => (
              <Field key={ff.key} data={section.data} field={ff} value={section.data[ff.key]} onChange={set(ff.key)} onPatch={(patch) => actions.data(section.id, patch, ff.key)} />
            ))}
          </fieldset>
        ) : (
          <Field key={f.key} data={section.data} field={f} value={section.data[f.key]} onChange={set(f.key)} onPatch={(patch) => actions.data(section.id, patch, f.key)} focus={focusItem} />
        )
      )}
    </div>
  );
}

function ToneSwatch({ tone, tokens, active, onClick }) {
  const t = tokens[tone.value];
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={cx('group flex flex-col items-center gap-1.5 rounded-lg p-1 transition-colors', active ? 'bg-ink/[0.06]' : 'hover:bg-ink/[0.04]')}>
      <span className={cx('flex h-11 w-full flex-col justify-center gap-1 rounded-md border px-2', active ? 'border-ink ring-1 ring-ink' : 'border-ink/15')} style={{ background: t.bg }}>
        <span className="h-1.5 w-3/4 rounded-full" style={{ background: t.text }} />
        <span className="h-1.5 w-1/2 rounded-full" style={{ background: t.muted, opacity: 0.8 }} />
        <span className="h-1.5 w-1/4 rounded-full" style={{ background: t.accent }} />
      </span>
      <span className={cx('text-[11.5px]', active ? 'font-semibold text-ink' : 'text-ink-600')}>{tone.label}</span>
    </button>
  );
}

function LayoutTab({ section, actions, project }) {
  const def = getDef(section.type);
  const st = section.style;
  const tokens = useMemo(() => buildTokens(project.theme), [project.theme]);
  const set = (patch, key) => actions.style(section.id, patch, key);
  const anchorTaken = st.anchor && project.sections.some((s) => s.id !== section.id && s.style?.anchor === st.anchor);
  return (
    <div className="space-y-6">
      {def.variants.length > 1 && (
        <div>
          <p className="field-label">Layout</p>
          <div className="grid grid-cols-1 gap-1.5">
            {def.variants.map((v) => (
              <button
                key={v.value}
                type="button"
                onClick={() => set({ variant: v.value })}
                aria-pressed={st.variant === v.value}
                className={cx('flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-[13px] transition-colors', st.variant === v.value ? 'border-ink bg-ink text-paper-50' : 'border-ink/15 bg-white text-ink-800 hover:border-ink/35')}
              >
                {v.label}
                {st.variant === v.value && <span className="font-mono text-[10.5px] uppercase tracking-wider text-paper-200">Active</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className="field-label">Background</p>
        <div className="grid grid-cols-4 gap-1">
          {TONES.map((t) => (
            <ToneSwatch key={t.value} tone={t} tokens={tokens} active={(st.tone || 'default') === t.value} onClick={() => set({ tone: t.value })} />
          ))}
        </div>
        <p className="field-hint">Colours come from your theme and always keep text readable.</p>
      </div>
      {!['spacer', 'divider', 'hero_banner'].includes(section.type) && (
        <div>
          <p className="field-label">Background image</p>
          <ImageField value={st.bgImage || ''} onChange={(v) => set({ bgImage: v })} pos={st.bgImagePos} onPos={(p) => set({ bgImagePos: p }, 'bgpos')} />
          {st.bgImage && (
            <div className="mt-3">
              <div className="flex items-baseline justify-between">
                <label className="field-label" htmlFor="overlay">Scrim strength</label>
                <span className="font-mono text-[11px] text-ink-600">{st.overlay ?? 70}%</span>
              </div>
              <input id="overlay" type="range" min={55} max={92} value={st.overlay ?? 70} onChange={(e) => set({ overlay: Number(e.target.value) }, 'overlay')} className="w-full accent-ink" />
              <p className="field-hint">A tinted layer sits over the photo so text stays readable. The section switches to Contrast colours while an image is set.</p>
            </div>
          )}
        </div>
      )}
      {section.type !== 'spacer' && section.type !== 'divider' && (
        <div>
          <p className="field-label">Vertical spacing</p>
          <Segmented value={st.spacing || 'normal'} onChange={(v) => set({ spacing: v })} options={SPACING} label="Vertical spacing" />
        </div>
      )}
      <div className="space-y-4 border-t border-ink/10 pt-5">
        <div>
          <label className="field-label" htmlFor="anchor">Section link (anchor)</label>
          <div className="flex items-center rounded-md border border-ink/15 bg-white focus-within:border-ink/40 focus-within:ring-2 focus-within:ring-flame/25">
            <span className="pl-2.5 font-mono text-[13px] text-ink-500">#</span>
            <input id="anchor" className="w-full border-0 bg-transparent px-1 py-[7px] font-mono text-[13px] text-ink focus:outline-none" value={st.anchor || ''} placeholder="e.g. work" onChange={(e) => set({ anchor: slugify(e.target.value).slice(0, 40) || '' }, 'anchor')} />
          </div>
          {anchorTaken ? <p className="field-hint !text-red-700">Another section already uses #{st.anchor}.</p> : <p className="field-hint">Buttons can link here with #{st.anchor || 'anchor'}.</p>}
        </div>
        <Toggle checked={!!st.inNav} onChange={(v) => set({ inNav: v, anchor: st.anchor || slugify(def.label) })} label="Show in navigation" hint={project.settings?.nav?.show === false ? 'Navigation is turned off in Settings.' : 'Adds a link to this section in the top menu.'} />
        {st.inNav && (
          <div>
            <label className="field-label" htmlFor="navlabel">Menu label</label>
            <input id="navlabel" className="input" value={st.navLabel || ''} placeholder={section.data.title || def.label} onChange={(e) => set({ navLabel: e.target.value }, 'navLabel')} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function Inspector({ onClose }) {
  const { project, selected, actions, focusItem } = useEditor();
  const toast = useToast();
  const [tab, setTab] = useState('content');
  useEffect(() => {
    if (focusItem) setTab('content');
  }, [focusItem]);

  if (!selected) {
    return (
      <aside data-tour="inspector" className="flex w-[340px] shrink-0 flex-col border-l border-ink/10 bg-white">
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <LuMousePointerClick aria-hidden="true" className="h-6 w-6 text-ink-500" />
          <p className="mt-4 text-[14px] font-medium text-ink">Select a section to edit it</p>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-600">Click anything on the page. Hover between sections to add a new one.</p>
          <dl className="mt-8 w-full space-y-2 border-t border-ink/10 pt-6 text-left text-[12.5px]">
            {[
              ['Undo / redo', `${mod} Z  ·  ${mod} ⇧ Z`],
              ['Duplicate section', `${mod} D`],
              ['Delete section', 'Del'],
              ['Move section', 'Alt ↑ / ↓'],
              ['All shortcuts', '?'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4"><dt className="text-ink-600">{k}</dt><dd className="font-mono text-[11.5px] text-ink-800">{v}</dd></div>
            ))}
          </dl>
        </div>
      </aside>
    );
  }

  const def = getDef(selected.type);
  const index = project.sections.findIndex((s) => s.id === selected.id);

  return (
    <aside data-tour="inspector" className="flex w-[340px] shrink-0 flex-col border-l border-ink/10 bg-white" aria-label="Section settings">
      <div className="border-b border-ink/10 px-4 pb-3 pt-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="eyebrow">Section {index + 1} of {project.sections.length}</p>
            <h2 className="mt-0.5 truncate text-[15px] font-semibold text-ink">{def.label}{selected.hidden && <span className="ml-2 rounded bg-ink/[0.07] px-1.5 py-0.5 align-middle text-[11px] font-medium text-ink-700">Hidden</span>}</h2>
          </div>
          <div className="flex items-center">
            <Menu
              trigger={({ toggle }) => (
                <button className="icon-btn" onClick={toggle} aria-label="Section actions"><LuEllipsis className="h-4 w-4" /></button>
              )}
              items={[
                { label: 'Move up', icon: LuArrowUp, onClick: () => actions.move(selected.id, index - 1), hint: 'Alt ↑' },
                { label: 'Move down', icon: LuArrowDown, onClick: () => actions.move(selected.id, index + 1), hint: 'Alt ↓' },
                { label: 'Duplicate', icon: LuCopy, onClick: () => actions.duplicate(selected.id), hint: `${mod} D` },
                { label: 'Copy to clipboard', icon: LuClipboard, onClick: () => { if (copySection(selected)) toast.success('Section copied — paste it into any portfolio'); }, hint: `${mod} C` },
                { label: selected.hidden ? 'Show on site' : 'Hide from site', icon: selected.hidden ? LuEye : LuEyeOff, onClick: () => actions.toggleHidden(selected.id) },
                { divider: true },
                { label: 'Delete section', icon: LuTrash2, danger: true, onClick: () => actions.remove(selected.id), hint: 'Del' },
              ]}
            />
            <button className="icon-btn" onClick={() => { actions.select(null); onClose?.(); }} aria-label="Close"><LuX className="h-4 w-4" /></button>
          </div>
        </div>
        <Segmented className="mt-3" value={tab} onChange={setTab} label="Inspector tab" options={[{ value: 'content', label: 'Content' }, { value: 'layout', label: 'Layout & style' }]} />
      </div>
      <div className="thin-scroll flex-1 overflow-y-auto px-4 py-5">
        {tab === 'content' ? <ContentTab key={selected.id} section={selected} actions={actions} focusItem={focusItem} /> : <LayoutTab section={selected} actions={actions} project={project} />}
        {!selected.touched && (
          <div className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-3 text-[12.5px] leading-relaxed text-amber-950">
            This section still has sample content from the template.
            <button className="ml-1 font-semibold underline underline-offset-2" onClick={() => actions.markDone(selected.id)}>Mark as reviewed</button>
          </div>
        )}
      </div>
    </aside>
  );
}
