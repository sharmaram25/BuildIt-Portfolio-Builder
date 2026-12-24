// Autosave that never claims more than it knows. One write at a time, always of the newest version;
// failed writes stay visible and are retried; "saved" is only reported once storage confirmed it.

const RETRY_MS = [3000, 10000, 30000];

export function describeSaveError(err) {
  if (err?.name === 'QuotaExceededError' || /quota/i.test(err?.message || '')) {
    return 'This browser’s storage is full. Remove large images or delete old portfolios, then try again.';
  }
  return 'This browser couldn’t write to its storage.';
}

/**
 * save(value)   → promise; must reject if the value wasn't stored
 * getLatest()   → { value, rev }; rev changes with every edit
 *
 * State: { status: 'saved' | 'dirty' | 'saving' | 'error' | 'paused', savedRev, at, error, retrying }
 */
export function createSaver({ save, getLatest, delay = 700, maxWait = 5000, retryMs = RETRY_MS }) {
  let state = { status: 'saved', savedRev: getLatest().rev, at: Date.now(), error: null, retrying: false };
  let timer = null;
  let dirtySince = 0;
  let failures = 0;
  let paused = false;
  let stopped = false;
  let inflight = null;
  const listeners = new Set();

  const set = (patch) => {
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn());
  };
  const isDirty = () => getLatest().rev !== state.savedRev;
  const schedule = (ms) => {
    clearTimeout(timer);
    if (!stopped && !paused) timer = setTimeout(() => flush(), ms);
  };

  async function write() {
    const { value, rev } = getLatest();
    clearTimeout(timer);
    dirtySince = 0;
    set(failures ? { retrying: true } : { status: 'saving' });
    try {
      await save(value);
      failures = 0;
      inflight = null;
      const more = getLatest().rev !== rev;
      set({ status: paused ? 'paused' : more ? 'dirty' : 'saved', savedRev: rev, at: Date.now(), error: null, retrying: false });
      if (more) schedule(delay);
      return true;
    } catch (err) {
      failures++;
      inflight = null;
      set({ status: paused ? 'paused' : 'error', error: describeSaveError(err), retrying: false });
      schedule(retryMs[Math.min(failures, retryMs.length) - 1]);
      return false;
    }
  }

  /** Store the newest version now. Resolves true only if everything up to this call is stored. */
  async function flush({ force = false } = {}) {
    while (inflight) await inflight;
    if (!force && !isDirty()) return true;
    if (paused) return false;
    inflight = write();
    return inflight;
  }

  return {
    getState: () => state,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    flush,
    isDirty,
    /** Call after an edit. Waits for a pause in typing, but never longer than maxWait. */
    touch() {
      if (!isDirty()) return;
      const now = Date.now();
      dirtySince ||= now;
      if (paused) return;
      if (state.status !== 'error') set({ status: 'dirty' });
      schedule(Math.max(0, Math.min(delay, dirtySince + maxWait - now)));
    },
    /** Hold all writes (another tab changed the same project) until resume(). */
    pause() {
      paused = true;
      clearTimeout(timer);
      set({ status: 'paused' });
    },
    resume() {
      if (!paused) return;
      paused = false;
      set({ status: isDirty() ? 'dirty' : 'saved' });
      if (isDirty()) schedule(delay);
    },
    /** The current version came from storage, so there is nothing to write. */
    markSaved() {
      clearTimeout(timer);
      failures = 0;
      dirtySince = 0;
      set({ status: paused ? 'paused' : 'saved', savedRev: getLatest().rev, at: Date.now(), error: null, retrying: false });
    },
    start() {
      stopped = false;
    },
    /** No more timers; an explicit flush() still works. */
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}
