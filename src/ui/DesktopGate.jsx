import { useEffect, useState } from 'react';
import { LuCopy, LuCheck, LuMonitor } from 'react-icons/lu';
import { LogoMark } from './index';

const QUERY = '(min-width: 1024px)';

function useIsDesktop() {
  const get = () => typeof window === 'undefined' || window.matchMedia(QUERY).matches;
  const [ok, setOk] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const on = () => setOk(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return ok;
}

/** BuildIt is a desktop tool. On small screens, explain that clearly instead of a cramped UI. */
export default function DesktopGate({ children }) {
  const isDesktop = useIsDesktop();
  const [copied, setCopied] = useState(false);
  if (isDesktop) return children;

  const url = window.location.origin;
  const copy = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'BuildIt', text: 'Open BuildIt on a computer', url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* user cancelled */
    }
  };

  return (
    <main className="flex min-h-[100svh] flex-col bg-paper px-6 py-8 text-ink">
      <div className="flex items-center gap-2.5">
        <LogoMark className="h-7 w-7" />
        <span className="text-[17px] font-semibold tracking-[-0.02em]">BuildIt</span>
      </div>

      <div className="my-auto max-w-md py-12">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-ink/15 bg-white">
          <LuMonitor aria-hidden="true" className="h-5 w-5 text-ink-700" />
        </div>
        <h1 className="mt-7 font-display text-[2.8rem] leading-[1.02] tracking-[-0.01em]">
          BuildIt works best on a larger screen.
        </h1>
        <p className="mt-5 text-[16px] leading-relaxed text-ink-700">
          Crafting a portfolio and résumé means editing text, arranging sections and comparing layouts side by side — work that needs a laptop or desktop. Please open BuildIt on a screen at least 1024&nbsp;pixels wide.
        </p>
        <p className="mt-4 text-[15px] leading-relaxed text-ink-700">
          The websites you publish are fully responsive, so your visitors get a great experience on any phone.
        </p>
        <button onClick={copy} className="btn btn-lg btn-primary mt-8 w-full sm:w-auto">
          {copied ? <LuCheck className="h-4 w-4" /> : <LuCopy className="h-4 w-4" />}
          {copied ? 'Link copied' : 'Send this link to my computer'}
        </button>
      </div>

      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-600">Free · Private · No account</p>
    </main>
  );
}
