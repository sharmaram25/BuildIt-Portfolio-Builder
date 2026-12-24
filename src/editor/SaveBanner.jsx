import { LuCloudOff, LuCopy } from 'react-icons/lu';
import { useEditor, useSaveState, downloadBackup } from '../store/editor';
import { Spinner } from '../ui';

/**
 * The two situations where work is at risk, stated plainly with a way out of each:
 * the browser refused to store the latest edits, or another tab stored a different version.
 */
export default function SaveBanner({ conflict, onKeepMine, onLoadOther }) {
  const { project, actions } = useEditor();
  const { status, error, retrying } = useSaveState();
  if (!conflict && status !== 'error') return null;

  const backup = (
    <button onClick={() => downloadBackup(project)} className="btn btn-sm text-paper-50 hover:bg-white/10">Download a backup</button>
  );
  return (
    <div role="alert" className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-2 bg-ink px-4 py-2.5 text-[13px] leading-snug text-paper-50">
      {conflict ? <LuCopy aria-hidden="true" className="h-4 w-4 shrink-0" /> : <LuCloudOff aria-hidden="true" className="h-4 w-4 shrink-0 text-red-300" />}
      {conflict ? (
        <p className="min-w-[260px] flex-1"><strong className="font-semibold">This portfolio was changed in another tab.</strong> Saving is paused here until you choose which version to keep.</p>
      ) : (
        <p className="min-w-[260px] flex-1"><strong className="font-semibold">Your latest changes aren’t saved.</strong> {error} They’re still in this tab, and BuildIt keeps trying.</p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {conflict ? (
          <>
            {backup}
            <button onClick={onLoadOther} className="btn btn-sm text-paper-50 ring-1 ring-inset ring-white/30 hover:bg-white/10">Load the other version</button>
            <button onClick={onKeepMine} className="btn btn-sm bg-white text-ink hover:bg-paper-100">Keep this one</button>
          </>
        ) : (
          <>
            {backup}
            <button onClick={() => actions.flush()} disabled={retrying} className="btn btn-sm bg-white text-ink hover:bg-paper-100">{retrying ? <Spinner className="h-3 w-3" /> : null} Try again</button>
          </>
        )}
      </div>
    </div>
  );
}
