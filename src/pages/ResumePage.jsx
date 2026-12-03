import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { LuArrowLeft, LuPrinter, LuFileText } from 'react-icons/lu';
import ResumeDocument from '../resume/ResumeDocument';
import { useResumeFonts } from '../resume/useResumeFonts';
import { useProjects } from '../store/projects';
import { normalizeResume, PAPER, marginOf, resumeToText, letterToText, buildResume } from '../lib/resume';
import { Spinner } from '../ui';
import { download, slugify } from '../lib/utils';

/** Print-ready résumé. Browsers' "Save as PDF" produces selectable, ATS-readable text. */
export default function ResumePage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const printMode = params.get('print') === '1';
  const doc = params.get('doc') === 'letter' ? 'letter' : 'resume';
  const projects = useProjects();
  const [project, setProject] = useState(undefined);

  useEffect(() => {
    let alive = true;
    const load = () => projects.get(id).then((p) => alive && setProject(p));
    load();
    const ch = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('buildit') : null;
    if (ch) ch.onmessage = (e) => e.data?.type === 'saved' && e.data.id === id && load();
    return () => {
      alive = false;
      ch?.close();
    };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const cfg = normalizeResume(project?.resume);
  useResumeFonts(cfg.font);
  const name = project ? buildResume(project).header.name : '';

  useEffect(() => {
    if (!project) return;
    // The PDF file name defaults to the document title
    document.title = `${name || 'Resume'} — ${doc === 'letter' ? 'Cover letter' : 'Résumé'}`;
    if (printMode) {
      (async () => {
        await document.fonts?.ready;
        await Promise.all(Array.from(document.images).map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; }))));
        setTimeout(() => window.print(), 300);
      })();
    }
  }, [project?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (project === undefined) return <div className="flex h-screen items-center justify-center bg-paper-200"><Spinner className="h-5 w-5 text-ink-600" /></div>;
  if (project === null) {
    return (
      <div className="flex h-screen items-center justify-center bg-paper p-8 text-center">
        <div>
          <p className="font-display text-4xl text-ink">No résumé here.</p>
          <p className="mt-3 text-ink-600">This portfolio isn’t saved in this browser.</p>
          <Link to="/projects" className="btn btn-md btn-primary mt-6">My work</Link>
        </div>
      </div>
    );
  }

  const paper = PAPER[cfg.paper] || PAPER.a4;
  return (
    <div className="min-h-screen bg-paper-200 py-10 print:bg-white print:py-0">
      <style>{`
        @page { size: ${paper.css}; margin: ${marginOf(cfg)}mm 0; }
        @media print {
          html, body { background: #fff !important; }
          .resume-paper { padding-top: 0 !important; padding-bottom: 0 !important; min-height: 0 !important; box-shadow: none !important; margin: 0 !important; }
          .resume-exec-header { margin-top: 0 !important; }
          .resume-entry { break-inside: avoid; }
          h2 { break-after: avoid; }
        }
      `}</style>
      <div className="no-print mx-auto mb-6 flex max-w-[816px] items-center justify-between gap-3 px-4">
        <Link to={`/editor/${project.id}`} className="btn btn-sm btn-ghost"><LuArrowLeft className="h-4 w-4" /> Back to editor</Link>
        <div className="flex gap-2">
          <button onClick={() => download(`${slugify(name || 'resume')}-${doc === 'letter' ? 'cover-letter' : 'resume'}.txt`, doc === 'letter' ? letterToText(project) : resumeToText(project))} className="btn btn-sm btn-secondary"><LuFileText className="h-4 w-4" /> Plain text</button>
          <button onClick={() => window.print()} className="btn btn-sm btn-accent"><LuPrinter className="h-4 w-4" /> Save as PDF</button>
        </div>
      </div>
      <p className="no-print mx-auto mb-4 max-w-[816px] px-4 text-[12.5px] text-ink-600">In the print dialog, choose “Save as PDF”, set margins to “Default” and turn off headers and footers.</p>
      <div className="mx-auto w-fit shadow-pop print:shadow-none">
        <ResumeDocument project={project} doc={doc} />
      </div>
    </div>
  );
}
