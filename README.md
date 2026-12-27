<div align="center">

# BuildIt

**A portfolio website and résumé builder that runs entirely in your browser.**

Write your experience once and get two outputs that stay in sync: a fast personal website and a recruiter-ready résumé.
No account, no server, nothing uploaded.

![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Vite 6](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)
![Tailwind CSS 3](https://img.shields.io/badge/Tailwind_CSS-3-38bdf8?logo=tailwindcss&logoColor=white)
![WCAG AA](https://img.shields.io/badge/contrast-WCAG_AA_verified-15803d)
![Works offline](https://img.shields.io/badge/works-offline-16140f)

<img src="docs/screenshots/home.png" alt="BuildIt home page: a headline, and a form that updates a live website preview as you type" width="100%">

</div>

---

## Why I built it

Most people with good work never get round to a portfolio, and many keep a résumé that's two jobs out of date. Website builders want a subscription, templates expect you to write code, and résumé tools lock your data in.

BuildIt treats your career as **one source of truth**. Your roles, projects, skills and writing live in a single structured document. BuildIt renders it as a website and as a résumé, and tells you when either could be stronger.

## Highlights

- **Always a next step.** A guide beside the page takes you from the template's example to your own site and résumé, says why each step matters, and only counts your own content.
- **One story, two outputs.** Edit a job once and it updates on your website and every version of your résumé.
- **Click and type, everywhere.** Every piece of text on the website canvas is editable in place: headings, project and job entries, quotes, prices, FAQs and button labels. You can reorder, duplicate or delete list entries on the page and replace images with a click. On the résumé paper, bullets work like a real document: Enter starts a new one and Backspace removes it.
- **Colour that can't go wrong.** Pick any colour you like. Text shades are corrected automatically, and 24,480 automated checks prove every combination meets WCAG AA.
- **Exports that look identical everywhere.** A published site is one HTML file with its fonts, images, styles and motion built in. It's verified to render correctly with the network switched off and with JavaScript disabled.
- **Résumés built for real applications.** Keep a version per job, match it against a job posting's keywords, get a writing review with one-click fixes, fit it to one page automatically, and send it with a matching cover letter.
- **Private by design.** No account and no backend. Data lives in IndexedDB on your device, and the app keeps working offline after one visit.

## Screenshots

| | |
|---|---|
| <img src="docs/screenshots/try-it.png" alt="Home page demo showing a live website preview updated with a typed name, forest accent and soft serif type"> **Try it live.** Type a name, pick a colour and font, and flip between website and résumé. | <img src="docs/screenshots/editor.png" alt="Editor with page outline, live canvas and section inspector"> **The editor.** Page outline, a real browser canvas, and a schema-driven inspector. |
| <img src="docs/screenshots/resume.png" alt="Modern two-column résumé with a QR code linking to the portfolio"> **Résumé mode.** Same content as a print-ready document, with an optional QR code. | <img src="docs/screenshots/job-match.png" alt="Job posting match showing 81% keyword coverage with GraphQL and Elixir missing"> **Tailor to a job.** Paste a posting to see covered and missing keywords. |
| <img src="docs/screenshots/theme.png" alt="Theme panel with a custom pink accent automatically tuned for contrast"> **Any colour, always readable.** Custom accents are contrast-corrected live. | <img src="docs/screenshots/resume-executive.png" alt="Executive résumé design with a teal header band"> **Eight résumé designs.** Classic, Modern, Compact (ATS), Executive, Minimal, Timeline, Sidebar and Elegant — switch with live thumbnails of your own content. |
| <img src="docs/screenshots/find-replace.png" alt="Find and replace dialog previewing three replacements in context"> **Find & replace** across everything, applied as one undo step. | <img src="docs/screenshots/device-preview.png" alt="Phone-width preview of a portfolio in the editor"> **True device preview** using real responsive breakpoints. |
| <img src="docs/screenshots/templates.png" alt="Grid of website templates rendered live"> **Seventeen career templates**, each with a website and a résumé — from engineers and designers to nurses, musicians, architects and founders. | <img src="docs/screenshots/command-palette.png" alt="Command palette searching résumé actions"> **Command palette** (Ctrl/⌘ K) for every action. |

## Features

### Portfolio builder
- **28 section types:** hero, profile, about, projects, experience, education, skills, services, pricing, testimonials, stats, logos, writing, gallery, video, timeline, FAQ, call to action, contact form, newsletter, map, team and more. Each has several layouts.
- **Theme engine:** 10 accents or any custom colour, 10 type pairings, light or dark, cool or warm neutrals, corner and button styles, content width, and scroll-reveal motion (none, subtle or expressive). Visitors who prefer reduced motion never see the motion.
- **Section styling:** four contrast-safe background tones, or a background photo under an automatic scrim.
- **Image focal points:** click the important part of a photo and every crop keeps it in view.
- **Working contact forms** through Formspree, Getform or Basin (with a spam trap), or a `mailto:` fallback. Newsletter sign-ups connect to Buttondown, ConvertKit and similar.
- **SEO and sharing:** page title and description with a live search-result preview, Open Graph tags, an auto-generated favicon, and JSON-LD `Person` data.
- **Pre-flight checklist:** catches leftover sample text, single entries left over from the template, placeholder emails, images without alt text, buttons that go nowhere, links to sections that are missing or hidden, and missing descriptions.

### Résumé builder
- **Your details, once.** One short form replaces the example person on the website and the résumé.
- **Strong-line helper:** pick what you did and what changed, and BuildIt puts it together as one clear line. It can also rewrite a weak line from the review.
- **Generated from your portfolio content.** Sections hidden on the website can still appear on the résumé.
- **Edit on the page.** Names, headlines, roles, dates, bullets, skills, section headings and the cover letter are all click-to-type on the paper itself. Website content changes everywhere; the headline, summary and headings can differ per version.
- **Eight designs**, switchable from a strip of live thumbnails, A4 or US Letter, with live page breaks, density, text size and margins.
- **Fit to 1 or 2 pages** measures the real document at progressively tighter settings and keeps the gentlest one that fits.
- **Versions per application,** each with its own headline, summary, section order, design and accent. Hover any entry to hide it from that version only.
- **Job-posting match:** extracts the terms a posting emphasises and shows which your résumé covers. Adding a missing skill takes one click.
- **Writing review:** flags weak openers ("Responsible for…"), lines without measurable results, first person, clichés, present tense in past roles, repeated verbs and mixed date formats. Tense and first-person problems have a one-click fix, and **Show me** jumps to the exact line on the page.
- **Cover letters** in the same design, with an editable draft assembled from your own summary, latest role and skills.
- **Exports:** PDF (with selectable, ATS-readable text, printed in place so there's no new tab or popup blocker), plain text, Markdown and [JSON Resume](https://jsonresume.org). You can also import JSON Resume to generate both a résumé and a website.

### Editor experience
- **Style from the canvas.** The selected section’s toolbar switches its layout and background in place. Shift + L cycles layouts, and reordering animates smoothly.
- **See before you add.** Hovering a section type in the Add panel shows it live in your theme.
- **A tactile résumé desk.** Live thumbnails of all eight designs sit above the paper. Hover a section to reorder it or leave it off this version. Hover an entry to move or hide it, and add entries right under each list. Zoom with the toolbar or Ctrl + scroll.
- **Full-screen preview** inside the editor (P) with desktop, tablet and phone widths, working in-page links and real scroll animations.
- Autosave, 100-step undo with keystrokes merged into meaningful steps, and named or automatic **version history**.
- **Command palette**, a full keyboard shortcut map, and a first-run guided tour you can replay.
- **Copy and paste sections between portfolios**, plus find & replace that never touches links, images or focal points.
- **Multi-tab safety:** editing the same portfolio in two tabs pauses saving and asks which version to keep, instead of silently overwriting.
- **Honest save status:** if the browser can't store your work, the editor says so, keeps retrying, offers a backup file, and warns you before you leave.
- Private **share links** that carry the whole site, compressed, in the URL fragment (never sent to a server). Uploaded images are shrunk for the link, there's a QR code for short links, and you get a warning if the link points at `localhost`.

## Engineering highlights

The parts I'm most proud of, and the problems behind them.

### A theme engine that can't produce unreadable text
Section components never use raw colours. They use semantic tokens (`bg-site-bg`, `text-site-muted`, `bg-site-accent`…) backed by CSS variables, which [`lib/theme.js`](src/lib/theme.js) generates for each of four background tones. For custom colours, `deriveAccent()` picks the label colour first, then pushes the fill and text shades away from it until every pairing clears AA with headroom. [`scripts/check-contrast.mjs`](scripts/check-contrast.mjs) checks text, muted text, links, buttons and tinted chips across every preset, mode, neutral and tone, plus 160 random and edge-case custom colours. That comes to 24,480 checks, all passing.

### One renderer, three targets
The same React components render the editing canvas, the live preview, and the exported static HTML (via `renderToStaticMarkup`). Interactive pieces degrade to native HTML: FAQ uses `<details>`, the mobile nav uses `<details>`, and contact forms are plain `<form>` posts. So the exported site needs no framework at runtime.

### Real device preview
The canvas is an `<iframe>` that React renders into through a portal. The app's stylesheets, including Vite's HMR updates and loaded fonts, are mirrored into the frame by a `MutationObserver`. As a result, phone and tablet previews trigger genuine CSS media queries rather than simulated ones. On narrow screens the desktop view renders at a 1100 px virtual viewport and scales to fit.

### Schema-driven sections
[`sections/registry.js`](src/sections/registry.js) declares every section's fields, defaults and layout variants. The inspector UI is generated from that schema, including lists with drag-to-reorder, tags, image upload with automatic resizing, focal points and inline validation. Adding a section type takes one schema entry and one component.

### Exports that look the same for everyone
[`lib/exportHtml.js`](src/lib/exportHtml.js) builds the file in four steps:
1. Renders the site and **prunes the compiled CSS** to the rules the markup actually uses. It tests each selector against the parsed document, with pseudo-classes and Tailwind's escaped colons handled.
2. Downloads the theme's Google Fonts CSS and **inlines the Latin font files** as data URLs.
3. Fetches remote images and **re-encodes them** at web-appropriate sizes.
4. Adds a tiny, dependency-free reveal script that leaves content visible without JavaScript.

I verified the result by loading exports with every network request blocked and confirming the theme fonts actually rendered.

### A résumé engine and print pipeline
The résumé is derived from section data in [`lib/resume.js`](src/lib/resume.js). Only presentation settings are stored per version. Documents render at true paper width. Page breaks are estimated from measured content height, and `@page` margins replace on-screen padding when printing, so every page gets the same margins.

### Local text analysis
- [`lib/jobmatch.js`](src/lib/jobmatch.js) extracts weighted keywords and phrases from a job posting, boosting technical tokens such as `C++`, `CI/CD` and `Node.js`, then scores coverage against the résumé text.
- [`lib/writing.js`](src/lib/writing.js) runs résumé-specific heuristics, including tense correction with irregular verbs (Lead → Led, Build → Built).

Both are pure functions with no network calls.

### State, persistence and resilience
- **Edits:** every change goes through one reducer with undo/redo. Rapid edits to the same field merge into a single history step.
- **Saving:** [`lib/saver.js`](src/lib/saver.js) writes one save at a time, never reports "Saved" before the write has finished, and retries after a failure. localStorage is used only when IndexedDB can't be opened at all. Restore points live in a separate object store.
- **Multiple tabs:** `BroadcastChannel` drives the live-updating preview tab and the multi-tab conflict detection.
- **Failure containment:** each section is wrapped in an error boundary. Images fall back gracefully, and a stale code chunk after a deploy triggers one automatic reload.

### Offline support
A small custom Vite plugin ([`vite.config.js`](vite.config.js)) injects every built asset and a content hash into [`public/sw.js`](public/sw.js) at build time. The service worker uses network-first for navigations and stale-while-revalidate for assets and fonts. It ignores `Vary` when matching, because module requests carry an `Origin` header that the precached copies don't.

### Accessibility
- WCAG AA contrast is enforced by construction, not by convention.
- Semantic HTML and ARIA throughout: `role="switch"`, `role="slider"` for the focal-point picker, and `aria-current` in navigation.
- One motion system for the whole app (a single easing curve, with exits faster than entrances) that respects `prefers-reduced-motion`.
- Dialogs hold keyboard focus and return it when they close; menus and option groups support arrow keys.
- Keyboard access to every feature, including a keyboard-adjustable focal point.
- New pages open at the top, and Back returns to the exact scroll position.

## Architecture

```mermaid
flowchart LR
  subgraph Store["Your device"]
    IDB[(IndexedDB<br/>projects · versions)]
  end
  P["Project<br/>sections · theme · settings · résumé versions"]
  R["Section registry<br/>schemas · defaults · variants"]
  IDB <--> P
  R --> I["Inspector<br/>(generated UI)"]
  I --> P
  P --> S["SiteRenderer"]
  S --> C["Canvas<br/>iframe + portal"]
  S --> V["Preview / share link"]
  S --> X["Static export<br/>CSS pruning · font & image embedding"]
  P --> E["Résumé engine"]
  E --> D["Résumé & cover letter<br/>print · PDF"]
  E --> T["Text · Markdown · JSON Resume"]
  E --> A["Job match · writing review"]
```

## Tech stack

| | |
|---|---|
| UI | React 19, React Router 7 |
| Styling | Tailwind CSS 3 with a CSS-variable token layer |
| Build | Vite 6, plus a custom precache plugin |
| Drag and drop | @hello-pangea/dnd |
| Other | react-icons, qrcode-generator |
| Storage | IndexedDB (localStorage fallback) |

There are just **six runtime dependencies** and no backend. Everything else is written for this project, about 14,300 lines across 77 modules.

## Getting started

Requires Node.js 18 or later.

```bash
npm install
npm run dev          # http://localhost:5173
```

```bash
npm run build        # production build in dist/ (includes the offline service worker)
npm run preview      # serve the production build locally
```

The builder is designed for screens 1024 px and wider. Smaller screens see a clear notice. Published sites, previews and résumés are fully responsive.

## Deploying

BuildIt is a static site with no backend. It's set up for **Cloudflare** in [`wrangler.jsonc`](wrangler.jsonc), which serves `dist/` and answers deep links such as `/editor/:id` with the app. Response headers are in [`public/_headers`](public/_headers).

**From GitHub (deploys on every push):** in the Cloudflare dashboard, create a Worker from this repository. Keep its name as `buildit-portfolio-builder`, and set the build command to `npm run build` and the deploy command to `npx wrangler deploy`.

**From your computer:**

```bash
npx wrangler@4 login          # once
npm run deploy
npm run preview:cloudflare    # optional: try the build on Cloudflare's runtime first
```

Projects are saved per web address. When BuildIt moves to a new address, work saved at the old one doesn't come along: open the old site, download **Export → Backup (.json)** and import it at the new one. Moving a custom domain keeps the address, so saved work stays.

Other static hosts work too if they serve `index.html` for unknown paths. `vercel.json` covers Vercel.

Links the app hands out work even without any of that. Share links (`/?view#…`) and preview links (`/?go=/preview/…`) point at the site root, which every host serves, and then hop to the right page. After the first visit, the service worker serves the app for any path.

Share links contain the address the app was opened from. Make them from the deployed site, not from `localhost` (the export dialog warns you if you try).

## Quality checks

```bash
npm run lint             # ESLint
npm run check:contrast   # 24,480 WCAG AA contrast checks across every theme combination
npm run test:smoke       # server-side render of every template, section, variant and résumé design
npm run build && npm run test:browser   # real-browser tests of saving, tabs, dialogs, links and scrolling
```

The browser tests drive an installed Chrome or Edge directly, with no extra packages. They need Node.js 22 or later; set `CHROME_PATH` if the browser isn't found.

The smoke suite renders all 17 templates in edit, preview and export modes and in light and dark themes. It renders every section type in every layout and tone, with sample and empty data, and every résumé design on both paper sizes. It also covers:
- JSON round-trips, legacy-data migration and JSON Resume conversion
- job matching and the writing review
- find & replace, including that links and focal points are never altered
- QR rendering
- a check that markdown links can't inject `javascript:` URLs

## Project structure

```
src/
  sections/   registry (schemas), templates, SiteRenderer, kit (shared primitives), blocks/
  resume/     résumé document & designs, paper canvas, panel, QR code, thumbnails
  editor/     canvas (iframe), inspector, fields, panels, export, history, find & replace,
              command palette, guided tour
  pages/      landing, templates, résumés, dashboard, editor, preview, résumé print, shared view, about
  store/      projects (IndexedDB), editor reducer with history & autosave, toasts
  lib/        theme & contrast, storage, export, share links, health checks, résumé,
              job match, writing review, guide, sample detection, JSON Resume, find & replace, clipboard
scripts/      contrast checker, smoke tests, browser tests
public/       service worker, icons, manifest
docs/         screenshots
```

## Privacy

- Projects are stored in your browser's IndexedDB. There is no account and no server. Use **Export → Backup (.json)** to move work between browsers.
- Share links keep the site in the URL fragment, which browsers never send to servers.
- Job descriptions and résumé text are analysed on your device.
- Exported sites embed their fonts and images by default. Video embeds and maps load from their providers.

## Ideas for next steps

- One-click deploy to Cloudflare Pages or GitHub Pages with a user-supplied token
- Optional short share links (a tiny serverless store for the compressed payload) for apps that cut off long URLs
- Multi-page sites (for example, a page per case study)
- Optional cloud sync with end-to-end encryption
- More résumé designs, including right-to-left layouts

## Author

Designed and built by **Ram Sharma**, full-stack developer.

[Portfolio](https://portfolio-ram-sharma.netlify.app/) · [GitHub](https://github.com/sharmaram25) · [LinkedIn](https://www.linkedin.com/in/ram-sharma-20rs02)

<sub>All people and companies in the templates and screenshots are fictional.</sub>
