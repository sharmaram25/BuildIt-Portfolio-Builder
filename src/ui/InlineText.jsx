import { useLayoutEffect, useRef } from 'react';
import { cx } from '../lib/utils';

// contentEditable="plaintext-only" keeps pasted formatting out, but older Firefox doesn't support it
// (an unsupported value makes the element not editable at all), so fall back to "true".
let plaintext = null;
function editableMode() {
  if (plaintext === null) {
    try {
      const d = document.createElement('div');
      d.contentEditable = 'plaintext-only';
      plaintext = d.contentEditable === 'plaintext-only';
    } catch {
      plaintext = false;
    }
  }
  return plaintext ? 'plaintext-only' : 'true';
}

const NBSP = new RegExp(String.fromCharCode(160), 'g'); // non-breaking spaces the browser inserts while typing
const BLOCK = /^(DIV|P|LI|H[1-6])$/;
/** Text of an editable element, independent of CSS (e.g. text-transform) and of how the browser split lines. */
export function readText(el) {
  let out = '';
  const walk = (node) => {
    node.childNodes.forEach((n, i) => {
      if (n.nodeType === 3) out += n.nodeValue;
      else if (n.nodeName === 'BR') out += '\n';
      else if (n.nodeType === 1) {
        if (BLOCK.test(n.nodeName) && (i > 0 || out) && !out.endsWith('\n')) out += '\n';
        walk(n);
      }
    });
  };
  walk(el);
  return out.replace(NBSP, ' ').replace(/\n$/, '');
}

/** Caret offset inside an element (characters from the start), or -1. */
export function caretOffset(el) {
  const sel = el.ownerDocument.getSelection();
  if (!sel?.rangeCount) return -1;
  const r = sel.getRangeAt(0);
  if (!el.contains(r.endContainer)) return -1;
  const pre = r.cloneRange();
  pre.selectNodeContents(el);
  pre.setEnd(r.endContainer, r.endOffset);
  return pre.toString().length;
}

/** Put the caret at the end (or start) of an element. */
export function placeCaret(el, atEnd = true) {
  if (!el) return;
  el.focus();
  const doc = el.ownerDocument;
  const range = doc.createRange();
  range.selectNodeContents(el);
  range.collapse(!atEnd);
  const sel = doc.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

const clean = (s, multiline) => {
  const t = s.replace(NBSP, ' ');
  return multiline ? t.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() : t.replace(/\s*\n\s*/g, ' ').trim();
};

/**
 * Click-and-type text. The DOM text is managed imperatively (never by React children), so the
 * browser's own editing can't desync React — and outside changes (undo, the inspector) show up
 * immediately unless the user is typing in this very element.
 *
 * onChange(value) fires on every keystroke (the editor merges them into one undo step).
 */
export default function InlineText({
  value,
  onChange,
  multiline = false,
  placeholder = 'Type here',
  as: Tag = 'span',
  className,
  style,
  label,
  onEnter, // (event, el) → return true if handled (e.g. split a bullet)
  onBackspaceEmpty, // (event, el) → when Backspace is pressed in an empty element
  elRef,
  ...rest
}) {
  const ref = useRef(null);
  const focused = useRef(false);
  const orig = useRef('');
  const emitted = useRef(''); // last text this element reported (or received when focused)
  const text = value == null ? '' : String(value);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || focused.current) return;
    if (readText(el) !== text) el.textContent = text;
  });

  const setRef = (el) => {
    ref.current = el;
    if (typeof elRef === 'function') elRef(el);
    else if (elRef) elRef.current = el;
  };

  return (
    <Tag
      ref={setRef}
      {...rest}
      className={cx(className, 'buildit-editable', multiline && 'whitespace-pre-line')}
      style={style}
      contentEditable={editableMode()}
      suppressContentEditableWarning
      spellCheck
      data-ph={placeholder}
      role="textbox"
      aria-label={label || placeholder}
      aria-multiline={multiline || undefined}
      onFocus={() => {
        focused.current = true;
        orig.current = text;
        emitted.current = text;
      }}
      onInput={(e) => {
        emitted.current = readText(e.currentTarget);
        onChange?.(emitted.current);
      }}
      onBlur={(e) => {
        focused.current = false;
        const el = e.currentTarget;
        // The value was changed from outside while focused (e.g. a neighbouring list entry was
        // removed and this element now shows another entry): adopt it, never overwrite it.
        if (text !== emitted.current) {
          el.textContent = text;
          return;
        }
        const next = clean(readText(el), multiline);
        if (next !== readText(el)) el.textContent = next;
        if (next !== text) onChange?.(next);
      }}
      onKeyDown={(e) => {
        const el = e.currentTarget;
        if ((e.metaKey || e.ctrlKey) && (/^[sk]$/i.test(e.key) || (e.shiftKey && /^f$/i.test(e.key)))) return; // save, palette, find
        e.stopPropagation(); // keep editor shortcuts (Delete section, A, T…) away from typing
        if (e.key === 'Escape') {
          el.textContent = orig.current;
          if (orig.current !== text) onChange?.(orig.current);
          el.blur();
        } else if (e.key === 'Enter' && !e.shiftKey && onEnter) {
          if (onEnter(e, el)) e.preventDefault();
          else if (!multiline) {
            e.preventDefault();
            el.blur();
          }
        } else if (e.key === 'Enter' && !multiline) {
          e.preventDefault();
          el.blur();
        } else if (e.key === 'Enter' && editableMode() === 'true') {
          e.preventDefault();
          el.ownerDocument.execCommand('insertLineBreak');
        } else if (e.key === 'Backspace' && onBackspaceEmpty && !readText(el)) {
          e.preventDefault();
          onBackspaceEmpty(e, el);
        } else if ((e.metaKey || e.ctrlKey) && /^[biu]$/i.test(e.key)) {
          e.preventDefault(); // no rich formatting in plain-text fields
        } else if ((e.metaKey || e.ctrlKey) && /^[zy]$/i.test(e.key)) {
          // Let the browser undo typing inside this field; editor-level undo works once you click away
        }
      }}
      onPaste={(e) => {
        e.preventDefault();
        const t = e.clipboardData.getData('text/plain');
        e.currentTarget.ownerDocument.execCommand('insertText', false, multiline ? t : t.replace(/\s*\n\s*/g, ' '));
      }}
      onDrop={(e) => e.preventDefault()}
    />
  );
}
