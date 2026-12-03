import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { LuArrowRight } from 'react-icons/lu';
import { LogoMark } from './index';
import { cx } from '../lib/utils';
import { useProjects } from '../store/projects';

const LINKS = [
  { to: '/templates', label: 'Websites' },
  { to: '/resumes', label: 'Résumés' },
  { to: '/projects', label: 'My work', count: true },
  { to: '/about', label: 'About' },
];

/**
 * Floating capsule navigation. A soft highlight glides to whichever link you
 * point at and settles back on the current page; the bar tightens on scroll.
 */
export function SiteHeader() {
  const { projects } = useProjects();
  const { pathname } = useLocation();
  const navRef = useRef(null);
  const [pill, setPill] = useState(null); // { left, width, visible }
  const [scrolled, setScrolled] = useState(false);

  const activeEl = () => navRef.current?.querySelector('a[aria-current="page"]');
  const moveTo = (el) => {
    if (!el || !navRef.current) return setPill((p) => (p ? { ...p, visible: false } : null));
    const box = navRef.current.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setPill({ left: r.left - box.left, width: r.width, visible: true });
  };

  useLayoutEffect(() => moveTo(activeEl()), [pathname, projects.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    const onResize = () => moveTo(activeEl());
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <>
      <div className="h-[84px]" aria-hidden="true" />
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-3.5">
        <div
          className={cx(
            'pointer-events-auto flex w-full items-center justify-between gap-4 rounded-full border bg-white/70 backdrop-blur-xl backdrop-saturate-150 transition-[max-width,box-shadow,padding,background-color,border-color] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]',
            scrolled ? 'max-w-[880px] border-ink/10 bg-white/85 py-1.5 pl-2 pr-1.5 shadow-[0_10px_30px_-12px_rgba(22,20,15,0.25),0_1px_0_rgba(22,20,15,0.04)]' : 'max-w-[1160px] border-ink/[0.07] py-2 pl-2.5 pr-2 shadow-[0_1px_0_rgba(22,20,15,0.03)]'
          )}
        >
          <Link to="/" aria-label="BuildIt home" className="group flex items-center gap-2.5 rounded-full py-1 pl-1 pr-3 transition-transform active:scale-95">
            <span className="transition-transform duration-300 ease-[cubic-bezier(.3,1.5,.5,1)] group-hover:-rotate-6 group-hover:scale-105"><LogoMark className="h-8 w-8" /></span>
            <span className="text-[16px] font-semibold tracking-[-0.02em] text-ink">BuildIt</span>
          </Link>

          <nav ref={navRef} aria-label="Main" className="relative hidden items-center sm:flex" onMouseLeave={() => moveTo(activeEl())}>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 rounded-full bg-ink/[0.06] transition-[left,width,opacity] duration-300 ease-[cubic-bezier(.3,1.25,.5,1)]"
              style={{ left: pill?.left ?? 0, width: pill?.width ?? 0, opacity: pill?.visible ? 1 : 0 }}
            />
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                onMouseEnter={(e) => moveTo(e.currentTarget)}
                onFocus={(e) => moveTo(e.currentTarget)}
                className={({ isActive }) =>
                  cx('relative z-[1] flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] transition-[color,transform] duration-150 active:scale-95', isActive ? 'font-medium text-ink' : 'text-ink-600 hover:text-ink')
                }
              >
                {({ isActive }) => (
                  <>
                    {l.label}
                    {l.count && projects.length > 0 && (
                      <span className="rounded-full bg-ink px-1.5 py-px font-mono text-[10px] font-medium text-paper-50">{projects.length}</span>
                    )}
                    {/* Persistent "you are here" marker — stays put while the hover highlight moves */}
                    <span
                      aria-hidden="true"
                      className={cx(
                        'absolute bottom-[3px] left-1/2 h-[4px] w-[4px] -translate-x-1/2 rounded-full bg-flame transition-all duration-300 ease-[cubic-bezier(.3,1.5,.5,1)]',
                        isActive ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                      )}
                    />
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <Link
            to={projects.length ? '/projects' : '/resumes'}
            className="group relative inline-flex h-10 items-center gap-2 overflow-hidden rounded-full bg-ink pl-4 pr-1.5 text-[14px] font-medium text-paper-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_2px_6px_-1px_rgba(22,20,15,0.35)] transition-transform duration-150 hover:bg-ink-800 active:scale-[0.96]"
          >
            {projects.length ? 'Open builder' : 'Start free'}
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-flame transition-transform duration-300 ease-[cubic-bezier(.3,1.5,.5,1)] group-hover:translate-x-0.5 group-hover:-rotate-12">
              <LuArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-ink/[0.08] bg-paper">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 py-10 text-[13.5px] text-ink-600 md:flex-row md:items-center md:justify-between md:px-8">
        <div className="flex items-center gap-3">
          <LogoMark className="h-6 w-6" />
          <span>BuildIt — portfolio & résumé builder. Free and private.</span>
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
