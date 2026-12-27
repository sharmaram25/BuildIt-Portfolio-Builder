// Browser tests for what server rendering can't show: saving, focus and keyboard behaviour.
// Drives an installed Chrome or Edge over the DevTools protocol, so there is nothing to install.
//   npm run build && npm run test:browser        (set CHROME_PATH if it isn't found)
// Set TEST_URL to test a running site, such as `npx wrangler@4 dev`, instead of the local build.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';

const BROWSER = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].find((p) => p && existsSync(p));
if (!BROWSER) {
  console.error('No Chrome or Edge found. Set CHROME_PATH to run the browser tests.');
  process.exit(1);
}
if (!process.env.TEST_URL && !existsSync('dist/index.html')) {
  console.error('Run `npm run build` first.');
  process.exit(1);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- harness
const server = process.env.TEST_URL ? null : await preview({ preview: { port: 0, open: false }, logLevel: 'error' });
const URL = (process.env.TEST_URL || server.resolvedUrls.local[0]).replace(/\/$/, '');
const profile = mkdtempSync(join(tmpdir(), 'buildit-test-'));
const chrome = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const endpoint = await new Promise((resolve, reject) => {
  let out = '';
  chrome.stderr.on('data', (d) => {
    out += d;
    const m = out.match(/ws:\/\/\S+/);
    if (m) resolve(m[0]);
  });
  chrome.on('exit', () => reject(new Error('The browser closed before it was ready.')));
});
const socket = new WebSocket(endpoint);
await new Promise((r) => (socket.onopen = r));
let nextId = 0;
const waiting = new Map();
const onEvent = [];
socket.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (!m.id) return onEvent.forEach((fn) => fn(m));
  const [resolve, reject] = waiting.get(m.id);
  waiting.delete(m.id);
  if (m.error) reject(new Error(m.error.message));
  else resolve(m.result);
};
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    waiting.set(++nextId, [resolve, reject]);
    socket.send(JSON.stringify({ id: nextId, method, params, sessionId }));
  });

// Runs in every page: skips the tour, exposes the database, and can make project writes fail
const SETUP = `
  localStorage.setItem('buildit:tour-done', '1');
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...a) {
    if (window.failWrites && this.name === 'projects') throw new DOMException('disk error', 'UnknownError');
    return put.apply(this, a);
  };
  window.stored = (change) => new Promise((resolve) => {
    const open = indexedDB.open('buildit');
    open.onsuccess = () => {
      const t = open.result.transaction('projects', 'readwrite');
      const all = t.objectStore('projects').getAll();
      all.onsuccess = () => { if (change) put.call(t.objectStore('projects'), { ...all.result[0], ...change, updatedAt: Date.now() }); };
      t.oncomplete = () => { open.result.close(); resolve(all.result[0]); };
    };
  });
  window.button = (text) => [...document.querySelectorAll('button')].find((b) => (b.textContent.trim() || b.ariaLabel) === text || b.ariaLabel === text);
  window.otherTabSaves = async (change) => {
    const p = await stored(change);
    new BroadcastChannel('buildit').postMessage({ type: 'saved', id: p.id, tab: 'other' });
  };`;

