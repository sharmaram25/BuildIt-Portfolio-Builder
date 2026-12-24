import { useEffect } from 'react';
import { FaGithub, FaLinkedin, FaInstagram } from 'react-icons/fa6';
import { LuArrowUpRight, LuMail } from 'react-icons/lu';
import { SiteHeader, SiteFooter } from '../ui/Chrome';

const LINKS = [
  { label: 'GitHub', href: 'https://github.com/sharmaram25', icon: FaGithub },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ram-sharma-20rs02', icon: FaLinkedin },
  { label: 'Instagram', href: 'https://www.instagram.com/ramsharma.25', icon: FaInstagram },
  { label: 'Email', href: 'mailto:sharmaram2504@gmail.com', icon: LuMail },
];

export default function AboutPage() {
  useEffect(() => {
    document.title = 'About · BuildIt';
  }, []);
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-5 pb-24 pt-14 md:px-8 md:pt-20">
        <div className="grid gap-14 md:grid-cols-[1.1fr_0.9fr] md:gap-20">
          <div>
            <h1 className="font-display text-4xl leading-[1.05] text-ink md:text-5xl">About BuildIt</h1>
            <div className="mt-8 max-w-xl space-y-5 text-[17px] leading-relaxed text-ink-700">
              <p>Many people with good work never get round to a portfolio, or have a résumé that’s two jobs out of date. Most website builders charge a subscription, code templates assume you can program, and résumé tools make it hard to take your data out.</p>
              <p>I made BuildIt so you can write that content once and use it for both. You get files you can keep and host anywhere. There’s no account, and nothing is uploaded.</p>
            </div>

            <h2 className="mt-14 font-display text-2xl text-ink">Privacy</h2>
            <ul className="mt-4 max-w-xl divide-y divide-ink/10 border-y border-ink/10 text-[15px] leading-relaxed text-ink-700">
              <li className="py-4"><strong className="font-semibold text-ink">Your portfolios and résumés are stored in your browser</strong> (IndexedDB) on this device. BuildIt has no server and no database of users.</li>
              <li className="py-4"><strong className="font-semibold text-ink">Share links contain the portfolio itself</strong>, compressed into the part of the URL after “#”, which browsers never send to servers.</li>
              <li className="py-4"><strong className="font-semibold text-ink">Exported sites include their fonts and images</strong> unless you turn that off, in which case fonts load from Google Fonts. The editor itself loads fonts from Google Fonts.</li>
              <li className="py-4"><strong className="font-semibold text-ink">Job-posting matching runs on your device.</strong> Pasted job descriptions never leave your browser.</li>
              <li className="py-4"><strong className="font-semibold text-ink">Contact forms only send messages</strong> if you connect a form service such as Formspree; otherwise they open the visitor’s email app.</li>
            </ul>
          </div>

          <aside>
            <div className="rounded-xl border border-ink/10 bg-white p-7">
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink font-display text-2xl text-paper-50">RS</span>
                <div>
                  <p className="text-[17px] font-semibold text-ink">Ram Sharma</p>
                  <p className="text-[14px] text-ink-600">Full-stack developer</p>
                </div>
              </div>
              <p className="mt-6 text-[15px] leading-relaxed text-ink-700">
                I work mostly with React on the front end, and Node and Python behind it. If you have a question, an idea or a bug to report, please get in touch.
              </p>
              <a href="https://portfolio-ram-sharma.netlify.app/" target="_blank" rel="noopener noreferrer" className="mt-6 flex items-center justify-between gap-3 rounded-lg bg-ink px-4 py-3.5 text-white hover:bg-ink-800">
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold">See my portfolio</span>
                  <span className="block truncate text-[13px] text-paper-300">portfolio-ram-sharma.netlify.app</span>
                </span>
                <LuArrowUpRight aria-hidden="true" className="h-5 w-5 shrink-0" />
              </a>
              <ul className="mt-2 grid grid-cols-2 gap-2">
                {LINKS.map(({ label, href, icon: Icon }) => (
                  <li key={label}>
                    <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="flex items-center gap-2.5 rounded-lg border border-ink/10 px-3 py-2.5 text-[14px] font-medium text-ink hover:border-ink/30 hover:bg-paper-50">
                      <Icon aria-hidden="true" className="h-4 w-4 text-ink-700" /> {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
