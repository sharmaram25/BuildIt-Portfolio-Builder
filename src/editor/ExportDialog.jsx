import { useEffect, useState } from 'react';
import { LuDownload, LuPrinter, LuLink, LuFileJson, LuCopy, LuCheck, LuCircleAlert, LuChevronRight, LuFileText, LuExternalLink, LuShare2, LuQrCode } from 'react-icons/lu';
import QrCode from '../resume/QrCode';
import { resumeToText, resumeToMarkdown, buildResume } from '../lib/resume';
import { toJsonResume } from '../lib/jsonresume';
import { Collapse, Modal, Spinner } from '../ui';
import { useToast } from '../store/toast';
import { buildSite, exportFilename } from '../lib/exportHtml';
import { Toggle } from '../ui';
import { buildShareLink } from '../lib/share';
import { exportProjectJSON } from '../lib/projects';
import { analyse } from '../lib/health';
import { download, bytes, cx, slugify } from '../lib/utils';

const HOSTS = [
  { name: 'Cloudflare Pages', steps: 'Rename the file to index.html and put it in a folder. In the Cloudflare dashboard, create a Pages project with direct upload and drop the folder in. Free, and works with a custom domain.' },
  { name: 'Netlify Drop', steps: 'Rename the file to index.html, put it in a folder, and drag the folder onto app.netlify.com/drop. You get a live URL in seconds, for free.' },
  { name: 'GitHub Pages', steps: 'Create a repository, upload the file as index.html, then turn on Pages in Settings → Pages. Free, and works with a custom domain.' },
  { name: 'Your own hosting', steps: 'Upload index.html to your web host’s public folder (often public_html) with their file manager or FTP.' },
];

function Option({ icon: Icon, title, description, children, active, onClick }) {
  return (
    <div className={cx('rounded-xl border transition-colors', active ? 'border-ink/25 bg-paper-50' : 'border-ink/10 hover:border-ink/25')}>
      <button onClick={onClick} className="flex w-full items-start gap-3.5 p-4 text-left" aria-expanded={active}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink text-paper-50"><Icon className="h-4 w-4" aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-semibold text-ink">{title}</span>
          <span className="mt-0.5 block text-[12.5px] leading-relaxed text-ink-600">{description}</span>
        </span>
        <LuChevronRight aria-hidden="true" className={cx('mt-2.5 h-4 w-4 shrink-0 text-ink-500 transition-transform', active && 'rotate-90')} />
      </button>
      <Collapse open={active}><div className="px-4 pb-4 pl-[66px]">{children}</div></Collapse>
    </div>
  );
}

