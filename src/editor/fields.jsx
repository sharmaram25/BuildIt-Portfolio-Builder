import { useEffect, useId, useRef, useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { LuUpload, LuTrash2, LuChevronDown, LuGripVertical, LuCopy, LuPlus, LuLink, LuX } from 'react-icons/lu';
import { processImage } from '../lib/media';
import { detectPlatform } from '../sections/icons';
import { useToast } from '../store/toast';
import { Collapse, Toggle, Spinner } from '../ui';
import { cx, uid, bytes, href, scrollBehavior } from '../lib/utils';

function validate(field, value) {
  const v = typeof value === 'string' ? value.trim() : '';
  if (!v) return null;
  if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'That doesn’t look like an email address.';
  if (field.type === 'url') {
    if (/\s/.test(v)) return 'Links can’t contain spaces.';
    const u = href(v);
    if (!/^(https?:\/\/[^\s/]+\.[^\s]{2,}|mailto:|tel:|#[\w-]*$|\/)/i.test(u)) return 'That doesn’t look like a link — try https://… or #section';
  }
  return null;
}

function Label({ htmlFor, children, extra }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="field-label">{children}</label>
      {extra}
    </div>
  );
}

function AutoTextarea({ value, onChange, rows = 3, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight + 2, 480)}px`;
  }, [value]);
  return <textarea ref={ref} rows={rows} value={value} onChange={onChange} className="input resize-none leading-relaxed" {...rest} />;
}

/**
 * Shows the whole image; clicking marks the point that must stay visible when
 * the image is cropped (stored as a CSS object-position such as "30% 20%").
 */
function FocalPicker({ src, pos, onPos }) {
  const [x, y] = (pos || '50% 50%').split(' ').map((v) => parseFloat(v));
  const set = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = Math.round(((e.clientX - r.left) / r.width) * 100);
    const py = Math.round(((e.clientY - r.top) / r.height) * 100);
    onPos(`${Math.max(0, Math.min(100, px))}% ${Math.max(0, Math.min(100, py))}%`);
  };
  const nudge = (e) => {
    const step = e.shiftKey ? 10 : 2;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    onPos(`${Math.max(0, Math.min(100, x + d[0]))}% ${Math.max(0, Math.min(100, y + d[1]))}%`);
  };
  return (
    <div className="flex justify-center bg-[repeating-conic-gradient(#ece8df_0_25%,#f6f4ef_0_50%)] bg-[length:14px_14px]">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Focal point. Click the part of the image that must stay visible"
        aria-valuetext={`${x}% across, ${y}% down`}
        onClick={set}
        onKeyDown={nudge}
        className="relative cursor-crosshair"
        title="Click the important part of the photo"
      >
        <img src={src} alt="" draggable={false} className="block max-h-52 min-h-[140px] w-auto max-w-full select-none" />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4),0_2px_8px_rgba(0,0,0,0.4)] transition-[left,top] duration-200 ease-out"
          style={{ left: `${x}%`, top: `${y}%` }}
        >
          <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
        </span>
      </div>
    </div>
  );
}

export function ImageField({ value, onChange, shape, pos, onPos }) {
  const toast = useToast();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [urlMode, setUrlMode] = useState(false);
  const [url, setUrl] = useState('');

  const handleFile = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const data = await processImage(file);
      onChange(data);
      const size = Math.round((data.length * 3) / 4);
      if (size > 900_000) toast.info(`Image added (${bytes(size)}). Large images make your site slower to load.`);
    } catch (e) {
      toast.error(e.message || 'Couldn’t add that image.');
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDrag(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
    else {
      const text = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
      if (/^https?:\/\//.test(text)) onChange(text.trim());
    }
  };

  const onPaste = (e) => {
    const file = Array.from(e.clipboardData?.files || [])[0];
    if (file) {
      e.preventDefault();
      handleFile(file);
    }
  };

  return (
    <div onPaste={onPaste}>
      {value ? (
        <div className="group relative overflow-hidden rounded-lg border border-ink/10 bg-paper-200">
          {onPos ? (
            <FocalPicker src={value} pos={pos} onPos={onPos} />
          ) : (
            <img src={value} alt="" className={cx('w-full object-cover', shape === 'square' ? 'aspect-square max-h-40 object-cover' : 'aspect-[16/10]')} />
          )}
          <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-black/60 to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <button type="button" onClick={() => input.current?.click()} className="btn btn-sm bg-white/95 text-ink hover:bg-white">Replace</button>
            <button type="button" onClick={() => onChange('')} className="btn btn-sm bg-white/95 text-red-700 hover:bg-white" aria-label="Remove image"><LuTrash2 className="h-3.5 w-3.5" /></button>
          </div>
          {busy && <div className="absolute inset-0 flex items-center justify-center bg-white/70"><Spinner className="h-5 w-5 text-ink" /></div>}
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
          className={cx('rounded-lg border border-dashed px-3 py-4 text-center transition-colors', drag ? 'border-flame bg-flame-50' : 'border-ink/20 bg-paper-50')}
        >
          {busy ? (
            <div className="flex items-center justify-center gap-2 py-2 text-[12.5px] text-ink-600"><Spinner /> Optimising image…</div>
          ) : urlMode ? (
            <form
              className="flex gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                if (/^https?:\/\//.test(url.trim())) {
                  onChange(url.trim());
                  setUrl('');
                  setUrlMode(false);
                } else toast.error('Enter a full image URL starting with https://');
              }}
            >
              <input autoFocus className="input" placeholder="https://…/photo.jpg" value={url} onChange={(e) => setUrl(e.target.value)} />
              <button className="btn btn-sm btn-primary h-[34px]" type="submit">Add</button>
              <button className="icon-btn h-[34px]" type="button" onClick={() => setUrlMode(false)} aria-label="Cancel"><LuX className="h-4 w-4" /></button>
            </form>
          ) : (
            <>
              <div className="flex items-center justify-center gap-2">
                <button type="button" onClick={() => input.current?.click()} className="btn btn-sm btn-secondary"><LuUpload className="h-3.5 w-3.5" /> Upload</button>
                <button type="button" onClick={() => setUrlMode(true)} className="btn btn-sm btn-ghost"><LuLink className="h-3.5 w-3.5" /> Use URL</button>
              </div>
              <p className="mt-2 text-[11.5px] text-ink-600">or drop / paste an image · resized automatically</p>
            </>
          )}
        </div>
      )}
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ''; }} />
    </div>
  );
}

function TagsField({ value = [], onChange, placeholder }) {
  const [text, setText] = useState('');
  const add = (raw) => {
    const parts = raw.split(',').map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    onChange([...value, ...parts.filter((p) => !value.includes(p))]);
    setText('');
  };
  return (
    <div className="flex min-h-[36px] flex-wrap items-center gap-1 rounded-md border border-ink/15 bg-white px-1.5 py-1 focus-within:border-ink/40 focus-within:ring-2 focus-within:ring-flame/25">
      {value.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded bg-ink/[0.07] py-0.5 pl-2 pr-1 text-[12px] text-ink-800">
          {t}
          <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} className="rounded p-0.5 text-ink-600 hover:bg-ink/10 hover:text-ink" aria-label={`Remove ${t}`}><LuX className="h-3 w-3" /></button>
        </span>
      ))}
      <input
        value={text}
        onChange={(e) => (e.target.value.endsWith(',') ? add(e.target.value) : setText(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            add(text);
          } else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => add(text)}
        placeholder={value.length ? '' : placeholder || 'Add…'}
        className="min-w-[80px] flex-1 border-0 bg-transparent px-1 py-0.5 text-[13px] text-ink placeholder:text-ink-500 focus:outline-none"
      />
    </div>
  );
}

function LinesField({ value = [], onChange, placeholder }) {
  const [text, setText] = useState(value.join('\n'));
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current && value.join('\n') !== text.split('\n').filter((l) => l.trim()).join('\n')) setText(value.join('\n'));
    last.current = value;
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <AutoTextarea
      value={text}
      placeholder={placeholder}
      rows={3}
      onChange={(e) => {
        setText(e.target.value);
        const arr = e.target.value.split('\n').map((l) => l.trim()).filter(Boolean);
        last.current = arr;
        onChange(arr);
      }}
    />
  );
}

/** Renders one schema field. */
export function Field({ field, value, onChange, onPatch, data, focus }) {
  const id = useId();
  const common = { id, placeholder: field.placeholder };
  let control;
  switch (field.type) {
    case 'textarea':
      control = <AutoTextarea {...common} value={value ?? ''} rows={field.rows || 3} onChange={(e) => onChange(e.target.value)} />;
      break;
    case 'image':
      control = (
        <>
          <ImageField value={value} onChange={onChange} shape={field.shape} pos={data?.[`${field.key}Pos`]} onPos={onPatch && data ? (p) => onPatch({ [`${field.key}Pos`]: p }) : undefined} />
          {value && onPatch && data && <p className="field-hint">Click the photo to choose what stays in view when it’s cropped. Arrow keys fine-tune.</p>}
        </>
      );
      break;
    case 'select':
      control = (
        <div className="relative">
          <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className="input appearance-none pr-8">
            {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <LuChevronDown aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
        </div>
      );
      break;
    case 'toggle':
      return <Toggle checked={!!value} onChange={onChange} label={field.label} hint={field.hint} />;
    case 'range':
      control = (
        <div className="flex items-center gap-3">
          <input id={id} type="range" min={field.min} max={field.max} step={field.step || 1} value={value ?? field.min} onChange={(e) => onChange(Number(e.target.value))} className="flex-1 accent-ink" />
          <span className="w-9 text-right font-mono text-[12px] tabular-nums text-ink-700">{value ?? field.min}</span>
        </div>
      );
      break;
    case 'tags':
      control = <TagsField value={value} onChange={onChange} placeholder={field.placeholder} />;
      break;
    case 'lines':
      control = <LinesField value={value} onChange={onChange} placeholder={field.placeholder} />;
      break;
    case 'list':
      return <ListField field={field} value={value || []} onChange={onChange} focus={focus} />;
    default: {
      const type = { url: 'url', email: 'email', tel: 'tel' }[field.type] || 'text';
      control = (
        <input
          {...common}
          type={type === 'url' ? 'text' : type}
          inputMode={type === 'url' ? 'url' : undefined}
          value={value ?? ''}
          onChange={(e) => {
            const v = e.target.value;
            if (field.autodetect && onPatch) {
              const p = detectPlatform(v);
              onPatch(p ? { [field.key]: v, [field.autodetect]: p } : { [field.key]: v });
            } else onChange(v);
          }}
          className="input"
          spellCheck={type === 'text'}
        />
      );
    }
  }
  const count = field.type === 'textarea' && typeof value === 'string' && value.length > 120 ? <span className="font-mono text-[11px] text-ink-500">{value.length}</span> : null;
  return (
    <div>
      <Label htmlFor={id} extra={count}>{field.label}</Label>
      {control}
      {validate(field, value) ? (
        <p className="field-hint !text-amber-800" role="status">{validate(field, value)}</p>
      ) : (
        field.hint && <p className="field-hint">{field.hint}</p>
      )}
    </div>
  );
}

function ListItem({ field, item, index, total, onChange, onRemove, onDuplicate, open, setOpen, dragHandle }) {
  const title = field.itemLabel ? field.itemLabel(item, index) : `Item ${index + 1}`;
  return (
    <div className={cx('rounded-lg border bg-white transition-shadow', open ? 'border-ink/20 shadow-sm' : 'border-ink/10')}>
      <div className="flex items-center gap-1 pl-1 pr-1.5">
        <span {...dragHandle} className="flex h-9 w-6 cursor-grab items-center justify-center text-ink-400 hover:text-ink-700 active:cursor-grabbing" aria-label="Drag to reorder" title="Drag to reorder">
          <LuGripVertical className="h-4 w-4" />
        </span>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 py-2 text-left">
          <span className="truncate text-[13px] font-medium text-ink">{title || `Item ${index + 1}`}</span>
          <LuChevronDown aria-hidden="true" className={cx('ml-auto h-4 w-4 shrink-0 text-ink-500 transition-transform', open && 'rotate-180')} />
        </button>
      </div>
      <Collapse open={open}>
        <div className="space-y-4 border-t border-ink/10 px-3 pb-3 pt-3">
          {field.itemFields.map((sub) => (
            <Field
              data={item}
              key={sub.key}
              field={sub}
              value={item[sub.key]}
              onChange={(v) => onChange({ ...item, [sub.key]: v }, sub.key)}
              onPatch={(patch) => onChange({ ...item, ...patch }, sub.key)}
            />
          ))}
          <div className="flex items-center justify-end gap-1 border-t border-ink/10 pt-2.5">
            <button type="button" onClick={onDuplicate} className="btn btn-sm btn-ghost"><LuCopy className="h-3.5 w-3.5" /> Duplicate</button>
            <button type="button" onClick={onRemove} className="btn btn-sm btn-ghost text-red-700 hover:bg-red-50 hover:text-red-800" disabled={total <= 0}><LuTrash2 className="h-3.5 w-3.5" /> Remove</button>
          </div>
        </div>
      </Collapse>
    </div>
  );
}

export function ListField({ field, value, onChange, focus }) {
  const [openId, setOpenId] = useState(() => (focus && value.some((it) => it.id === focus.id) ? focus.id : value.length === 1 ? value[0]?.id : null));
  const box = useRef(null);
  // An entry clicked on the canvas opens here, scrolled into view
  useEffect(() => {
    if (!focus || !value.some((it) => it.id === focus.id)) return;
    setOpenId(focus.id);
    requestAnimationFrame(() => box.current?.querySelector(`[data-item-id="${focus.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() }));
  }, [focus]); // eslint-disable-line react-hooks/exhaustive-deps
  // ids are guaranteed by the registry; fall back to a deterministic key just in case
  const items = value.map((it, i) => (it.id ? it : { ...it, id: `idx-${i}` }));

  const update = (idx, item, subKey) => {
    const next = [...items];
    next[idx] = item;
    onChange(next, `${field.key}.${item.id}.${subKey || ''}`);
  };

  const add = () => {
    const item = { id: uid(), ...field.newItem() };
    onChange([...items, item]);
    setOpenId(item.id);
  };

  const onDragEnd = ({ source, destination }) => {
    if (!destination || source.index === destination.index) return;
    const next = [...items];
    const [moved] = next.splice(source.index, 1);
    next.splice(destination.index, 0, moved);
    onChange(next);
  };

  return (
    <div ref={box}>
      <div className="mb-2 flex items-center justify-between">
        <span className="field-label !mb-0">{field.label} <span className="font-normal text-ink-500">({items.length})</span></span>
        <button type="button" onClick={add} className="btn btn-sm btn-ghost -mr-2 h-7 text-[12px]"><LuPlus className="h-3.5 w-3.5" /> Add</button>
      </div>
      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId={`list-${field.key}`}>
          {(prov) => (
            <div ref={prov.innerRef} {...prov.droppableProps} className="space-y-1.5">
              {items.map((item, i) => (
                <Draggable key={item.id} draggableId={item.id} index={i}>
                  {(p, snap) => (
                    <div ref={p.innerRef} {...p.draggableProps} data-item-id={item.id} className={cx(snap.isDragging && 'shadow-pop')}>
                      <ListItem
                        field={field}
                        item={item}
                        index={i}
                        total={items.length}
                        open={openId === item.id}
                        setOpen={(o) => setOpenId(o ? item.id : null)}
                        dragHandle={p.dragHandleProps}
                        onChange={(it, sub) => update(i, it, sub)}
                        onRemove={() => onChange(items.filter((x) => x.id !== item.id))}
                        onDuplicate={() => {
                          const copy = { ...item, id: uid() };
                          const next = [...items];
                          next.splice(i + 1, 0, copy);
                          onChange(next);
                          setOpenId(copy.id);
                        }}
                      />
                    </div>
                  )}
                </Draggable>
              ))}
              {prov.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>
      {!items.length && (
        <button type="button" onClick={add} className="w-full rounded-lg border border-dashed border-ink/20 py-4 text-[12.5px] text-ink-600 hover:border-ink/40 hover:text-ink">
          No items yet. Add one
        </button>
      )}
      {field.hint && <p className="field-hint">{field.hint}</p>}
    </div>
  );
}
