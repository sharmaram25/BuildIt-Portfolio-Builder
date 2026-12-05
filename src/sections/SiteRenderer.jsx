import { Component, useEffect, useMemo, useRef } from 'react';
import { LuMenu } from 'react-icons/lu';
import { SiteContext } from './kit';
import { buildTokens, rootStyle, toneStyle } from '../lib/theme';
import { getDef } from './registry';
import { SOCIAL_PLATFORMS } from './icons';
import { href, isExternal } from '../lib/utils';
import { Hero, Profile, About } from './blocks/intro';
import { Projects, Services, Pricing, Skills } from './blocks/work';
import { Experience, Education, Timeline, Achievements, Team } from './blocks/career';
import { Testimonials, Stats, Logos } from './blocks/proof';
import { Writing, Gallery, Video, ImageBlock, TextBlock } from './blocks/media';
import { Contact, SocialLinks, Newsletter, MapLocation, CallToAction, FAQ, Divider, Spacer } from './blocks/contact';

export const BLOCKS = {
  hero_banner: Hero,
  personal_info: Profile,
  about: About,
  skills: Skills,
  projects: Projects,
  experience: Experience,
  education: Education,
  timeline: Timeline,
  services: Services,
  pricing: Pricing,
  testimonials: Testimonials,
  stats: Stats,
  achievements: Achievements,
  logos: Logos,
  blog_posts: Writing,
  gallery: Gallery,
  video_showcase: Video,
  image_block: ImageBlock,
  text_block: TextBlock,
  faq: FAQ,
  cta: CallToAction,
  contact: Contact,
  social_links: SocialLinks,
  newsletter: Newsletter,
  map_location: MapLocation,
  team: Team,
  divider: Divider,
  spacer: Spacer,
};

export function siteName(project) {
  const s = project.settings?.siteName?.trim();
  if (s) return s;
  const profile = project.sections.find((x) => x.type === 'personal_info');
  return profile?.data?.name || project.name || 'Portfolio';
}

function navItems(project) {
  return project.sections
    .filter((s) => !s.hidden && s.style?.inNav && s.style?.anchor)
    .map((s) => {
      // Menus should be short: use the section title only if it's brief, else the block name
      const t = (s.data?.title || '').trim();
      const label = s.style.navLabel?.trim() || (t && t.length <= 16 ? t : getDef(s.type)?.label);
      return { id: s.id, label, href: `#${s.style.anchor}` };
    });
}

