import Hero from '../components/Hero.jsx';
import Services from '../components/Services.jsx';
import RedTeamOps from '../components/RedTeamOps.jsx';
import Academy from '../components/Academy.jsx';
import Research from '../components/Research.jsx';
import Labs from '../components/Labs.jsx';
import { Methodology, Pricing, Testimonials, Faq } from '../components/Sections.jsx';
import Contact from '../components/Contact.jsx';

const TICKER = [
  'VAPT', 'Red Teaming', 'Ethical Hacking', 'Adversary Simulation', 'Bug Bounty Labs',
  'SOC & Blue Team', 'Cloud Breach Paths', 'Incident Response', 'MITRE ATT&CK®', 'Purple Teaming',
];

function Ticker() {
  const row = [...TICKER, ...TICKER];
  return (
    <div className="relative overflow-hidden border-y border-primary/40 bg-primary py-3" aria-hidden="true">
      <div className="flex w-max animate-marquee gap-10 font-mono text-xs font-extrabold uppercase tracking-[0.3em] text-white">
        {row.map((t, i) => (
          <span key={i} className="flex items-center gap-10">
            <span>{t}</span>
            <span className="text-black/50">✕</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <Hero />
      <Ticker />
      <Services />
      <RedTeamOps />
      <Academy />
      <Research />
      <Labs />
      <Methodology />
      <Pricing />
      <Testimonials />
      <Faq />
      <Contact />
    </>
  );
}
