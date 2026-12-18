import { Link } from 'react-router-dom';
import { AtSign, Crosshair, Globe, MessageCircle, Rss } from 'lucide-react';

const COLS = [
  {
    title: 'Operations',
    links: [['VAPT', '/#services'], ['Red Teaming', '/#killchain'], ['Ethical Hacking', '/#services'], ['Cloud Security', '/#services'], ['SOC & Blue Team', '/#services'], ['Audit & Compliance', '/#services']],
  },
  {
    title: 'Academy',
    links: [['All courses', '/#academy'], ['Ethical Hacker pathway', '/#academy'], ['VAPT Practitioner', '/#academy'], ['Red Team Operations', '/#academy'], ['Cyber range labs', '/#labs']],
  },
  {
    title: 'Company',
    links: [['Articles & research', '/research'], ['Methodology', '/#methodology'], ['Engagements & pricing', '/#pricing'], ['FAQ', '/#faq'], ['Login', '/login'], ['Register', '/register'], ['Book a VAPT', '/#contact']],
  },
];

export default function Footer() {
  return (
    <footer className="relative border-t border-zinc-900 bg-black">
      <div className="h-px bg-gradient-to-r from-transparent via-primary to-transparent" aria-hidden="true" />
      <div className="container py-16">
        <div className="grid gap-12 lg:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div>
            <Link to="/" className="flex items-center gap-3">
              <span className="clip-btn grid size-10 place-items-center bg-primary text-white"><Crosshair className="size-5" strokeWidth={2.4} /></span>
              <span className="leading-none">
                <span className="block font-impact text-[22px] tracking-[0.18em] text-white">AEGIS</span>
                <span className="block font-mono text-[8.5px] font-bold uppercase tracking-[0.32em] text-zinc-500">Red Team Institute</span>
              </span>
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-zinc-500">
              Offensive-security practice and operator academy. We break systems legally —
              then train the humans who defend them.
            </p>
            <div className="mt-6 flex gap-2">
              {[
                [AtSign, 'Aegis on social media'],
                [MessageCircle, 'Aegis community channel'],
                [Rss, 'Aegis threat-intel feed'],
                [Globe, 'Aegis blog'],
              ].map(([Icon, label]) => (
                <Link key={label} to="/research" aria-label={label} className="clip-btn grid size-10 place-items-center border border-zinc-800 text-zinc-400 transition-all hover:border-primary hover:bg-primary hover:text-white">
                  <Icon className="size-4.5" />
                </Link>
              ))}
            </div>
            <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-600">
              Stack — React · Three.js · Framer Motion · Express · Postgres (Neon)
            </p>
          </div>

          {COLS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.28em] text-red-400">{col.title}</h3>
              <ul className="mt-5 grid gap-3">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <Link to={href} className="text-sm text-zinc-400 transition-colors hover:text-white">{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-zinc-900 pt-7 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-600 md:flex-row md:items-center">
          <span>© {new Date().getFullYear()} Aegis Cyber Security Institute. All rights reserved.</span>
          <span className="text-red-500/80">Authorised testing only — always hack with written permission.</span>
        </div>
      </div>
      <div className="pointer-events-none select-none overflow-hidden" aria-hidden="true">
        <p className="translate-y-[38%] text-center font-impact text-[19vw] leading-none tracking-[0.08em] text-white/[0.035]">AEGIS</p>
      </div>
    </footer>
  );
}
