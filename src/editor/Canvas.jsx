import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LuArrowUp, LuArrowDown, LuCopy, LuEye, LuEyeOff, LuTrash2, LuPlus } from 'react-icons/lu';
import Frame from './Frame';
import SiteRenderer from '../sections/SiteRenderer';
import { useEditor } from '../store/editor';
import { getDef } from '../sections/registry';
import { buildTokens } from '../lib/theme';
import { useThemeFonts } from '../ui';
import { cx } from '../lib/utils';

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

function EditableSection({ section, index, total, node, selected, onSelect, onInsert, actions }) {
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
          'pointer-events-none absolute inset-0 z-20 transition-[box-shadow] duration-100',
          selected ? 'shadow-[inset_0_0_0_2px_#c2410c]' : 'group-hover/s:shadow-[inset_0_0_0_1px_rgba(194,65,12,0.55)]'
        )}
      />
      {/* label + toolbar */}
      <div className={cx('absolute left-2 top-2 z-30 flex items-center gap-1 font-sans transition-opacity', selected ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover/s:pointer-events-auto group-hover/s:opacity-100')}>
        <span className="rounded-md bg-flame px-2 py-1 text-[11.5px] font-semibold leading-none text-white shadow-sm">
          {def?.label}
          {section.hidden && ' · hidden'}
        </span>
      </div>
      {selected && (
        <div className="absolute right-2 top-2 z-30 flex items-center gap-0.5 rounded-lg bg-ink/95 p-0.5 font-sans shadow-lg">
          <ToolButton label="Move up" onClick={() => actions.move(section.id, index - 1)} disabled={index === 0}><LuArrowUp className="h-4 w-4" /></ToolButton>
          <ToolButton label="Move down" onClick={() => actions.move(section.id, index + 1)} disabled={index === total - 1}><LuArrowDown className="h-4 w-4" /></ToolButton>
          <ToolButton label="Duplicate" onClick={() => actions.duplicate(section.id)}><LuCopy className="h-4 w-4" /></ToolButton>
          <ToolButton label={section.hidden ? 'Show section' : 'Hide section'} onClick={() => actions.toggleHidden(section.id)}>{section.hidden ? <LuEye className="h-4 w-4" /> : <LuEyeOff className="h-4 w-4" />}</ToolButton>
          <ToolButton label="Delete" danger onClick={() => actions.remove(section.id)}><LuTrash2 className="h-4 w-4" /></ToolButton>
        </div>
      )}
      {/* inserter */}
      <div className="pointer-events-none absolute inset-x-0 -bottom-3 z-30 flex justify-center opacity-0 transition-opacity group-hover/s:pointer-events-auto group-hover/s:opacity-100">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInsert(index + 1);
          }}
          className="flex h-6 items-center gap-1 rounded-full bg-flame px-2.5 font-sans text-[11.5px] font-semibold text-white shadow-md hover:bg-flame-700"
        >
          <LuPlus className="h-3.5 w-3.5" /> Add section
        </button>
      </div>
    </div>
  );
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
    if (r.top < 0 || r.top > vh * 0.6) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selectedId, doc, scrollRequest]);

  const onEdit = useCallback((id, patch) => actions.data(id, patch), [actions]);

  const select = (id) => {
    fromCanvas.current = true;
    actions.select(id);
  };

  const total = project.sections.length;
  const width = DEVICES[device];
  const fit = !width && box.w < DESKTOP_MIN ? box.w / DESKTOP_MIN : 1;

  return (
    <div ref={area} className="thin-scroll relative flex min-w-0 flex-1 justify-center overflow-auto bg-paper-200/70" onClick={() => actions.select(null)}>
      <div
        className={cx('relative my-0 h-full transition-[width] duration-300 ease-out', width ? 'py-6' : 'w-full', fit < 1 && 'overflow-hidden')}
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
                onEdit={onEdit}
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
                  />
                )}
              />
              {total === 0 && (
                <div className="flex min-h-[70vh] items-center justify-center p-10 font-sans">
                  <div className="max-w-sm text-center">
                    <p className="font-display text-4xl text-ink">A blank page.</p>
                    <p className="mt-3 text-[14px] leading-relaxed text-ink-600">Most portfolios start with a Hero or Profile, then work, then a way to get in touch.</p>
                    <button type="button" onClick={(e) => { e.stopPropagation(); onInsert(0); }} className="btn btn-md btn-accent mt-6">
                      <LuPlus className="h-4 w-4" /> Add your first section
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
