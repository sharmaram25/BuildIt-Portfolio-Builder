// Project persistence. IndexedDB (large quota, handles uploaded images);
// falls back to localStorage where IndexedDB is unavailable (e.g. some private modes).

const DB_NAME = 'buildit';
const STORE = 'projects';
const SNAPS = 'snapshots';
const LS_KEY = 'buildit:projects';

let dbPromise = null;

/** IndexedDB can't be opened at all (some private modes, blocked storage): localStorage takes over. */
class Unavailable extends Error {}

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no-idb'));
    const req = indexedDB.open(DB_NAME, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(SNAPS)) db.createObjectStore(SNAPS, { keyPath: 'id' }).createIndex('projectId', 'projectId');
    };
    req.onsuccess = () => {
      const db = req.result;
      // The browser can drop a connection (storage cleared, another tab upgrading). Reconnect next time.
      db.onclose = () => { dbPromise = null; };
      db.onversionchange = () => { db.close(); dbPromise = null; };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  }).catch((err) => {
    dbPromise = null;
    throw new Unavailable(err?.message || 'IndexedDB is unavailable');
  });
  return dbPromise;
}

function run(db, mode, fn, storeName) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(storeName, mode);
    let result;
    // A request's own result may legitimately be undefined (get() of a missing key) — never
    // fall back to the request object itself, or a missing project looks like an empty one.
    t.oncomplete = () => resolve(typeof IDBRequest !== 'undefined' && result instanceof IDBRequest ? result.result : result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Transaction aborted'));
    result = fn(t.objectStore(storeName));
  });
}

async function tx(mode, fn, storeName = STORE) {
  const db = await openDB();
  try {
    return await run(db, mode, fn, storeName);
  } catch (err) {
    if (err?.name !== 'InvalidStateError') throw err;
    // The connection was already closed: open a new one and try once more
    dbPromise = null;
    return run(await openDB(), mode, fn, storeName);
  }
}

// ---- localStorage fallback ----
const lsAll = () => {
  try {
    const list = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};
const lsWrite = (list) => localStorage.setItem(LS_KEY, JSON.stringify(list));
const lsDrop = (id) => {
  try {
    const list = lsAll();
    if (list.some((p) => p.id === id)) lsWrite(list.filter((p) => p.id !== id));
  } catch {
    /* ignore */
  }
};

/** Newest copy of each project. A project can be in both places if IndexedDB was unavailable for a while. */
export function mergeNewest(...lists) {
  const byId = new Map();
  for (const p of lists.flat()) {
    if (!p?.id) continue;
    const cur = byId.get(p.id);
    if (!cur || (p.updatedAt || 0) > (cur.updatedAt || 0)) byId.set(p.id, p);
  }
  return [...byId.values()].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

/** Rejects if stored projects exist but can't be read, so the UI never mistakes that for "no projects". */
export async function listProjects() {
  try {
    return mergeNewest((await tx('readonly', (s) => s.getAll())) || [], lsAll());
  } catch (err) {
    if (err instanceof Unavailable) return mergeNewest(lsAll());
    throw err;
  }
}

export async function getProject(id) {
  const local = lsAll().filter((p) => p.id === id);
  try {
    return mergeNewest([(await tx('readonly', (s) => s.get(id))) || null], local)[0] || null;
  } catch (err) {
    if (err instanceof Unavailable) return local[0] || null;
    throw err;
  }
}

/** Resolves only once the project is really stored. Any failed write rejects, so callers can say so. */
export async function saveProject(project) {
  try {
    await tx('readwrite', (s) => s.put(project));
  } catch (err) {
    if (!(err instanceof Unavailable)) throw err;
    lsWrite([...lsAll().filter((p) => p.id !== project.id), project]); // may throw QuotaExceededError
    return project;
  }
  lsDrop(project.id);
  return project;
}

export async function deleteProject(id) {
  try {
    await tx('readwrite', (s) => s.delete(id));
  } catch (err) {
    if (!(err instanceof Unavailable)) throw err;
  }
  lsDrop(id);
}

// ---------------------------------------------------------------- version history
// Snapshots need IndexedDB; without it, history is simply unavailable.
const AUTO_KEEP = 25;

export async function listSnapshots(projectId) {
  try {
    const all = await tx('readonly', (s) => s.index('projectId').getAll(projectId), SNAPS);
    return (all || []).sort((a, b) => b.at - a.at);
  } catch {
    return null;
  }
}

export async function saveSnapshot(project, { label = '', auto = false } = {}) {
  const snap = { id: `v_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, projectId: project.id, at: Date.now(), label, auto, sections: project.sections.length, project };
  try {
    await tx('readwrite', (s) => s.put(snap), SNAPS);
    if (auto) {
      const list = (await listSnapshots(project.id)) || [];
      const autos = list.filter((x) => x.auto);
      for (const old of autos.slice(AUTO_KEEP)) await tx('readwrite', (s) => s.delete(old.id), SNAPS);
    }
    return snap;
  } catch {
    return null;
  }
}

export async function deleteSnapshot(id) {
  try {
    await tx('readwrite', (s) => s.delete(id), SNAPS);
  } catch {
    /* ignore */
  }
}

export async function deleteSnapshotsFor(projectId) {
  const list = (await listSnapshots(projectId)) || [];
  for (const s of list) await deleteSnapshot(s.id);
}

export async function storageEstimate() {
  try {
    const { usage, quota } = await navigator.storage.estimate();
    return { usage, quota };
  } catch {
    return null;
  }
}

/** Ask the browser not to evict our data under storage pressure. */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      return await navigator.storage.persist();
    }
    return true;
  } catch {
    return false;
  }
}
