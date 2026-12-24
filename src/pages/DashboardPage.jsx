import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuPlus, LuUpload, LuEllipsis, LuPencil, LuCopy, LuFileJson, LuTrash2, LuEye, LuHardDrive, LuDownload, LuGlobe, LuFileText, LuSearch, LuChevronDown } from 'react-icons/lu';
import { toJsonResume } from '../lib/jsonresume';
import { buildResume } from '../lib/resume';
import ResumeThumbnail from '../resume/ResumeThumbnail';
import { SiteHeader, SiteFooter } from '../ui/Chrome';
import SiteThumbnail from '../ui/SiteThumbnail';
import { Menu, Modal, ConfirmModal, LoadFailed, Spinner } from '../ui';
import { useMemo } from 'react';
import { useProjects } from '../store/projects';
import { useToast } from '../store/toast';
import { exportProjectJSON } from '../lib/projects';
import { exportFilename, buildHtml } from '../lib/exportHtml';
import { storageEstimate } from '../lib/storage';
import { analyse } from '../lib/health';
import { relativeTime, download, bytes } from '../lib/utils';
import { appLink } from '../lib/share';

const STORAGE_ERROR = 'That wasn’t saved. This browser’s storage may be full or turned off.';

function RenameModal({ project, onClose, onSave }) {
  const [name, setName] = useState(project?.name || '');
  useEffect(() => setName(project?.name || ''), [project]);
  if (!project) return null;
  return (
    <Modal
      open
      onClose={onClose}
      title="Rename portfolio"
      size="sm"
      footer={
        <>
          <button className="btn btn-md btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-md btn-primary" onClick={() => onSave(name.trim() || 'Untitled portfolio')}>Save</button>
        </>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); onSave(name.trim() || 'Untitled portfolio'); }}>
        <label className="field-label" htmlFor="rename">Name</label>
        <input id="rename" className="input" value={name} onChange={(e) => setName(e.target.value)} data-autofocus />
        <p className="field-hint">Only you see this. Your site’s public name is set in the editor’s Settings.</p>
      </form>
    </Modal>
  );
}

