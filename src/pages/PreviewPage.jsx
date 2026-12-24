import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { LuArrowLeft, LuPrinter, LuDownload, LuX } from 'react-icons/lu';
import SiteRenderer, { siteName } from '../sections/SiteRenderer';
import { useProjects } from '../store/projects';
import { useToast } from '../store/toast';
import { buildTokens } from '../lib/theme';
import { buildHtml, exportFilename } from '../lib/exportHtml';
import { useThemeFonts, LoadFailed, Spinner } from '../ui';
import { download, scrollBehavior } from '../lib/utils';

export function usePageBackground(theme) {
  useEffect(() => {
    if (!theme) return;
    const prev = document.body.style.background;
    document.body.style.background = buildTokens(theme).default.bg;
    return () => {
      document.body.style.background = prev;
    };
  }, [theme]);
}

/** Make in-page "#anchor" links scroll smoothly instead of changing the route. */
export function useAnchorScroll() {
  useEffect(() => {
    const onClick = (e) => {
      const a = e.target.closest?.('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href').slice(1);
      if (!id) return;
      const el = document.getElementById(id);
      if (el) {
        e.preventDefault();
        el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
}

export default function PreviewPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const printMode = params.get('print') === '1';
  const projects = useProjects();
  const [project, setProject] = useState(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [bar, setBar] = useState(true);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const saveHtml = async () => {
    setBusy(true);
    try {
      download(exportFilename(project), await buildHtml(project), 'text/html');
    } catch (e) {
      console.error(e);
      toast.error('Couldn’t build the file. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    let alive = true;
    const load = () => projects.get(id).then(
      (p) => alive && (setFailed(false), setProject(p)),
      () => alive && setFailed(true)
    );
    load();
    // Live-update when the editor (in another tab) saves
    const ch = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('buildit') : null;
    if (ch) ch.onmessage = (e) => e.data?.type === 'saved' && e.data.id === id && load();
    return () => {
      alive = false;
      ch?.close();
    };
  }, [id, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  useThemeFonts(project?.theme?.fonts);
  usePageBackground(project?.theme);
  useAnchorScroll();

  useEffect(() => {
    if (!project) return;
    document.title = project.settings?.seo?.title || siteName(project);
    if (printMode) {
      const go = async () => {
        await document.fonts?.ready;
        await Promise.all(Array.from(document.images).map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; }))));
        setTimeout(() => window.print(), 250);
      };
      go();
    }
  }, [project?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (failed && !project) return <LoadFailed onRetry={() => setAttempt((n) => n + 1)} />;
  if (project === undefined) return <div className="flex h-screen items-center justify-center"><Spinner className="h-5 w-5 text-ink-600" /></div>;
  if (project === null) {
    return (
      <div className="flex h-screen items-center justify-center bg-paper p-8 text-center">
        <div>
          <p className="font-display text-4xl text-ink">Nothing to preview.</p>
          <p className="mt-3 text-ink-600">This portfolio isn’t saved in this browser.</p>
          <Link to="/projects" className="btn btn-md btn-primary mt-6">My work</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <SiteRenderer project={project} mode="preview" />
      {bar && !printMode && (
        <div className="no-print fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-xl bg-ink p-1 pl-3 font-sans text-[13px] text-paper-50 shadow-pop">
          <span className="mr-2 hidden text-ink-300 sm:inline">Preview · updates as you edit</span>
          <Link to={`/editor/${project.id}`} className="btn btn-sm text-paper-50 hover:bg-white/10"><LuArrowLeft className="h-4 w-4" /> Editor</Link>
          <button onClick={() => window.print()} className="btn btn-sm text-paper-50 hover:bg-white/10"><LuPrinter className="h-4 w-4" /> PDF</button>
          <button onClick={saveHtml} disabled={busy} className="btn btn-sm text-paper-50 hover:bg-white/10">{busy ? <Spinner /> : <LuDownload className="h-4 w-4" />} HTML</button>
          <button onClick={() => setBar(false)} className="icon-btn text-ink-300 hover:bg-white/10 hover:text-white" aria-label="Hide toolbar"><LuX className="h-4 w-4" /></button>
        </div>
      )}
    </>
  );
}
