import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaGithub, FaLinkedin, FaInstagram } from 'react-icons/fa6';
import { LuMail, LuArrowRight } from 'react-icons/lu';
import { SiteHeader, SiteFooter } from '../ui/Chrome';

const LINKS = [
  { label: 'GitHub', href: 'https://github.com/sharmaram25', icon: FaGithub },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ram-sharma-20rs02', icon: FaLinkedin },
  { label: 'Instagram', href: 'https://www.instagram.com/ramsharma.25', icon: FaInstagram },
  { label: 'Email', href: 'mailto:sharmaram2504@gmail.com', icon: LuMail },
];

export default function AboutPage() {
  useEffect(() => {
    document.title = 'About — BuildIt';
  }, []);
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-5 pb-24 pt-14 md:px-8 md:pt-20">
        <div className="grid gap-14 md:grid-cols-[1.1fr_0.9fr] md:gap-20">
          <div>
            <p className="eyebrow">About BuildIt</p>
            <h1 className="mt-4 font-display text-5xl leading-[1] text-ink md:text-7xl">A small tool with a simple promise.</h1>
            <div className="mt-8 max-w-xl space-y-5 text-[17px] leading-relaxed text-ink-700">
              <p>Plenty of people with excellent work never get round to a portfolio — or keep a résumé that’s two jobs out of date. Website builders want a subscription, templates want you to learn code, and résumé tools lock your data in.</p>
              <p>BuildIt is the tool I wanted: write your story once, and leave with a fast website and a polished résumé that you own outright. No account, no lock-in, and nothing uploaded unless you choose to publish it.</p>
            </div>

            <h2 className="mt-14 text-[13px] font-semibold uppercase tracking-[0.12em] text-ink-600">Privacy, plainly</h2>
            <ul className="mt-4 max-w-xl divide-y divide-ink/10 border-y border-ink/10 text-[15px] leading-relaxed text-ink-700">
              <li className="py-4"><strong className="font-semibold text-ink">Your portfolios and résumés are stored in your browser</strong> (IndexedDB) on this device. BuildIt has no server and no database of users.</li>
              <li className="py-4"><strong className="font-semibold text-ink">Share links contain the portfolio itself</strong>, compressed into the part of the URL after “#”, which browsers never send to servers.</li>
              <li className="py-4"><strong className="font-semibold text-ink">Exported sites load fonts from Google Fonts</strong> and any images you linked by URL. Uploaded images are embedded in the file.</li>
              <li className="py-4"><strong className="font-semibold text-ink">Job-posting matching runs on your device.</strong> Pasted job descriptions never leave your browser.</li>
              <li className="py-4"><strong className="font-semibold text-ink">Contact forms only send messages</strong> if you connect a form service such as Formspree; otherwise they open the visitor’s email app.</li>
            </ul>
          </div>

          <aside className="md:pt-24">
            <div className="rounded-2xl border border-ink/10 bg-white p-7 shadow-panel">
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink font-display text-2xl text-paper-50">RS</span>
                <div>
                  <p className="text-[17px] font-semibold text-ink">Ram Sharma</p>
                  <p className="text-[14px] text-ink-600">Full-stack developer · maker of BuildIt</p>
                </div>
              </div>
              <p className="mt-6 text-[15px] leading-relaxed text-ink-700">
                I build tools that try to be both powerful and calm — React on the front, Node and Python behind, and a soft spot for good typography. Questions, ideas or bugs? I’d love to hear them.
              </p>
              <ul className="mt-6 grid grid-cols-2 gap-2">
                {LINKS.map(({ label, href, icon: Icon }) => (
                  <li key={label}>
                    <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="flex items-center gap-2.5 rounded-lg border border-ink/10 px-3 py-2.5 text-[14px] font-medium text-ink hover:border-ink/30 hover:bg-paper-50">
                      <Icon aria-hidden="true" className="h-4 w-4 text-ink-700" /> {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/templates" className="mt-6 flex items-center justify-between rounded-2xl bg-ink px-7 py-6 text-paper-50 hover:bg-ink-800">
              <span>
                <span className="block font-display text-3xl">Start building</span>
                <span className="mt-1 block text-[14px] text-ink-300">Free, private, about 20 minutes.</span>
              </span>
              <LuArrowRight className="h-5 w-5" />
            </Link>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
