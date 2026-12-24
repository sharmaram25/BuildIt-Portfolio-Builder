import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LuX, LuMonitor, LuTablet, LuSmartphone, LuExternalLink, LuPrinter, LuRotateCcw } from 'react-icons/lu';
import Frame from './Frame';
import SiteRenderer from '../sections/SiteRenderer';
import ResumeDocument from '../resume/ResumeDocument';
import { useResumeFonts } from '../resume/useResumeFonts';
import { buildTokens } from '../lib/theme';
import { normalizeResume, PAPER } from '../lib/resume';
import { appLink } from '../lib/share';
import { printResume, printSite } from '../lib/print';
import { useToast } from '../store/toast';
import { Segmented, Spinner, useThemeFonts, Kbd } from '../ui';
import { cx, scrollBehavior } from '../lib/utils';
import { useDialog } from '../ui/useDialog';
import { usePresence } from '../ui/usePresence';

const WIDTHS = { desktop: null, tablet: 834, mobile: 390 };

function SitePreview({ project, device, replay, onKey }) {
  const [doc, setDoc] = useState(null);
  useThemeFonts(project.theme?.fonts, doc);
  useEffect(() => {
    if (doc) doc.body.style.background = buildTokens(project.theme).default.bg;
  }, [doc, project.theme]);
  // Keys pressed inside the preview never reach the app's own document, so listen there too
  const keyRef = useRef(onKey);
  keyRef.current = onKey;
  useEffect(() => {
    const fn = (e) => keyRef.current(e);
    doc?.addEventListener('keydown', fn);
    return () => doc?.removeEventListener('keydown', fn);
  }, [doc]);
  const width = WIDTHS[device];
  return (
    <div className={cx('mx-auto h-full transition-[width] duration-slow', width ? 'py-5' : 'w-full')} style={width ? { width: width + 2 } : undefined}>
      <div className={cx('h-full overflow-hidden bg-white', width && 'rounded-[22px] border border-ink/15 shadow-panel')}>
        <Frame key={replay} title="Website preview" className="block h-full w-full border-0" onDocument={setDoc}>
          <div
            onClickCapture={(e) => {
              // srcdoc frames resolve "#id" against the app URL, so scroll in-page links here
              const a = e.target.closest?.('a');
              if (!a) return;
              const h = a.getAttribute('href') || '';
              if (h.startsWith('#')) {
                e.preventDefault();
                const target = h.length > 1 ? a.ownerDocument.getElementById(h.slice(1)) : a.ownerDocument.body;
                target?.scrollIntoView({ behavior: scrollBehavior() });
              } else if (!/^(https?:|mailto:|tel:)/i.test(h)) e.preventDefault();
              else a.setAttribute('target', '_blank');
            }}
            onSubmitCapture={(e) => e.preventDefault()}
          >
            <SiteRenderer project={project} mode="preview" />
          </div>
        </Frame>
      </div>
    </div>
  );
}

function ResumePreview({ project, doc }) {
  const cfg = normalizeResume(project.resume);
  const paper = PAPER[cfg.paper] || PAPER.a4;
  useResumeFonts(cfg.font);
  const box = useRef(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1.25, (e.contentRect.width - 48) / paper.widthPx)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [paper.widthPx]);
  return (
    <div ref={box} className="thin-scroll h-full overflow-auto py-8">
      <div className="mx-auto w-fit shadow-pop" style={{ zoom: scale }}>
        <ResumeDocument project={project} doc={doc} />
      </div>
    </div>
  );
}