export default function ExportDialog({ open, onClose, project, onOpenChecklist, mode, onPrint }) {
  const toast = useToast();
  const [active, setActive] = useState('html');
  const [busy, setBusy] = useState(null);
  const [share, setShare] = useState(null);
  const [copied, setCopied] = useState(false);
  const [embed, setEmbed] = useState(true);
  const [progress, setProgress] = useState('');
  const [report, setReport] = useState(null);
  const [slim, setSlim] = useState(true);
  const [showQr, setShowQr] = useState(false);
  const { blocking } = analyse(project);
  // A link or report describes the project it was made from; never present it as current after an edit
  const shareStale = !!share && share.project !== project;
  const reportShown = report && report.project === project ? report : null;
  useEffect(() => {
    if (open) setActive(mode === 'resume' ? 'resume' : 'html');
  }, [open, mode]);
  const resumeBase = `${slugify(buildResume(project).header.name || project.name)}-resume`;
  const resumePdf = () => onPrint('resume');

  const html = async () => {
    setBusy('html');
    setReport(null);
    setProgress(embed ? 'Preparing…' : '');
    try {
      const { html: out, report: rep } = await buildSite(project, {
        embed,
        onProgress: (p) => setProgress(p.step === 'images' ? `Embedding images ${p.done}/${p.total}…` : 'Embedding fonts…'),
      });
      const size = new Blob([out]).size;
      download(exportFilename(project), out, 'text/html');
      setReport({ ...rep, size, embed, project });
      toast.success(`Downloaded ${exportFilename(project)} (${bytes(size)})`);
    } catch (e) {
      console.error(e);
      toast.error('Export failed. Please try again.');
    } finally {
      setBusy(null);
      setProgress('');
    }
  };

  const pdf = () => onPrint('site');

  const makeLink = async () => {
    setBusy('share');
    try {
      setShare({ ...(await buildShareLink(project, { slim })), project });
    } catch {
      toast.error('Couldn’t create a link in this browser.');
    } finally {
      setBusy(null);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(share.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Copy failed. Select the link and copy it manually.');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Publish & export" description="Download it, print it or share it as a link." size="lg">
      {blocking > 0 && (
        <button onClick={onOpenChecklist} className="mb-4 flex w-full items-center gap-3 rounded-lg bg-amber-50 px-3.5 py-2.5 text-left text-[13px] text-amber-950 ring-1 ring-amber-200 hover:bg-amber-100">
          <LuCircleAlert aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-700" />
          <span className="flex-1">The launch checklist has <strong>{blocking}</strong> item{blocking > 1 ? 's' : ''} worth reviewing first.</span>
          <span className="font-semibold underline underline-offset-2">Review</span>
        </button>
      )}
      <div className="space-y-2.5">
        <Option icon={LuFileText} title="Résumé" description="A PDF made from the same content, plus plain text for application portals." active={active === 'resume'} onClick={() => setActive('resume')}>
          <div className="flex flex-wrap gap-2">
            <button onClick={resumePdf} className="btn btn-md btn-primary"><LuPrinter className="h-4 w-4" /> Résumé PDF</button>
            <button onClick={() => download(`${resumeBase}.txt`, resumeToText(project))} className="btn btn-md btn-secondary">Plain text (.txt)</button>
            <button onClick={() => download(`${resumeBase}.md`, resumeToMarkdown(project), 'text/markdown')} className="btn btn-md btn-secondary">Markdown (.md)</button>
            <button onClick={() => download(`${resumeBase}.json`, JSON.stringify(toJsonResume(project), null, 2), 'application/json')} className="btn btn-md btn-secondary">JSON Resume</button>
            <button onClick={() => onPrint('letter')} className="btn btn-md btn-secondary">Cover letter PDF</button>
          </div>
          <p className="mt-2 text-[12px] text-ink-600">Exports the active version, “{buildResume(project).cfg.name}”. In the print dialog choose <strong className="font-semibold text-ink">Save as PDF</strong>. The text stays selectable for applicant-tracking systems.</p>
        </Option>
        <Option icon={LuDownload} title="Website (HTML file)" description="One file that looks exactly the same for everyone you send it to, with fonts, images, colours and layout included." active={active === 'html'} onClick={() => setActive('html')}>
          <div className="mb-3 rounded-lg border border-ink/10 bg-white p-3">
            <Toggle checked={embed} onChange={setEmbed} label="Self-contained (recommended)" hint="Embeds fonts and images inside the file, so it opens identically on any device, including offline. Turn off for a smaller file that loads them from the web." />
          </div>
          <button onClick={html} disabled={busy === 'html'} className="btn btn-md btn-primary">
            {busy === 'html' ? <Spinner /> : <LuDownload className="h-4 w-4" />} {busy === 'html' && progress ? progress : `Download ${exportFilename(project)}`}
          </button>
          {reportShown && (
            <ul className="mt-3 space-y-1.5 rounded-lg bg-paper-50 p-3 text-[12.5px] text-ink-700 ring-1 ring-ink/10">
              <li className="flex gap-2"><LuCheck aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" /> {bytes(reportShown.size)} · styles and layout built in</li>
              <li className="flex gap-2">{reportShown.fonts === 'embedded' ? <LuCheck aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" /> : <LuCircleAlert aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />} {reportShown.fonts === 'embedded' ? 'Fonts embedded' : reportShown.embed ? 'Fonts couldn’t be downloaded right now, so they’ll load from Google Fonts' : 'Fonts load from Google Fonts'}</li>
              {reportShown.images.total > 0 && (
                <li className="flex gap-2">{reportShown.images.failed.length ? <LuCircleAlert aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" /> : <LuCheck aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />} {reportShown.images.embedded} of {reportShown.images.total} linked images embedded{reportShown.images.failed.length ? '. The rest are hosted on sites that don’t allow copying. Upload them instead for a fully self-contained file' : ''}</li>
              )}
              {reportShown.external.map((x) => <li key={x} className="flex gap-2"><LuCircleAlert aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-500" /> {x}</li>)}
            </ul>
          )}
          <details className="smooth group mt-4 rounded-lg border border-ink/10 bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5 text-[13px] font-medium text-ink [&::-webkit-details-marker]:hidden">
              How to put it online (free)
              <LuChevronRight aria-hidden="true" className="h-4 w-4 text-ink-500 transition-transform group-open:rotate-90" />
            </summary>
            <ol className="space-y-3 border-t border-ink/10 px-3 py-3">
              {HOSTS.map((h) => (
                <li key={h.name} className="text-[12.5px] leading-relaxed text-ink-700"><strong className="font-semibold text-ink">{h.name}.</strong> {h.steps}</li>
              ))}
            </ol>
          </details>
        </Option>

        <Option icon={LuPrinter} title="Website as PDF" description="A print-ready copy of the website itself. Uses your browser’s “Save as PDF”, so text stays selectable." active={active === 'pdf'} onClick={() => setActive('pdf')}>
          <button onClick={pdf} className="btn btn-md btn-primary"><LuPrinter className="h-4 w-4" /> Save website as PDF</button>
          <p className="mt-2 text-[12px] text-ink-600">In the print dialog choose “Save as PDF” and turn on “Background graphics”.</p>
        </Option>

        <Option icon={LuLink} title="Share a private link" description="The whole portfolio is packed into the link itself. Nothing is uploaded." active={active === 'share'} onClick={() => setActive('share')}>
          {!share ? (
            <div className="space-y-3">
              {JSON.stringify(project).includes('data:image') && (
                <div className="rounded-lg border border-ink/10 bg-white p-3">
                  <Toggle checked={slim} onChange={setSlim} label="Shrink uploaded images for the link" hint="Images are re-compressed for the link only, so it stays short enough for chat apps and email. Your portfolio isn’t changed." />
                </div>
              )}
              <button onClick={makeLink} disabled={busy === 'share'} className="btn btn-md btn-primary">{busy === 'share' ? <Spinner /> : <LuLink className="h-4 w-4" />} Create link</button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {shareStale && (
                <div role="status" className="flex items-center gap-3 rounded-lg bg-amber-50 px-3 py-2.5 text-[12.5px] leading-relaxed text-amber-950 ring-1 ring-amber-200">
                  <LuCircleAlert aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-700" />
                  <span className="flex-1">You’ve edited since making this link. It still opens the older version.</span>
                  <button onClick={makeLink} disabled={busy === 'share'} className="btn btn-sm btn-primary">{busy === 'share' ? <Spinner className="h-3 w-3" /> : null} Update link</button>
                </div>
              )}
              {share.privateOrigin && (
                <div className="flex gap-2.5 rounded-lg bg-red-50 px-3 py-2.5 text-[12.5px] leading-relaxed text-red-950 ring-1 ring-red-200">
                  <LuCircleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <span>
                    <strong className="font-semibold">This link only works on this computer.</strong> BuildIt is running from <code className="font-mono">{window.location.host || 'a local file'}</code>, which other people can’t reach. Open BuildIt from its public address (wherever it’s deployed) and make the link there, or send the HTML file instead.
                  </span>
                </div>
              )}
              <div className="flex gap-1.5">
                <input readOnly value={share.url} onFocus={(e) => e.target.select()} className="input font-mono text-[12px]" aria-label="Share link" />
                <button onClick={copy} className="btn btn-md btn-primary shrink-0">{copied ? <LuCheck className="h-4 w-4" /> : <LuCopy className="h-4 w-4" />}{copied ? 'Copied' : 'Copy'}</button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <a href={share.url} target="_blank" rel="noopener" className="btn btn-sm btn-secondary"><LuExternalLink className="h-3.5 w-3.5" /> Test the link</a>
                {typeof navigator !== 'undefined' && navigator.share && (
                  <button onClick={() => navigator.share({ title: project.settings?.seo?.title || project.name, url: share.url }).catch(() => {})} className="btn btn-sm btn-secondary"><LuShare2 className="h-3.5 w-3.5" /> Share…</button>
                )}
                {share.url.length < 2200 && (
                  <button onClick={() => setShowQr((v) => !v)} aria-pressed={showQr} className="btn btn-sm btn-secondary"><LuQrCode className="h-3.5 w-3.5" /> QR code</button>
                )}
                <button onClick={() => setShare(null)} className="btn btn-sm btn-ghost">Make a new link</button>
              </div>
              {showQr && (
                <div className="flex items-center gap-3 rounded-lg border border-ink/10 bg-white p-3">
                  <QrCode value={share.url} size="132px" label="QR code for the share link" />
                  <p className="text-[12px] leading-relaxed text-ink-600">Scan with a phone camera to open the portfolio.</p>
                </div>
              )}
              <p className="text-[12px] text-ink-600">{share.length.toLocaleString()} characters. The link holds a copy of your site as it was when you made it.</p>
              {share.length > 60000 && (
                <p className="rounded-md bg-amber-50 px-2.5 py-2 text-[12px] leading-relaxed text-amber-950">
                  This link is very long{share.hasUploads ? ' because of uploaded images' : ''}. Some apps cut long links off. For sharing widely, publish the HTML file instead.
                </p>
              )}
            </div>
          )}
        </Option>

        <Option icon={LuFileJson} title="Backup (.json)" description="Everything needed to restore or move this portfolio to another browser or computer." active={active === 'json'} onClick={() => setActive('json')}>
          <button
            onClick={() => {
              download(exportFilename(project, 'buildit.json'), exportProjectJSON(project), 'application/json');
              toast.success('Backup downloaded');
            }}
            className="btn btn-md btn-primary"
          >
            <LuFileJson className="h-4 w-4" /> Download backup
          </button>
          <p className="mt-2 text-[12px] text-ink-600">Import it from “My work”. Your work is stored in this browser only, so keep a backup.</p>
        </Option>
      </div>
    </Modal>
  );
}