function ProjectCard({ p, onRename, onDelete }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { duplicate } = useProjects();
  const { blocking } = analyse(p);
  const visible = p.sections.filter((s) => !s.hidden).length;
  const downloadSite = async () => {
    const id = toast.info('Building the file and embedding fonts and images…', { duration: 60000 });
    try {
      download(exportFilename(p), await buildHtml(p), 'text/html');
      toast.success(`Downloaded ${exportFilename(p)}`);
    } catch (e) {
      console.error(e);
      toast.error('Export failed. Please try again.');
    } finally {
      toast.dismiss(id);
    }
  };
  return (
    <article className="group relative">
      <Link to={`/editor/${p.id}`} className="relative block overflow-hidden rounded-xl border border-ink/10 bg-white shadow-panel transition-colors hover:border-ink/30" aria-label={`Open ${p.name}`}>
        {p.sections.length > 0 && (
          <div className="absolute bottom-3 right-3 z-10 w-[26%] overflow-hidden rounded-[2px] shadow-pop ring-1 ring-ink/15">
            <ResumeThumbnail project={p} />
          </div>
        )}
        {p.sections.length ? (
          <SiteThumbnail project={p} aspect="aspect-[16/11]" width={1280} />
        ) : (
          <div className="flex aspect-[16/11] items-center justify-center bg-paper-50 font-display text-3xl text-ink-500">Blank</div>
        )}
      </Link>
      <div className="absolute inset-x-3 top-3 flex justify-end gap-1.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
        <Link to={`/editor/${p.id}?mode=site`} className="btn btn-sm bg-white/95 text-ink shadow-sm ring-1 ring-ink/10 hover:bg-white"><LuGlobe className="h-3.5 w-3.5" /> Website</Link>
        <Link to={`/editor/${p.id}?mode=resume`} className="btn btn-sm bg-white/95 text-ink shadow-sm ring-1 ring-ink/10 hover:bg-white"><LuFileText className="h-3.5 w-3.5" /> Résumé</Link>
      </div>
      <div className="mt-3.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-[15px] font-semibold text-ink"><Link to={`/editor/${p.id}`} className="hover:underline underline-offset-4">{p.name}</Link></h2>
          <p className="mt-0.5 text-[12.5px] text-ink-600">
            Edited {relativeTime(p.updatedAt)} · {visible} section{visible === 1 ? '' : 's'}{buildResume(p).header.name ? ` · ${buildResume(p).header.name}` : ''}
            {blocking > 0 && <span className="text-amber-800"> · {blocking} to review</span>}
          </p>
        </div>
        <Menu
          trigger={(props) => <button {...props} className="icon-btn -mr-1.5 shrink-0" aria-label={`Actions for ${p.name}`}><LuEllipsis className="h-4 w-4" /></button>}
          items={[
            { label: 'Edit website', icon: LuGlobe, onClick: () => navigate(`/editor/${p.id}?mode=site`) },
            { label: 'Edit résumé', icon: LuFileText, onClick: () => navigate(`/editor/${p.id}?mode=resume`) },
            { label: 'Preview website', icon: LuEye, onClick: () => window.open(appLink(`/preview/${p.id}`), '_blank', 'noopener') },
            { label: 'View résumé', icon: LuEye, onClick: () => window.open(appLink(`/resume/${p.id}`), '_blank', 'noopener') },
            { label: 'Rename', icon: LuPencil, onClick: () => onRename(p) },
            { label: 'Duplicate', icon: LuCopy, onClick: async () => { try { await duplicate(p.id); toast.success('Duplicated'); } catch { toast.error(STORAGE_ERROR); } } },
            { divider: true },
            { label: 'Download website (.html)', icon: LuDownload, onClick: downloadSite },
            { label: 'Download backup (.json)', icon: LuFileJson, onClick: () => download(exportFilename(p, 'buildit.json'), exportProjectJSON(p), 'application/json') },
            { label: 'Export JSON Resume', icon: LuFileJson, onClick: () => download(`${exportFilename(p, '').replace(/\.$/, '')}-resume.json`, JSON.stringify(toJsonResume(p), null, 2), 'application/json') },
            { divider: true },
            { label: 'Delete', icon: LuTrash2, danger: true, onClick: () => onDelete(p) },
          ]}
        />
      </div>
    </article>
  );
}

