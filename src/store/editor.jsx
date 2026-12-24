import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import { createSection, getDef } from '../sections/registry';
import { uid, clone } from '../lib/utils';
import { createSaver } from '../lib/saver';
import { exportProjectJSON } from '../lib/projects';
import { exportFilename } from '../lib/exportHtml';
import { download } from '../lib/utils';
import { useToast } from './toast';

const HISTORY_LIMIT = 100;
const COALESCE_MS = 1200;

const initial = { project: null, past: [], future: [], selectedId: null, focusItem: null, lastKey: null, lastAt: 0, rev: 0, storedRev: 0 };

/** Apply a project change, recording history. Rapid edits to the same field merge into one undo step. */
function commit(state, project, key) {
  const now = Date.now();
  const coalesce = key && key === state.lastKey && now - state.lastAt < COALESCE_MS;
  return {
    ...state,
    project: { ...project, updatedAt: now },
    past: coalesce ? state.past : [...state.past, state.project].slice(-HISTORY_LIMIT),
    future: [],
    lastKey: key || null,
    lastAt: now,
    rev: state.rev + 1,
  };
}

/** Section links (#work) must be unique or the second section can't be reached. */
export function uniqueAnchor(sections, anchor) {
  if (!anchor) return anchor;
  const taken = new Set(sections.map((s) => s.style?.anchor));
  if (!taken.has(anchor)) return anchor;
  const base = anchor.replace(/-\d+$/, '');
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

const mapSection = (project, id, fn) => ({ ...project, sections: project.sections.map((s) => (s.id === id ? fn(s) : s)) });

function reducer(state, a) {
  const p = state.project;
  switch (a.type) {
    case 'load':
      return { ...initial, project: a.project };
    case 'select':
      return { ...state, selectedId: a.id, focusItem: a.itemId ? { id: a.itemId, n: (state.focusItem?.n || 0) + 1 } : null, lastKey: null };
    case 'rename':
      return commit(state, { ...p, name: a.name }, 'rename');
    case 'theme':
      return commit(state, { ...p, theme: { ...p.theme, ...a.patch } }, a.key ? `theme:${a.key}` : null);
    case 'resume': {
      const cur = p.resume || {};
      const next = { ...cur, ...a.patch };
      if (a.patch.letter) next.letter = { ...(cur.letter || {}), ...a.patch.letter };
      if (a.patch.blocks) next.blocks = { ...cur.blocks, ...Object.fromEntries(Object.entries(a.patch.blocks).map(([k, v]) => [k, { ...(cur.blocks?.[k] || {}), ...v }])) };
      return commit(state, { ...p, resume: next }, a.key ? `resume:${a.key}` : null);
    }
    case 'resumeNew': {
      const copy = { ...clone(p.resume), id: uid('r_'), name: a.name || 'New version' };
      return commit(state, { ...p, resume: copy, resumeVersions: [...(p.resumeVersions || []), p.resume] });
    }
    case 'resumeSwitch': {
      const target = (p.resumeVersions || []).find((v) => v.id === a.id);
      if (!target) return state;
      return commit(state, { ...p, resume: target, resumeVersions: [...p.resumeVersions.filter((v) => v.id !== a.id), p.resume] });
    }
    case 'resumeDelete': {
      const [next, ...rest] = p.resumeVersions || [];
      if (!next) return state;
      return commit(state, { ...p, resume: next, resumeVersions: rest });
    }
    case 'settings': {
      const next = { ...p.settings };
      for (const [k, v] of Object.entries(a.patch)) next[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...p.settings[k], ...v } : v;
      return commit(state, { ...p, settings: next }, a.key ? `settings:${a.key}` : null);
    }
    case 'add': {
      const made = a.section || createSection(a.sectionType, a.data, a.style);
      const s = { ...made, style: { ...made.style, anchor: uniqueAnchor(p.sections, made.style?.anchor) } };
      const sections = [...p.sections];
      const at = a.index == null ? sections.length : Math.max(0, Math.min(a.index, sections.length));
      sections.splice(at, 0, s);
      return { ...commit(state, { ...p, sections }), selectedId: s.id };
    }
    case 'data':
      return commit(state, mapSection(p, a.id, (s) => ({ ...s, touched: true, data: { ...s.data, ...a.patch } })), a.key ? `data:${a.id}:${a.key}` : null);
    case 'item':
      // Patch one list item, always against the latest state (safe for rapid typing)
      return commit(
        state,
        mapSection(p, a.id, (s) => ({ ...s, touched: true, data: { ...s.data, [a.list]: (s.data[a.list] || []).map((it) => (it.id === a.itemId ? { ...it, ...a.patch } : it)) } })),
        a.key ? `item:${a.id}:${a.itemId}:${a.key}` : null
      );
    case 'itemOp': {
      const sec = p.sections.find((s) => s.id === a.id);
      if (!sec) return state;
      const items = [...(sec.data[a.list] || [])];
      const i = items.findIndex((it) => it.id === a.itemId);
      let focus = null;
      if (a.op === 'add') {
        const f = getDef(sec.type)?.fields.find((x) => x.key === a.list);
        const item = { ...(f?.newItem ? f.newItem() : {}), id: uid() };
        items.splice(i >= 0 ? i + 1 : items.length, 0, item);
        focus = item.id;
      } else if (i < 0) return state;
      else if (a.op === 'remove') items.splice(i, 1);
      else if (a.op === 'duplicate') {
        const copy = { ...clone(items[i]), id: uid() };
        items.splice(i + 1, 0, copy);
        focus = copy.id;
      } else if (a.op === 'move') {
        const to = i + a.by;
        if (to < 0 || to >= items.length) return state;
        const [m] = items.splice(i, 1);
        items.splice(to, 0, m);
        focus = m.id;
      }
      const next = commit(state, mapSection(p, a.id, (s) => ({ ...s, touched: true, data: { ...s.data, [a.list]: items } })));
      return { ...next, selectedId: a.id, focusItem: focus ? { id: focus, n: (state.focusItem?.n || 0) + 1 } : state.focusItem };
    }
    case 'style':
      return commit(state, mapSection(p, a.id, (s) => ({ ...s, style: { ...s.style, ...a.patch } })), a.key ? `style:${a.id}:${a.key}` : null);
    case 'toggleHidden':
      return commit(state, mapSection(p, a.id, (s) => ({ ...s, hidden: !s.hidden })));
    case 'markDone':
      return commit(state, mapSection(p, a.id, (s) => ({ ...s, touched: true })));
    case 'remove': {
      const sections = p.sections.filter((s) => s.id !== a.id);
      return { ...commit(state, { ...p, sections }), selectedId: state.selectedId === a.id ? null : state.selectedId };
    }
    case 'duplicate': {
      const idx = p.sections.findIndex((s) => s.id === a.id);
      if (idx < 0) return state;
      const copy = clone(p.sections[idx]);
      copy.id = uid('s_');
      if (copy.style?.anchor) copy.style.anchor = uniqueAnchor(p.sections, copy.style.anchor);
      const sections = [...p.sections];
      sections.splice(idx + 1, 0, copy);
      return { ...commit(state, { ...p, sections }), selectedId: copy.id };
    }
    case 'move': {
      const from = p.sections.findIndex((s) => s.id === a.id);
      const to = a.to;
      if (from < 0 || to < 0 || to >= p.sections.length || from === to) return state;
      const sections = [...p.sections];
      const [it] = sections.splice(from, 1);
      sections.splice(to, 0, it);
      return commit(state, { ...p, sections });
    }
    case 'apply':
      return commit(state, { ...a.project, id: p.id });
    case 'restore':
      return { ...commit(state, { ...a.project, id: p.id, name: p.name }), selectedId: null };
    case 'adopt': {
      // The version another tab stored. Undoable, but already saved, so it isn't written back.
      const next = commit(state, { ...a.project, id: p.id });
      return { ...next, project: { ...next.project, updatedAt: a.project.updatedAt }, storedRev: next.rev, selectedId: null };
    }
    case 'undo': {
      if (!state.past.length) return state;
      const prev = state.past[state.past.length - 1];
      return { ...state, project: prev, past: state.past.slice(0, -1), future: [state.project, ...state.future], lastKey: null, rev: state.rev + 1, selectedId: prev.sections.some((s) => s.id === state.selectedId) ? state.selectedId : null };
    }
    case 'redo': {
      if (!state.future.length) return state;
      const next = state.future[0];
      return { ...state, project: next, past: [...state.past, state.project], future: state.future.slice(1), lastKey: null, rev: state.rev + 1, selectedId: next.sections.some((s) => s.id === state.selectedId) ? state.selectedId : null };
    }
    default:
      return state;
  }
}

export function downloadBackup(project) {
  download(exportFilename(project, 'buildit.json'), exportProjectJSON(project), 'application/json');
}

const EditorContext = createContext(null);

export function EditorProvider({ project, onSave, children }) {
  const [state, dispatch] = useReducer(reducer, initial, () => ({ ...initial, project }));
  const toast = useToast();
  const latest = useRef(state);
  latest.current = state;
  const [saver] = useState(() => createSaver({ save: onSave, getLatest: () => ({ value: latest.current.project, rev: latest.current.rev }) }));

  // Autosave
  useEffect(() => {
    if (state.rev === 0) return;
    if (state.rev === state.storedRev) saver.markSaved();
    else saver.touch();
  }, [state.rev, state.storedRev, saver]);

  // Save when the tab is hidden or closed, and when leaving the editor
  useEffect(() => {
    saver.start();
    const onHide = () => document.visibilityState === 'hidden' && saver.flush();
    const onUnload = (e) => {
      if (!saver.isDirty()) return;
      saver.flush();
      e.preventDefault();
      e.returnValue = '';
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onUnload);
      saver.stop();
      const { project: p } = latest.current;
      saver.flush().then((ok) => {
        if (ok) return;
        toast.error(`The last changes to “${p.name}” weren’t saved.`, { duration: 60000, action: { label: 'Download backup', onClick: () => downloadBackup(p) } });
      });
    };
  }, [saver, toast]);

  const actions = useMemo(
    () => ({
      select: (id, itemId) => dispatch({ type: 'select', id, itemId }),
      rename: (name) => dispatch({ type: 'rename', name }),
      theme: (patch, key) => dispatch({ type: 'theme', patch, key }),
      settings: (patch, key) => dispatch({ type: 'settings', patch, key }),
      resume: (patch, key) => dispatch({ type: 'resume', patch, key }),
      resumeNew: (name) => dispatch({ type: 'resumeNew', name }),
      resumeSwitch: (id) => dispatch({ type: 'resumeSwitch', id }),
      resumeDelete: () => dispatch({ type: 'resumeDelete' }),
      add: (sectionType, index, data, style) => dispatch({ type: 'add', sectionType, index, data, style }),
      insert: (section, index) => dispatch({ type: 'add', section, index }),
      data: (id, patch, key) => dispatch({ type: 'data', id, patch, key }),
      item: (id, list, itemId, patch, key) => dispatch({ type: 'item', id, list, itemId, patch, key }),
      itemOp: (id, list, op, itemId, by) => dispatch({ type: 'itemOp', id, list, op, itemId, by }),
      style: (id, patch, key) => dispatch({ type: 'style', id, patch, key }),
      toggleHidden: (id) => dispatch({ type: 'toggleHidden', id }),
      markDone: (id) => dispatch({ type: 'markDone', id }),
      remove: (id) => {
        dispatch({ type: 'remove', id });
        toast.info('Section deleted', { action: { label: 'Undo', onClick: () => dispatch({ type: 'undo' }) } });
      },
      duplicate: (id) => dispatch({ type: 'duplicate', id }),
      move: (id, to) => dispatch({ type: 'move', id, to }),
      restore: (project) => dispatch({ type: 'restore', project }),
      adopt: (project) => dispatch({ type: 'adopt', project }),
      apply: (project) => dispatch({ type: 'apply', project }),
      undo: () => dispatch({ type: 'undo' }),
      redo: () => dispatch({ type: 'redo' }),
      flush: saver.flush,
      pauseSaving: saver.pause,
      resumeSaving: saver.resume,
    }),
    [saver, toast]
  );

  const value = useMemo(
    () => ({
      ...state,
      actions,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      selected: state.project?.sections.find((s) => s.id === state.selectedId) || null,
      saver,
    }),
    [state, actions, saver]
  );

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

export function useEditor() {
  return useContext(EditorContext);
}

/** Live save status; only components that use this re-render when it changes. */
export function useSaveState() {
  const { saver } = useContext(EditorContext);
  return useSyncExternalStore(saver.subscribe, saver.getState);
}
