import { useLayoutEffect, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LogoMark } from './index';
import { cx } from '../lib/utils';
import { useProjects } from '../store/projects';

const LINKS = [
  { to: '/templates', label: 'Websites' },
  { to: '/resumes', label: 'Résumés' },
  { to: '/projects', label: 'My work', count: true },
  { to: '/about', label: 'About' },
];

let lastTab = null; // where the tab was on the previous page (each page mounts its own header)

/** The current page's tab. It joins the page below, and slides over from the previous page's tab. */
function ActiveTab() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const { left, right, top } = el.getBoundingClientRect();
    const from = lastTab;
    if (from && from.top === top && from.left !== left && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.animate([{ left: `${from.left - left}px`, right: `${right - from.right}px` }, { left: 0, right: 0 }], { duration: 380, easing: 'cubic-bezier(.22,.8,.24,1)' });
    }
    return () => {
      const box = el.getBoundingClientRect();
      lastTab = { left: box.left, right: box.right, top: box.top };
    };
  }, []);
  return <span ref={ref} aria-hidden="true" className="nav-tab absolute inset-0 rounded-t-[10px] bg-paper" />;
}

export function SiteHeader() {
  const { projects } = useProjects();
  return (
    <header className="site-header sticky top-0 z-50 bg-ink">
      <div className="mx-auto flex h-[68px] max-w-[1200px] items-center gap-10 px-8">
        <Link to="/" aria-label="BuildIt home" className="-ml-2 flex items-center gap-1 rounded-md pr-2 focus-visible:outline-white">
          <LogoMark className="h-10 w-10" />
          <span className="font-display text-[20px] text-white">BuildIt</span>
        </Link>
        <nav aria-label="Main" className="flex self-end">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                cx(
                  'group relative flex h-[58px] items-center whitespace-nowrap px-5 pb-2.5 text-[15px] font-medium',
                  isActive ? 'text-ink' : 'text-paper-300 hover:text-white focus-visible:-outline-offset-4 focus-visible:outline-white'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? <ActiveTab /> : <span aria-hidden="true" className="absolute inset-x-1 bottom-4 top-1.5 rounded-lg transition-colors group-hover:bg-white/10" />}
                  <span className="relative">{l.label}</span>
                  {l.count && projects.length > 0 && <span className={cx('relative ml-1.5 text-[13px] tabular-nums', isActive ? 'text-ink-600' : 'text-ink-300')}>{projects.length}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <Link to={projects.length ? '/projects' : '/templates'} className="btn btn-md ml-auto h-10 bg-white px-4 text-ink hover:bg-paper-200 focus-visible:outline-white">
          {projects.length ? 'Open my work' : 'Get started'}
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-ink/[0.08] bg-paper">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 py-10 text-[13.5px] text-ink-600 md:flex-row md:items-center md:justify-between md:px-8">
        <div className="flex items-center gap-3">
          <LogoMark className="h-6 w-6" />
          <span>BuildIt, a portfolio and résumé builder</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link to="/templates" className="hover:text-ink">Website templates</Link>
          <Link to="/resumes" className="hover:text-ink">Résumé builder</Link>
          <Link to="/projects" className="hover:text-ink">My work</Link>
          <Link to="/about" className="hover:text-ink">About & privacy</Link>
        </nav>
        <p>
          Made by <Link to="/about" className="font-medium text-ink underline-offset-4 hover:underline">Ram Sharma</Link>
        </p>
      </div>
    </footer>
  );
}

export function BrowserFrame({ children, url = 'yourname.com', className }) {
  return (
    <div className={cx('overflow-hidden rounded-xl border border-ink/15 bg-white shadow-pop', className)}>
      <div className="flex h-8 items-center gap-3 border-b border-ink/10 bg-paper-50 px-3">
        <div className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-ink/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-ink/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-ink/15" />
        </div>
        <div className="mx-auto w-full max-w-[260px] truncate rounded-md bg-ink/[0.05] px-2 py-0.5 text-center font-mono text-[10.5px] text-ink-600">{url}</div>
        <div className="w-[42px]" />
      </div>
      {children}
    </div>
  );
}
