// Project persistence. IndexedDB (large quota, handles uploaded images);
// falls back to localStorage where IndexedDB is unavailable (e.g. some private modes).

const DB_NAME = 'buildit';
const STORE = 'projects';
const SNAPS = 'snapshots';
const LS_KEY = 'buildit:projects';

let dbPromise = null;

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
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).catch((err) => {
    dbPromise = null;
    throw err;
  });
  return dbPromise;
}

function tx(mode, fn, storeName = STORE) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(storeName, mode);
        const store = t.objectStore(storeName);
        const result = fn(store);
        // A request's own result may legitimately be undefined (get() of a missing key) — never
        // fall back to the request object itself, or a missing project looks like an empty one.
        t.oncomplete = () => resolve(typeof IDBRequest !== 'undefined' && result instanceof IDBRequest ? result.result : result);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error || new Error('Transaction aborted'));
      })
  );
}

// ---- localStorage fallback ----
const lsAll = () => {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || '[]');
  } catch {
    return [];
  }
};
const lsWrite = (list) => localStorage.setItem(LS_KEY, JSON.stringify(list));

export async function listProjects() {
  try {
    const all = await tx('readonly', (s) => s.getAll());
    return (all || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return lsAll().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }
}

export async function getProject(id) {
  try {
    return (await tx('readonly', (s) => s.get(id))) || null;
  } catch {
    return lsAll().find((p) => p.id === id) || null;
  }
}

export async function saveProject(project) {
  try {
    await tx('readwrite', (s) => s.put(project));
  } catch (err) {
    if (err?.message !== 'no-idb' && err?.name === 'QuotaExceededError') throw err;
    const list = lsAll().filter((p) => p.id !== project.id);
    list.push(project);
    lsWrite(list); // may throw QuotaExceededError — surfaced to caller
  }
  return project;
}

export async function deleteProject(id) {
  try {
    await tx('readwrite', (s) => s.delete(id));
  } catch {
    lsWrite(lsAll().filter((p) => p.id !== id));
  }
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