/** Full-screen preview inside the editor — no new tab, always the latest edits. */
export default function PreviewOverlay({ open, onClose, project, mode, flush, resumeDoc = 'resume' }) {
  const [device, setDevice] = useState('desktop');
  const [replay, setReplay] = useState(0);
  const toast = useToast();

  const dialog = useDialog(open, onClose);
  const { mounted, closing } = usePresence(open);
  const [printing, setPrinting] = useState(false);

  const onDeviceKey = (e) => {
    if (mode === 'site' && !e.metaKey && !e.ctrlKey && /^[123]$/.test(e.key) && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) setDevice({ 1: 'desktop', 2: 'tablet', 3: 'mobile' }[e.key]);
  };
  const deviceKey = useRef(onDeviceKey);
  deviceKey.current = onDeviceKey;
  useEffect(() => {
    if (!open) return;
    const fn = (e) => deviceKey.current(e);
    document.addEventListener('keydown', fn);
    return () => document.removeEventListener('keydown', fn);
  }, [open]);

  if (!mounted) return null;

  const openTab = async () => {
    if (!(await flush())) return toast.error('Your latest changes aren’t saved yet, so a new tab would show an older version.');
    window.open(appLink(mode === 'resume' ? `/resume/${project.id}` : `/preview/${project.id}`), '_blank', 'noopener');
  };
  const print = async () => {
    setPrinting(true);
    try {
      await (mode === 'resume' ? printResume(project, resumeDoc) : printSite(project));
    } catch (e) {
      console.error(e);
      toast.error('Couldn’t open the print dialog. Try again, or use your browser’s print command.');
    } finally {
      setPrinting(false);
    }
  };

  return createPortal(
    <div ref={dialog} tabIndex={-1} className={cx('fixed inset-0 z-[80] flex flex-col bg-paper-200 outline-none', closing ? 'animate-scale-out' : 'animate-scale-in')} inert={closing} role={closing ? undefined : 'dialog'} aria-modal="true" aria-label="Preview">
      <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-ink/10 bg-white px-3">
        <div className="flex items-center gap-3 pl-1">
          <span className="text-[14px] font-semibold text-ink">{mode === 'resume' ? (resumeDoc === 'letter' ? 'Cover letter preview' : 'Résumé preview') : 'Website preview'}</span>
          <span className="hidden text-[12px] text-ink-600 lg:inline">Exactly what visitors and recruiters will see</span>
        </div>
        {mode === 'site' && (
          <div className="absolute left-1/2 -translate-x-1/2">
            <Segmented
              value={device}
              onChange={setDevice}
              label="Preview device"
              className="w-[300px]"
              options={[
                { value: 'desktop', label: 'Desktop', icon: LuMonitor, title: 'Desktop (1)' },
                { value: 'tablet', label: 'Tablet', icon: LuTablet, title: 'Tablet, 834px (2)' },
                { value: 'mobile', label: 'Phone', icon: LuSmartphone, title: 'Phone, 390px (3)' },
              ]}
            />
          </div>
        )}
        <div className="flex items-center gap-1">
          {mode === 'site' && project.theme?.motion !== 'none' && (
            <button className="btn btn-sm btn-ghost" onClick={() => setReplay((r) => r + 1)} title="Replay scroll animations"><LuRotateCcw className="h-4 w-4" /> <span className="hidden xl:inline">Replay</span></button>
          )}
          <button className="btn btn-sm btn-ghost" onClick={print} disabled={printing}>{printing ? <Spinner /> : <LuPrinter className="h-4 w-4" />} {printing ? 'Preparing…' : 'PDF'}</button>
          <button className="btn btn-sm btn-ghost" onClick={openTab} title="Open in a new tab"><LuExternalLink className="h-4 w-4" /> <span className="hidden xl:inline">New tab</span></button>
          <span className="mx-1 h-5 w-px bg-ink/10" aria-hidden="true" />
          <button className="btn btn-sm btn-primary" onClick={onClose}>
            <LuX className="h-4 w-4" /> Close <Kbd>Esc</Kbd>
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        {mode === 'resume' ? <ResumePreview project={project} doc={resumeDoc} /> : <SitePreview project={project} device={device} replay={replay} onKey={(e) => (e.key === 'Escape' ? onClose() : onDeviceKey(e))} />}
      </div>
    </div>,
    document.body
  );
}
