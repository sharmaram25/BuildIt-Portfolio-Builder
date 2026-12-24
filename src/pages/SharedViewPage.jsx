import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuCopyPlus, LuX } from 'react-icons/lu';
import SiteRenderer, { siteName } from '../sections/SiteRenderer';
import { decodeProject } from '../lib/share';
import { normalizeProject } from '../lib/projects';
import { useProjects } from '../store/projects';
import { useToast } from '../store/toast';
import { useThemeFonts, Spinner, LogoMark } from '../ui';
import { usePageBackground, useAnchorScroll } from './PreviewPage';

export default function SharedViewPage() {
  const [state, setState] = useState({ status: 'loading' });
  const [bar, setBar] = useState(true);
  const { importProjectObject } = useProjects();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const load = (toTop) => {
      const payload = window.location.hash.slice(1);
      decodeProject(payload)
        .then((raw) => {
          const project = normalizeProject(raw);
          setState({ status: 'ok', project });
          document.title = project.settings?.seo?.title || siteName(project);
          if (toTop) window.scrollTo({ top: 0, behavior: 'instant' });
        })
        .catch((e) => setState({ status: 'error', message: e.message }));
    };
    load();
    // Pasting a different share link into the same tab only changes the fragment
    // (in-page anchors such as #contact also change it, so only react to real payloads)
    const onHash = () => /^[zj][\w-]{40,}$/.test(window.location.hash.slice(1)) && load(true);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const project = state.project;
  useThemeFonts(project?.theme?.fonts);
  usePageBackground(project?.theme);
  useAnchorScroll();

  if (state.status === 'loading') return <div className="flex h-screen items-center justify-center"><Spinner className="h-5 w-5 text-ink-600" /></div>;
  if (state.status === 'error') {
    return (
      <div className="flex h-screen items-center justify-center bg-paper p-8 text-center">
        <div className="max-w-md">
          <p className="font-display text-4xl text-ink">This link didn’t open.</p>
          <p className="mt-3 text-ink-600">{state.message} Links can break if they’re cut off when pasted. Ask the sender for the full link.</p>
          <Link to="/" className="btn btn-md btn-primary mt-6">Go to BuildIt</Link>
        </div>
      </div>
    );
  }

  const saveCopy = async () => {
    try {
      const p = await importProjectObject(project, `${siteName(project)} (shared copy)`);
      toast.success('Saved to My work');
      navigate(`/editor/${p.id}`);
    } catch {
      toast.error('Couldn’t save a copy. This browser’s storage may be full or turned off.');
    }
  };

  return (
    <>
      <SiteRenderer project={project} mode="preview" />
      {bar && (
        <div className="no-print fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl bg-ink p-1 pl-2.5 font-sans text-[13px] text-paper-50 shadow-pop">
          <LogoMark className="h-5 w-5" />
          <span className="hidden text-ink-300 sm:inline">Shared with BuildIt</span>
          <button onClick={saveCopy} className="btn btn-sm text-paper-50 hover:bg-white/10"><LuCopyPlus className="h-4 w-4" /> Save a copy</button>
          <button onClick={() => setBar(false)} className="icon-btn text-ink-300 hover:bg-white/10 hover:text-white" aria-label="Hide"><LuX className="h-4 w-4" /></button>
        </div>
      )}
    </>
  );
}
