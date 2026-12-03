import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Injects every built asset into the service worker so the whole app —
 * including pages you haven't opened yet — works offline after one visit.
 */
function precacheManifest() {
  let files = [];
  let outDir = 'dist';
  return {
    name: 'buildit-precache',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    generateBundle(_, bundle) {
      files = Object.keys(bundle).filter((f) => /.(js|css|svg|woff2?)$/.test(f)).map((f) => '/' + f);
    },
    closeBundle() {
      const sw = resolve(outDir, 'sw.js');
      if (!existsSync(sw) || !files.length) return;
      const hash = createHash('sha1').update(files.sort().join('|')).digest('hex').slice(0, 10);
      const src = readFileSync(sw, 'utf8')
        .replace('const PRECACHE = [];', `const PRECACHE = ${JSON.stringify(files)};`)
        .replace("const CACHE = 'buildit-dev';", `const CACHE = 'buildit-${hash}';`);
      writeFileSync(sw, src);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), precacheManifest()],
});