const VK = { Tab: 9, Enter: 13, Escape: 27, ArrowUp: 38, ArrowDown: 40, ArrowRight: 39, End: 35 };
async function newPage(path) {
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId, width: 1440, height: 900 });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (method, params) => send(method, params, sessionId);
  const errors = [];
  onEvent.push((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Page.javascriptDialogOpening') s('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
  });
  await s('Page.enable');
  await s('Runtime.enable');
  await s('Emulation.setFocusEmulationEnabled', { enabled: true });
  await s('Page.addScriptToEvaluateOnNewDocument', { source: SETUP });
  const run = async (expression) => {
    const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(`${expression}\n${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
    return r.result.value;
  };
  const until = async (expression, ms = 10000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(40)) if (await run(expression).catch(() => false)) return;
    throw new Error(`Timed out waiting for: ${expression}`);
  };
  const key = async (k, { ctrl, shift } = {}) => {
    const p = { key: k, code: VK[k] ? k : `Key${k.toUpperCase()}`, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0), modifiers: (ctrl ? 2 : 0) + (shift ? 8 : 0) };
    await s('Input.dispatchKeyEvent', { type: 'keyDown', ...p, ...(k === 'Enter' ? { text: '\r' } : !VK[k] && !ctrl ? { text: k } : {}) });
    await s('Input.dispatchKeyEvent', { type: 'keyUp', ...p });
    await sleep(40);
  };
  const rename = (name) =>
    run(`(() => { const i = document.querySelector('input[aria-label="Portfolio name"]'); i.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ${JSON.stringify(name)});
      i.dispatchEvent(new Event('input', { bubbles: true })); i.blur(); })()`);
  await s('Page.navigate', { url: URL + path });
  const type = async (text) => (await s('Input.insertText', { text }), sleep(40));
  return { s, run, until, key, type, rename, errors };
}

const NAME = `document.querySelector('input[aria-label="Portfolio name"]')`;
async function editor() {
  const p = await newPage('/projects');
  await p.until(`!!button('Start a résumé')`);
  await p.run(`button('Start a résumé').click()`);
  await p.until(`!!${NAME} && !!document.querySelector('.resume-paper [contenteditable]')`);
  return p;
}
const equal = (actual, expected, what) => {
  if (actual !== expected) throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
};
const HEADER = `document.querySelector('header').textContent`;
const ALERT = `document.querySelector('[role="alert"]')?.textContent || ''`;
const TOASTS = `document.querySelector('[data-toasts]').textContent`;

// ---------------------------------------------------------------- tests
const tests = {
  async 'a failed save is shown, offers a way out, and recovers'(p) {
    await p.run('window.failWrites = true');
    await p.rename('Edited');
    await p.key('s', { ctrl: true });
    await p.until(`${ALERT}.includes('aren’t saved')`);
    equal(await p.run(`${TOASTS}.includes('Saved')`), false, 'claims to be saved');
    equal(await p.run(`${HEADER}.includes('Not saved')`), true, 'header status');
    equal(await p.run(`!!button('Download a backup')`), true, 'backup offered');
    await p.run(`window.failWrites = false; button('Try again').click()`);
    await p.until(`!${ALERT} && ${HEADER}.includes('Saved')`);
    equal(await p.run('stored().then((x) => x.name)'), 'Edited', 'stored name');
  },
  async 'leaving with unsaved work asks first'(p) {
    await p.run('window.failWrites = true');
    await p.rename('Edited');
    await p.run(`document.querySelector('a[title="Back to My work"]').click()`);
    await p.until(`!!document.querySelector('[role="dialog"]')`);
    equal(await p.run('location.pathname.startsWith("/editor/")'), true, 'stays in the editor');
    equal(await p.run('document.activeElement.textContent'), 'Download backup', 'focus');
    await p.run(`button('Leave anyway').click()`);
    await p.until(`location.pathname === '/projects' && ${TOASTS}.includes('Download backup')`);
  },
  async 'saving waits while another tab’s version is undecided; “Keep this one” keeps it'(p) {
    await p.run(`otherTabSaves({ name: 'Other' })`);
    await p.until(`${ALERT}.includes('another tab')`);
    await p.rename('Mine');
    await sleep(1000);
    equal(await p.run('stored().then((x) => x.name)'), 'Other', 'stored while undecided');
    await p.run(`button('Keep this one').click()`);
    await p.until(`stored().then((x) => x.name === 'Mine')`);
  },
  async '“Keep this one” works with no pending edits'(p) {
    const before = await p.run(`${NAME}.value`);
    await p.run(`otherTabSaves({ name: 'Other' })`);
    await p.until(`${ALERT}.includes('another tab')`);
    await p.run(`button('Keep this one').click()`);
    await p.until(`stored().then((x) => x.name === ${JSON.stringify(before)})`);
  },
  async 'loading the other version is undoable and doesn’t echo back'(p) {
    const before = await p.run(`${NAME}.value`);
    await p.run(`otherTabSaves({ name: 'Other' })`);
    await p.until(`${ALERT}.includes('another tab')`);
    await p.run(`window.echo = 0; new BroadcastChannel('buildit').onmessage = () => echo++; button('Load the other version').click()`);
    await p.until(`${NAME}.value === 'Other' && !${ALERT}`);
    await sleep(1000);
    equal(await p.run('echo'), 0, 'saves echoed to the other tab');
    await p.run(`button('Undo').click()`);
    await p.until(`${NAME}.value === ${JSON.stringify(before)}`);
  },
  async 'dialogs hold focus, survive autosave, and give focus back'(p) {
    await p.run(`button('Keyboard shortcuts').focus()`);
    await p.key('Enter');
    await p.until(`!!document.activeElement.closest('[role="dialog"]')`);
    equal(await p.run(`document.getElementById('root').inert`), true, 'page behind is inert');
    for (let i = 0; i < 5; i++) {
      await p.key('Tab');
      equal(await p.run(`!!document.activeElement.closest('#root')`), false, 'focus escaped to the page');
    }
    await p.key('Escape');
    equal(await p.run('document.activeElement.ariaLabel'), 'Keyboard shortcuts', 'focus returned to');
    equal(await p.run(`document.getElementById('root').inert`), false, 'page usable again');
    await p.rename('Renamed');
    await p.key('f', { ctrl: true, shift: true });
    await p.until(`document.activeElement.id === 'fr-find'`);
    await p.run(`document.getElementById('fr-replace').focus()`);
    await p.until(`stored().then((x) => x.name === 'Renamed')`);
    await sleep(200);
    equal(await p.run('document.activeElement.id'), 'fr-replace', 'focus after an autosave');
  },
  async 'menus and switches work from the keyboard'(p) {
    await p.run(`button('Choose résumé version').focus()`);
    await p.key('ArrowDown');
    await p.until(`document.activeElement.getAttribute('role') === 'menuitem'`);
    await p.key('End');
    equal(await p.run('document.activeElement.textContent'), 'Rename this version', 'End');
    await p.key('Escape');
    equal(await p.run('document.activeElement.ariaLabel'), 'Choose résumé version', 'focus after Escape');
    await p.run(`document.querySelector('[role="radiogroup"][aria-label="Editing"] [aria-checked="true"]').focus()`);
    await p.key('ArrowRight');
    await p.until(`!!document.querySelector('iframe[title="Portfolio preview"]')`);
    equal(await p.run('document.activeElement.textContent'), 'Website', 'switched to');
  },
  async 'Ctrl+S and Ctrl+K work while typing on the page'(p) {
    await p.run(`document.querySelector('.resume-paper [contenteditable]').focus();
      document.addEventListener('keydown', (e) => setTimeout(() => (window.handled = e.defaultPrevented)), true)`);
    await p.key('s', { ctrl: true });
    equal(await p.run('window.handled'), true, 'Ctrl+S handled');
    await p.until(`${TOASTS}.includes('Saved')`);
    await p.key('k', { ctrl: true });
    await p.until(`document.activeElement.getAttribute('aria-label') === 'Search actions'`);
  },
  async 'Escape closes the preview from inside the previewed page'(p) {
    await p.run(`button('Website').click()`);
    await p.until(`!!document.querySelector('iframe[title="Portfolio preview"]')`);
    await p.run(`button('Preview').click()`);
    const FRAME = `document.querySelector('iframe[title="Website preview"]')`;
    await p.until(`!!${FRAME}?.contentDocument.querySelector('a')`);
    await p.run(`${FRAME}.contentDocument.querySelector('a').focus()`);
    await p.key('Escape');
    await p.until(`!document.querySelector('[role="dialog"]')`);
  },
  async 'a share link made before an edit is marked as out of date'(p) {
    await p.run(`button('Export').click()`);
    await p.until(`!!document.querySelector('[role="dialog"]')`);
    await p.run(`[...document.querySelectorAll('[role="dialog"] button')].find((b) => b.textContent.includes('Share a private link')).click()`);
    await p.until(`!!button('Create link')`);
    await p.run(`button('Create link').click()`);
    await p.until(`!!document.querySelector('input[aria-label="Share link"]')`);
    const STALE = `document.querySelector('[role="dialog"]').textContent.includes('edited since')`;
    equal(await p.run(STALE), false, 'fresh link marked stale');
    await p.key('Escape');
    await p.rename('Changed');
    await p.run(`button('Export').click()`);
    await p.until(`!!document.querySelector('[role="dialog"]')`);
    await p.run(`[...document.querySelectorAll('[role="dialog"] button')].find((b) => b.textContent.includes('Share a private link')).click()`);
    await p.until(STALE);
    await p.run(`button('Update link').click()`);
    await p.until(`!(${STALE})`);
  },
};

tests['the guide takes a template to a finished résumé'] = Object.assign(async (p) => {
  const guide = `document.querySelector('[aria-label="What to do next"]')`;
  const next = `${guide}?.querySelector('h3')?.textContent`;
  const type = async (id, text) => {
    await p.run(`document.getElementById('${id}').focus()`);
    await p.type(text);
  };
  const design = `[...document.querySelectorAll('h3')].find((h) => h.textContent === 'Classic')?.closest('button')`;
  await p.until(`!!${design}`);
  await p.run(`${design}.click()`);
  await p.until(`${next} === 'Add your name and contact details'`);
  equal(await p.run(`${guide}.textContent.includes('What’s working')`), false, 'praise for sample content');
  await p.run(`button('Review').click()`);
  await p.until(`document.body.textContent.includes('The review starts with your own words')`);

  await p.run(`button('Fill in my details').click()`);
  await p.until(`document.activeElement.id === 'd-name'`);
  await type('d-name', 'Ada Mensah');
  await type('d-email', 'ada@mensah.dev');
  await p.key('Enter');
  await p.until(`document.querySelector('.resume-paper').textContent.includes('Ada Mensah') && ${next} === 'Introduce yourself'`);

  await p.run(`[...${guide}.querySelectorAll('ol button')].find((b) => b.textContent.includes('Show what your work changed')).click()`);
  await p.until(`!!button('Add to my résumé')`);
  equal(await p.run(`button('Add to my résumé').disabled`), true, 'can add an empty line');
  await p.run(`button('Built').click(); document.querySelector('[aria-label="What it was"]').focus()`);
  await p.type('a stock tracker');
  await p.run(`button('used by … people').click()`);
  await p.until(`document.activeElement.id === 'l-result'`);
  equal(await p.run(`button('Add to my résumé').disabled`), true, 'can add an unfilled blank');
  await p.type('40');
  await p.run(`button('Add to my résumé').click()`);
  await p.until(`document.querySelector('.resume-paper').textContent.includes('Built a stock tracker, used by 40 people')`);
  await p.run(`button('Undo').click()`);
  await p.until(`!document.querySelector('.resume-paper').textContent.includes('stock tracker')`);
}, { path: '/resumes' });

tests['new pages open at the top; back and forward return to where you were'] = Object.assign(async (p) => {
  await p.until(`document.documentElement.scrollHeight > 3000`);
  await p.run('document.fonts.ready.then(() => true)'); // a font that arrives later moves the page a little
  await p.run(`document.documentElement.style.scrollBehavior = 'smooth'; window.scrollTo({ top: 2100, behavior: 'instant' })`);
  await sleep(100);
  const left = await p.run('scrollY');
  // Record every painted frame, to catch a page that is shown at the wrong position first
  await p.run(`window.frames_ = []; (function f() { frames_.push([location.pathname, Math.round(scrollY), document.querySelector('h1')?.textContent]); requestAnimationFrame(f); })();
    [...document.querySelectorAll('main a, section a')].find((a) => a.textContent === 'See all templates').click()`);
  await p.until(`document.querySelector('h1').textContent === 'Website templates'`);
  await sleep(200);
  equal(await p.run('scrollY'), 0, 'forward');
  equal(await p.run(`frames_.filter(([, y, h]) => h === 'Website templates' && y !== 0).length`), 0, 'frames of the new page away from the top');
  await p.run('window.scrollTo({ top: 900, behavior: "instant" })');
  await sleep(100);
  await p.run('window.frames_ = []; history.back()');
  await p.until(`location.pathname === '/' && document.querySelector('h1').textContent.startsWith('Write')`);
  await sleep(300);
  equal(await p.run('scrollY'), left, 'back');
  equal(await p.run(`frames_.filter(([, y, h]) => h?.startsWith('Write') && y !== ${Math.round(left)}).length`), 0, 'frames of the previous page at the wrong position');
  await p.run('history.forward()');
  await p.until(`document.querySelector('h1').textContent === 'Website templates' && scrollY === 900`);
  await p.run('history.back()');
  await p.until(`scrollY === ${left}`);
  await p.run('location.reload()');
  await sleep(300);
  await p.until(`document.querySelector('h1')?.textContent.startsWith('Write') && scrollY === ${left}`);
}, { path: '/' });

// Every public page opens without an uncaught error (each test also checks this for the editor)
for (const path of ['/', '/templates', '/resumes', '/projects', '/about']) {
  tests[`${path} opens cleanly`] = Object.assign(async (p) => {
    await p.until(`!!document.querySelector('h1')`);
    await sleep(400);
  }, { path });
}

let failed = 0;
const only = process.argv[2]; // npm run test:browser -- dialogs
const queue = Object.entries(tests).filter(([name]) => !only || name.includes(only));
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let next; (next = queue.shift()); ) {
      const [name, test] = next;
      try {
        const page = test.path ? await newPage(test.path) : await editor();
        await test(page);
        if (page.errors.length) throw new Error(`Uncaught: ${page.errors[0]}`);
        console.log(`  ok    ${name}`);
      } catch (e) {
        failed++;
        console.log(`  FAIL  ${name}\n        ${e.message}`);
      }
    }
  })
);
await send('Browser.close').catch(() => {});
await new Promise((r) => (chrome.exitCode === null ? chrome.once('exit', r) : r()));
await server?.close();
try {
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
} catch {
  /* the browser may still hold a file in its temporary profile */
}
console.log(failed ? `\n${failed} browser test(s) failed.` : '\nAll browser tests passed.');
process.exit(failed ? 1 : 0);
