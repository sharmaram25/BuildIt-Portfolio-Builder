# BuildIt — notes for coding assistants

- React 19 + Vite + Tailwind 3. Client-only; projects persist in IndexedDB (src/lib/storage.js).
- Sections are schema-driven: add a type in src/sections/registry.js (fields + defaults + variants) and a renderer in src/sections/blocks, then register it in SiteRenderer's BLOCKS map.
- Renderers must only use semantic site tokens (bg-site-bg, text-site-muted, …) so contrast stays guaranteed. Run `npm run check:contrast` after touching src/lib/theme.js.
- The résumé is derived from sections (src/lib/resume.js); only presentation lives in project.resume (+ project.resumeVersions).
- All edits go through the editor reducer (src/store/editor.jsx) for undo/redo and autosave.
- App chrome text colours: ink-500 or darker on paper/white; ink-400 is decorative only.
- Run `npm run test:smoke` and `npm run lint` before finishing.
- Canvas editing: render every visible text through `Editable` (src/sections/kit.jsx) — pass `item` for list entries — and wrap list entries in `Item` plus an `AddItem` after the list. Pass `bind` to `Img`/`Avatar` for click-to-replace. Never render editable text as React children; `InlineText` (src/ui/InlineText.jsx) manages the DOM text itself.
- Résumé text goes through `T` in ResumeDocument with a `bind` describing where it's stored; `applyResumeEdit` writes it back.
- Never open new tabs for core actions: print with src/lib/print.jsx, preview with the in-editor PreviewOverlay, and build outward links with `appLink()` / share links that start at the site root.