export default function DashboardPage() {
  const { projects, loading, loadError, refresh, rename, remove, restore, importText } = useProjects();
  const toast = useToast();
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const [renaming, setRenaming] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [usage, setUsage] = useState(null);
  const [importing, setImporting] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('recent');
  const { create } = useProjects();
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = projects.filter((p) => !q || p.name.toLowerCase().includes(q) || (p.settings?.siteName || '').toLowerCase().includes(q));
    if (sort === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'created') return [...list].sort((a, b) => b.createdAt - a.createdAt);
    return list;
  }, [projects, query, sort]);
  const newResume = async () => {
    try {
      const p = await create({ name: 'My résumé', starter: 'resume', resumeTemplate: 'classic' });
      navigate(`/editor/${p.id}?mode=resume`);
    } catch {
      toast.error(STORAGE_ERROR);
    }
  };

  useEffect(() => {
    document.title = 'My work · BuildIt';
  }, []);
  useEffect(() => {
    storageEstimate().then(setUsage);
  }, [projects.length]);

  const onImport = async (file) => {
    if (!file) return;
    setImporting(true);
    try {
      const p = await importText(await file.text());
      toast.success(`Imported “${p.name}”`);
      navigate(`/editor/${p.id}`);
    } catch (e) {
      toast.error(e.message || 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  const confirmDelete = async () => {
    const p = deleting;
    try {
      await remove(p.id);
      toast.info(`Deleted “${p.name}”`, { action: { label: 'Undo', onClick: () => restore(p).catch(() => toast.error(STORAGE_ERROR)) } });
    } catch {
      toast.error(`Couldn’t delete “${p.name}”. Please try again.`);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 pb-20 pt-12 md:px-8 md:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="font-display text-4xl leading-none text-ink">My work</h1>
            <p className="mt-3 max-w-lg text-[15px] text-ink-700">Each item is one set of content that you can publish as a website and as a résumé.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => fileInput.current?.click()} className="btn btn-md btn-secondary" disabled={importing}>
              {importing ? <Spinner /> : <LuUpload className="h-4 w-4" />} Import
            </button>
            <Menu
              width="w-64"
              trigger={(props) => <button {...props} className="btn btn-md btn-accent"><LuPlus className="h-4 w-4" /> New <LuChevronDown className="h-3.5 w-3.5" /></button>}
              items={[
                { label: 'Portfolio from a template', icon: LuGlobe, onClick: () => navigate('/templates') },
                { label: 'Résumé from scratch', icon: LuFileText, onClick: newResume },
                { label: 'Résumé from a design', icon: LuFileText, onClick: () => navigate('/resumes') },
                { divider: true },
                { label: 'Import backup or resume.json', icon: LuUpload, onClick: () => fileInput.current?.click() },
              ]}
            />
            <input ref={fileInput} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { onImport(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-24 text-ink-600"><Spinner className="h-5 w-5" /></div>
        ) : loadError ? (
          <LoadFailed onRetry={refresh} className="py-24" />
        ) : projects.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-dashed border-ink/20 bg-paper-50 px-6 py-20 text-center">
            <p className="font-display text-3xl text-ink">Nothing here yet</p>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink-700">Start a portfolio website, a résumé, or both. You can also import a BuildIt backup or a JSON Resume file.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              <Link to="/templates" className="btn btn-md btn-accent"><LuGlobe className="h-4 w-4" /> Start a portfolio</Link>
              <button onClick={newResume} className="btn btn-md btn-primary"><LuFileText className="h-4 w-4" /> Start a résumé</button>
              <button onClick={() => fileInput.current?.click()} className="btn btn-md btn-secondary">Import</button>
            </div>
          </div>
        ) : (
          <>
          {projects.length > 3 && (
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <div className="relative w-full max-w-xs">
                <LuSearch aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name" className="input pl-8" aria-label="Search your work" />
              </div>
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="input w-auto" aria-label="Sort">
                <option value="recent">Recently edited</option>
                <option value="created">Recently created</option>
                <option value="name">Name A–Z</option>
              </select>
              <span className="text-[13px] text-ink-600">{shown.length} of {projects.length}</span>
            </div>
          )}
          <div className="mt-8 grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p) => <ProjectCard key={p.id} p={p} onRename={setRenaming} onDelete={setDeleting} />)}
            <Link to="/templates" className="flex aspect-[16/11] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-ink/20 text-ink-700 transition-colors hover:border-ink/45 hover:bg-paper-50">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-paper-50"><LuPlus className="h-5 w-5" /></span>
              <span className="text-[14px] font-medium">Start something new</span>
            </Link>
          </div>
          </>
        )}

        <aside className="mt-16 flex flex-col gap-4 rounded-xl border border-ink/10 bg-white p-5 text-[13.5px] text-ink-700 md:flex-row md:items-center">
          <LuHardDrive aria-hidden="true" className="h-5 w-5 shrink-0 text-ink-600" />
          <p className="flex-1 leading-relaxed">
            <strong className="font-semibold text-ink">Stored privately in this browser.</strong> Nothing is uploaded, and BuildIt keeps working offline after your first visit. Clearing your browser data deletes it, so download a backup from each item’s menu now and then.
          </p>
          {usage?.usage != null && <span className="shrink-0 font-mono text-[12px] text-ink-600">{bytes(usage.usage)} used</span>}
        </aside>
      </main>
      <SiteFooter />
      <RenameModal project={renaming} onClose={() => setRenaming(null)} onSave={async (name) => { try { await rename(renaming.id, name); } catch { toast.error(STORAGE_ERROR); } setRenaming(null); }} />
      <ConfirmModal open={!!deleting} onClose={() => setDeleting(null)} onConfirm={confirmDelete} title={`Delete “${deleting?.name}”?`} description="It will be removed from this browser. You can undo right after." />
    </div>
  );
}
