import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { LuArrowUp, LuArrowDown, LuCopy, LuEye, LuEyeOff, LuTrash2, LuPlus, LuLayoutTemplate, LuChevronDown } from 'react-icons/lu';
import Frame from './Frame';
import SiteRenderer from '../sections/SiteRenderer';
import { useEditor } from '../store/editor';
import { createSection, getDef, TONES } from '../sections/registry';
import { buildTokens } from '../lib/theme';
import { useThemeFonts } from '../ui';
import { processImage } from '../lib/media';
import { useToast } from '../store/toast';
import { cx, scrollBehavior } from '../lib/utils';

const DEVICES = { desktop: null, tablet: 834, mobile: 390 };
// Below this width the "desktop" view is rendered at this virtual width and scaled to fit.
const DESKTOP_MIN = 1100;

function ToolButton({ label, onClick, children, danger, disabled }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cx('flex h-7 w-7 items-center justify-center rounded-md text-white/85 transition-colors hover:bg-white/15 hover:text-white disabled:opacity-30', danger && 'hover:!bg-red-500/90')}
    >
      {children}
    </button>
  );
}

/** Layout picker + background swatches, right on the canvas. */
function QuickStyle({ section, actions, tokens }) {
  const def = getDef(section.type);
  const [open, setOpen] = useState(false);
  const st = section.style || {};
  const variant = def?.variants.find((v) => v.value === st.variant) || def?.variants[0];
  const tone = st.bgImage ? 'dark' : st.tone || 'default';
  const canTone = !['spacer'].includes(section.type);
  return (
    <div className="flex items-center gap-0.5">
      {def?.variants.length > 1 && (
        <div
          className="relative"
          onKeyDown={(e) => {
            if (e.key !== 'Escape' || !open) return;
            e.stopPropagation();
            setOpen(false);
            e.currentTarget.querySelector('button').focus();
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((o) => !o);
            }}
            aria-expanded={open}
            title="Change layout"
            className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-white/90 transition-colors hover:bg-white/15 hover:text-white"
          >
            <LuLayoutTemplate className="h-3.5 w-3.5" /> {variant?.label}
            <LuChevronDown className={cx('h-3 w-3 transition-transform', open && 'rotate-180')} />
          </button>
          {open && (
            <div className="buildit-pop absolute right-0 top-9 z-40 w-48 rounded-lg bg-[#16140f] p-1 shadow-xl ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
              <p className="px-2 pb-1 pt-1.5 text-[11.5px] font-medium text-white/65">Layout</p>
              {def.variants.map((v, i) => (
                <button
                  key={v.value}
                  type="button"
                  onClick={() => {
                    actions.style(section.id, { variant: v.value });
                    setOpen(false);
                  }}
                  className={cx('flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[12.5px] transition-colors', v.value === variant?.value ? 'bg-white text-[#16140f]' : 'text-white/85 hover:bg-white/10')}
                >
                  {v.label}
                  <span className="font-mono text-[10px] opacity-60">{i + 1}</span>
                </button>
              ))}
              <p className="px-2 pb-1 pt-1.5 text-[11px] leading-snug text-white/65">Tip: press Shift + L to cycle layouts.</p>
            </div>
          )}
        </div>
      )}
      {canTone && (
        <div className="flex items-center gap-1 px-1.5" role="group" aria-label="Background">
          {TONES.map((t) => {
            const c = tokens[t.value];
            return (
              <button
                key={t.value}
                type="button"
                aria-pressed={tone === t.value}
                aria-label={t.label}
                title={`Background: ${t.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  actions.style(section.id, { tone: t.value });
                }}
                className={cx('h-[18px] w-[18px] rounded-full ring-1 ring-white/30 transition-transform hover:scale-125 active:scale-95', tone === t.value && 'scale-110 ring-2 ring-white')}
                style={{ background: c.bg, boxShadow: `inset 0 0 0 3px ${c.bg}, inset 0 0 0 9px ${t.value === 'accent' || t.value === 'dark' ? c.text : c.accent}` }}
              />
            );
          })}
        </div>
      )}
      <span className="mx-0.5 h-4 w-px bg-white/20" aria-hidden="true" />
    </div>
  );
}

function EditableSection({ section, index, total, node, selected, onSelect, onInsert, actions, tokens }) {
  const def = getDef(section.type);
  return (
    <div
      data-edit-id={section.id}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(section.id);
      }}
      className="group/s relative cursor-default"
    >
      <div className={cx(section.hidden && 'opacity-35 grayscale')}>{node}</div>
      {/* outline */}
      <div
        aria-hidden="true"
        className={cx(
          'pointer-events-none absolute inset-0 z-20 transition-[box-shadow] duration-150',
          selected ? 'shadow-[inset_0_0_0_2px_#c2410c]' : 'group-hover/s:shadow-[inset_0_0_0_1px_rgba(194,65,12,0.55)]'
        )}
      />
      {/* label */}
      <div className={cx('absolute left-2 top-2 z-30 flex items-center gap-1 font-sans transition-opacity', selected ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover/s:opacity-100')}>
        <span className="rounded-md bg-flame px-2 py-1 text-[11.5px] font-semibold leading-none text-white shadow-sm">
          {def?.label}
          {section.hidden && ' · hidden'}
        </span>
      </div>
      {selected && (
        <div className="buildit-pop absolute right-2 top-2 z-30 flex items-center gap-0.5 rounded-lg bg-ink/95 p-0.5 font-sans shadow-lg">
          <QuickStyle section={section} actions={actions} tokens={tokens} />
          <ToolButton label="Move up (Alt ↑)" onClick={() => actions.move(section.id, index - 1)} disabled={index === 0}><LuArrowUp className="h-4 w-4" /></ToolButton>
          <ToolButton label="Move down (Alt ↓)" onClick={() => actions.move(section.id, index + 1)} disabled={index === total - 1}><LuArrowDown className="h-4 w-4" /></ToolButton>
          <ToolButton label="Duplicate" onClick={() => actions.duplicate(section.id)}><LuCopy className="h-4 w-4" /></ToolButton>
          <ToolButton label={section.hidden ? 'Show section' : 'Hide section'} onClick={() => actions.toggleHidden(section.id)}>{section.hidden ? <LuEye className="h-4 w-4" /> : <LuEyeOff className="h-4 w-4" />}</ToolButton>
          <ToolButton label="Delete" danger onClick={() => actions.remove(section.id)}><LuTrash2 className="h-4 w-4" /></ToolButton>
        </div>
      )}
      {/* inserter */}
      <div className="pointer-events-none absolute inset-x-0 -bottom-3 z-30 flex justify-center opacity-0 transition-opacity focus-within:pointer-events-auto focus-within:opacity-100 group-hover/s:pointer-events-auto group-hover/s:opacity-100">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInsert(index + 1);
          }}
          className="flex h-6 items-center gap-1 rounded-full bg-flame px-2.5 font-sans text-[11.5px] font-semibold text-white shadow-md transition-transform hover:scale-105 hover:bg-flame-700 active:scale-95"
        >
          <LuPlus className="h-3.5 w-3.5" /> Add section
        </button>
      </div>
    </div>
  );
}

/**
 * Animate elements that moved between renders (FLIP), so reordering sections or entries feels
 * physical instead of jumping. Positions are document-relative, so scrolling never counts as a move.
 */
function useFlip(doc, signature) {
  const rects = useRef(new Map());
  const last = useRef(signature);
  useLayoutEffect(() => {
    if (!doc) return;
    const win = doc.defaultView;
    const reduce = win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const moved = last.current !== signature;
    last.current = signature;
    const next = new Map();
    doc.querySelectorAll('[data-edit-id], [data-edit-item]').forEach((el) => {
      const key = el.getAttribute('data-edit-id') || `i:${el.getAttribute('data-edit-item')}`;
      const r = el.getBoundingClientRect();
      const pos = { top: r.top + win.scrollY, left: r.left + win.scrollX };
      next.set(key, pos);
      const prev = rects.current.get(key);
      if (!moved || !prev || reduce || !el.animate) return;
      const dy = prev.top - pos.top;
      const dx = prev.left - pos.left;
      if (Math.abs(dy) > 4 || Math.abs(dx) > 4) {
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
      }
    });
    rects.current = next;
  });
}

export default function Canvas({ device, onInsert, onDocument, scrollRequest }) {
  const { project, selectedId, actions } = useEditor();
  const [doc, setDoc] = useState(null);
  const fromCanvas = useRef(false);
  const area = useRef(null);
  const [box, setBox] = useState({ w: 1200, h: 800 });
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(area.current);
    return () => ro.disconnect();
  }, []);
  const tokens = useMemo(() => buildTokens(project.theme), [project.theme]);
  useThemeFonts(project.theme.fonts, doc);
  useThemeFonts(project.theme.fonts);

  const handleDoc = useCallback(
    (d) => {
      setDoc(d);
      onDocument?.(d);
    },
    [onDocument]
  );

  // Match the iframe page background to the site
  useEffect(() => {
    if (doc) doc.body.style.background = tokens.default.bg;
  }, [doc, tokens]);

  // Scroll the selected section into view when selected from outside the canvas
  useEffect(() => {
    if (!doc || !selectedId) return;
    if (fromCanvas.current) {
      fromCanvas.current = false;
      return;
    }
    const el = doc.querySelector(`[data-edit-id="${selectedId}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vh = doc.defaultView.innerHeight;
    if (r.top < 0 || r.top > vh * 0.6) el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  }, [selectedId, doc, scrollRequest]);

  // Canvas editing API used by the section blocks (click-to-type, item tools, image replacement)
  const toast = useToast();
  const fileInput = useRef(null);
  const imageTarget = useRef(null);
  const editor = useMemo(
    () => ({
      selectedId,
      data: actions.data,
      item: actions.item,
      itemOp: actions.itemOp,
      select: (id, itemId) => {
        fromCanvas.current = true;
        actions.select(id, itemId);
      },
      pickImage: (target) => {
        imageTarget.current = target;
        fileInput.current?.click();
      },
    }),
    [selectedId, actions]
  );
  const onImageFile = async (file) => {
    const t = imageTarget.current;
    if (!file || !t) return;
    try {
      const data = await processImage(file);
      if (t.itemId) actions.item(t.id, t.list, t.itemId, { [t.field]: data });
      else actions.data(t.id, { [t.field]: data });
      toast.success('Image replaced');
    } catch (e) {
      toast.error(e.message || 'Couldn’t use that image.');
    }
  };

  const select = (id) => {
    fromCanvas.current = true;
    actions.select(id);
  };

  const total = project.sections.length;
  useFlip(doc, project.sections.map((s) => `${s.id}:${(s.data.items || s.data.facts || []).map((i) => i.id).join(',')}`).join('|'));
  const width = DEVICES[device];
  const fit = !width && box.w < DESKTOP_MIN ? box.w / DESKTOP_MIN : 1;

  return (
    <div ref={area} className="thin-scroll relative flex min-w-0 flex-1 justify-center overflow-auto bg-paper-200/70" onClick={() => actions.select(null)}>
      <input ref={fileInput} type="file" accept="image/*" className="hidden" aria-hidden="true" tabIndex={-1} onChange={(e) => { onImageFile(e.target.files?.[0]); e.target.value = ''; }} />
      <div
        className={cx('relative my-0 h-full transition-[width] duration-slow', width ? 'py-6' : 'w-full', fit < 1 && 'overflow-hidden')}
        style={width ? { width: width + 2 } : undefined}
      >
        <div
          className={cx('h-full overflow-hidden bg-white', width && 'rounded-[18px] border border-ink/15 shadow-panel')}
          style={fit < 1 ? { width: DESKTOP_MIN, height: box.h / fit, transform: `scale(${fit})`, transformOrigin: 'top left' } : undefined}
        >
          <Frame title="Portfolio preview" className="block h-full w-full border-0" onDocument={handleDoc}>
            <div
              onClickCapture={(e) => {
                const a = e.target.closest?.('a');
                if (a) e.preventDefault();
              }}
              onSubmitCapture={(e) => e.preventDefault()}
              onClick={() => actions.select(null)}
              className="min-h-screen"
            >
              <SiteRenderer
                project={project}
                mode="edit"
                editor={editor}
                wrapSection={(s, node, i) => (
                  <EditableSection
                    key={s.id}
                    section={s}
                    index={i}
                    total={total}
                    node={node}
                    selected={s.id === selectedId}
                    onSelect={select}
                    onInsert={onInsert}
                    actions={actions}
                    tokens={tokens}
                  />
                )}
              />
              {total === 0 && (
                <div className="flex min-h-[70vh] items-center justify-center p-10 font-sans">
                  <div className="max-w-sm text-center">
                    <p className="font-display text-4xl text-ink">A blank page.</p>
                    <p className="mt-3 text-[14px] leading-relaxed text-ink-600">Most portfolios have an introduction, some work, a few words about you and a way to get in touch.</p>
                    <button type="button" onClick={(e) => { e.stopPropagation(); actions.apply({ ...project, sections: ['hero_banner', 'projects', 'about', 'contact'].map((t) => createSection(t)) }); }} className="btn btn-md btn-accent mt-6">
                      Start with those four
                    </button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); onInsert(0); }} className="mt-4 block w-full text-[14px] text-ink-700 underline underline-offset-4 hover:text-ink">
                      Or choose sections one by one
                    </button>
                  </div>
                </div>
              )}
            </div>
          </Frame>
        </div>
      </div>
    </div>
  );
}