function Nav({ project, tokens }) {
  const nav = project.settings?.nav || {};
  if (nav.show === false) return null;
  const items = navItems(project);
  const ctaLabel = nav.ctaLabel?.trim();
  const ctaHref = href(nav.ctaHref) || '#contact';
  return (
    <header style={toneStyle(tokens, 'default')} className="sticky top-0 z-40 border-b border-site-border bg-site-bg/90 text-site-text backdrop-blur-md supports-[backdrop-filter]:bg-site-bg/75">
      <div className="mx-auto flex h-16 w-full max-w-site items-center justify-between gap-6 px-6 md:px-10">
        <a href="#top" className="site-heading truncate text-lg">{siteName(project)}</a>
        <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
          {items.map((i) => (
            <a key={i.id} href={i.href} className="text-[14.5px] text-site-muted transition-colors hover:text-site-text">{i.label}</a>
          ))}
          {ctaLabel && (
            <a href={ctaHref} className="site-btn site-btn-primary !px-4 !py-2 text-[14px]" {...(isExternal(ctaHref) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{ctaLabel}</a>
          )}
        </nav>
        {(items.length > 0 || ctaLabel) && (
          <details className="group relative md:hidden">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-site-sm border border-site-border [&::-webkit-details-marker]:hidden" aria-label="Menu">
              <LuMenu aria-hidden="true" className="h-5 w-5" />
            </summary>
            <nav aria-label="Mobile" className="absolute right-0 top-12 w-56 rounded-site border border-site-border bg-site-bg p-2 shadow-xl">
              {items.map((i) => (
                <a key={i.id} href={i.href} className="block rounded-site-sm px-3 py-2.5 text-[15px] hover:bg-site-card">{i.label}</a>
              ))}
              {ctaLabel && <a href={ctaHref} className="mt-1 block rounded-site-sm bg-site-accent px-3 py-2.5 text-center text-[15px] font-medium text-site-accent-fg">{ctaLabel}</a>}
            </nav>
          </details>
        )}
      </div>
    </header>
  );
}

function Footer({ project, tokens }) {
  const f = project.settings?.footer || {};
  if (f.show === false) return null;
  const social = project.sections.find((s) => s.type === 'social_links' && !s.hidden);
  const links = (social?.data?.items || []).filter((l) => l.url);
  const year = new Date().getFullYear();
  return (
    <footer style={toneStyle(tokens, 'default')} className="border-t border-site-border bg-site-bg text-site-text">
      <div className="mx-auto flex w-full max-w-site flex-col gap-6 px-6 py-10 text-[14px] text-site-muted md:flex-row md:items-center md:justify-between md:px-10">
        <div>
          <p>© {year} {siteName(project)}{f.text ? ` · ${f.text}` : ''}</p>
          {f.credit !== false && <p className="mt-1">Made with BuildIt</p>}
        </div>
        <div className="flex items-center gap-5">
          {links.slice(0, 6).map((l) => {
            const p = SOCIAL_PLATFORMS[l.platform] || SOCIAL_PLATFORMS.other;
            const Icon = p.icon;
            return (
              <a key={l.id} href={href(l.url)} target="_blank" rel="noopener noreferrer" className="hover:text-site-text" aria-label={p.label}>
                <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
              </a>
            );
          })}
          <a href="#top" className="hover:text-site-text">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}

/**
 * Renders a full portfolio site.
 * mode: 'edit' | 'preview' | 'export'
 * wrapSection: optional (section, node, index) => node — used by the editor canvas
 * editor: canvas editing API ({ data, item, itemOp, select, selectedId, pickImage }) in edit mode
 */
/** Keeps one faulty section from taking down the whole page. */
class SectionBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err) {
    console.warn('Section failed to render:', this.props.type, err);
  }
  componentDidUpdate(prev) {
    if (this.state.failed && prev.section !== this.props.section) this.setState({ failed: false });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.mode !== 'edit') return null;
    return (
      <div className="mx-6 my-6 rounded-lg border border-dashed border-amber-400 bg-amber-50 p-5 font-sans text-[13px] text-amber-950">
        This section couldn’t be displayed. Try undoing your last change, or edit its content in the panel.
      </div>
    );
  }
}

/** Reveal sections as they scroll into view (preview & export only). */
function useReveal(rootRef, enabled) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;
    const doc = root.ownerDocument;
    const win = doc.defaultView;
    if (!win?.IntersectionObserver || win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    // Anything already on screen is shown immediately, so nothing flashes on load
    root.querySelectorAll('[data-reveal]').forEach((el) => {
      if (el.getBoundingClientRect().top < win.innerHeight * 0.95) el.classList.add('is-in');
    });
    doc.documentElement.classList.add('js-motion');
    const io = new win.IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add('is-in'), io.unobserve(e.target))),
      { rootMargin: '0px 0px -6% 0px' }
    );
    root.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => io.observe(el));
    return () => io.disconnect();
  });
}

export default function SiteRenderer({ project, mode = 'preview', wrapSection, className = '', editor, motion = true }) {
  const tokens = useMemo(() => buildTokens(project.theme), [project.theme]);
  const style = useMemo(() => rootStyle(project.theme), [project.theme]);
  const ctx = useMemo(() => ({ mode, tokens, project, edit: mode === 'edit' ? editor : null }), [mode, tokens, project, editor]);
  const sections = mode === 'edit' ? project.sections : project.sections.filter((s) => !s.hidden);
  const rootRef = useRef(null);
  const motionLevel = project.theme?.motion || 'subtle';
  const animate = motion && mode !== 'edit' && motionLevel !== 'none';
  useReveal(rootRef, animate);

  return (
    <SiteContext.Provider value={ctx}>
      <div ref={rootRef} id="top" className={`site-root min-h-full ${className}`} style={style} data-motion={animate || mode === 'export' ? motionLevel : undefined}>
        <Nav project={project} tokens={tokens} />
        <main>
          {sections.map((s, i) => {
            const Block = BLOCKS[s.type];
            if (!Block) return null;
            const node = (
              <SectionBoundary key={s.id} type={s.type} section={s} mode={mode}>
                <Block section={s} />
              </SectionBoundary>
            );
            return wrapSection ? wrapSection(s, node, i) : node;
          })}
        </main>
        <Footer project={project} tokens={tokens} />
      </div>
    </SiteContext.Provider>
  );
}
