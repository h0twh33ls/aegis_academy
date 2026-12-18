import { motion } from 'framer-motion';
import { ArrowRight, Check, Quote } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion.jsx';
import { Badge } from './ui/badge.jsx';
import { Button } from './ui/button.jsx';
import { Counter, Reveal, SectionTag, Stagger, StaggerItem } from './motion.jsx';

const PROCESS = [
  ['Scope & authorise', 'Rules of engagement, NDA and safe-harbour signed before a single packet flies.'],
  ['Map the attack surface', 'OSINT, DNS, cloud footprint and shadow IT — what attackers actually see.'],
  ['Exploit & escalate', 'Manual exploitation and chaining. Validated impact, never scanner noise.'],
  ['Prove business risk', 'The crown-jewel path, quantified in money, data and operations.'],
  ['Report, fix, re-test', 'CVSS-scored findings, fix guidance per issue, free re-test after patching.'],
];

export function Methodology() {
  return (
    <section id="methodology" className="relative scroll-mt-28 py-24 md:py-32">
      <div className="container">
        <Reveal>
          <SectionTag index="06">Methodology</SectionTag>
          <h2 className="max-w-3xl font-display text-4xl font-bold uppercase leading-[1.02] tracking-tight text-white md:text-6xl">
            Attacker-grade rigour.<br /><span className="text-primary">Auditor-grade evidence.</span>
          </h2>
          <p className="mt-5 max-w-2xl text-zinc-400">Every engagement and every capstone follows the same five-phase discipline — PTES, OWASP ASVS and MITRE ATT&amp;CK®.</p>
        </Reveal>

        <Stagger className="mt-14 grid gap-px border border-zinc-800 bg-zinc-800 md:grid-cols-3 xl:grid-cols-5">
          {PROCESS.map(([title, text], i) => (
            <StaggerItem key={title}>
              <div className="group relative h-full bg-zinc-950 p-6">
                <span className="font-impact text-5xl tracking-wide text-transparent transition-all duration-300 [-webkit-text-stroke:1.5px_rgba(255,255,255,0.25)] group-hover:[-webkit-text-stroke:1.5px_hsl(var(--primary))]">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-5 font-display text-base font-bold uppercase leading-snug text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-500">{text}</p>
                {i < PROCESS.length - 1 && <ArrowRight className="absolute right-4 top-6 hidden size-4 text-zinc-700 xl:block" aria-hidden="true" />}
              </div>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal delay={0.1} className="mt-10">
          <div className="hud-corner grid grid-cols-2 border border-zinc-800 bg-black/70 lg:grid-cols-4">
            {[
              { v: 12500, s: '+', l: 'Professionals trained' },
              { v: 480, s: '+', l: 'Engagements delivered' },
              { v: 97, s: '%', l: 'Clients return within a year' },
              { v: 5, s: ' days', l: 'Report turnaround, guaranteed' },
            ].map((c, i) => (
              <div key={c.l} className={`px-6 py-7 text-center ${i > 0 ? 'border-zinc-800 max-lg:odd:border-l lg:border-l' : ''} ${i >= 2 ? 'max-lg:border-t max-lg:border-zinc-800' : ''}`}>
                <p className="font-display text-3xl font-bold text-white md:text-4xl"><Counter to={c.v} suffix={c.s} /></p>
                <p className="mt-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">{c.l}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const PLANS = [
  {
    name: 'VAPT Sprint',
    tag: 'Web · API · Network',
    price: '₹1.49L',
    unit: 'from / engagement',
    featured: false,
    features: ['Manual OWASP ASVS testing — no scanner-only reports', 'CVSS-scored findings with working PoC', 'Board-ready report in 5 business days', 'Free re-test after remediation', '1 hardening workshop for your engineers'],
  },
  {
    name: 'Red Team Operation',
    tag: 'Full-scope adversary simulation',
    price: '₹4.9L',
    unit: 'from / operation',
    featured: true,
    features: ['Covert campaign: access → evasion → objective', 'ATT&CK®-mapped attack narrative', 'Purple-team debrief with your SOC', 'Detection-rule tuning sprint included', '30-day re-attack to verify fixes'],
  },
  {
    name: 'Operator Academy',
    tag: 'Cohorts · Teams · Corporate',
    price: '₹24,999',
    unit: 'from / seat',
    featured: false,
    features: ['Live cyber-range labs in every module', 'Operator mentorship & portfolio reviews', 'Certification-aligned tracks (CEH, OSCP-style)', 'Team cohorts with private range tenancy', 'EMI + GST invoice for employers'],
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="relative scroll-mt-28 border-t border-zinc-900 bg-[#050505] py-24 md:py-32">
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" aria-hidden="true" />
      <div className="container relative">
        <Reveal>
          <SectionTag index="07" className="justify-center text-center">Engagement models</SectionTag>
          <h2 className="text-center font-display text-4xl font-bold uppercase leading-[1.02] tracking-tight text-white md:text-6xl">
            Fixed scope. <span className="text-primary">Fixed price.</span><br className="hidden md:block" /> No open meters.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-center text-zinc-400">Indicative starting prices in INR, ex-GST. Every engagement is quoted fixed after a free scoping call.</p>
        </Reveal>

        <Stagger className="mt-14 grid items-stretch gap-5 lg:grid-cols-3" gap={0.1}>
          {PLANS.map((p) => (
            <StaggerItem key={p.name} className="h-full">
              <motion.div
                whileHover={{ y: -5 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                className={p.featured
                  ? 'clip-panel relative flex h-full flex-col border border-primary bg-gradient-to-b from-primary/[0.14] to-zinc-950 p-8 shadow-[0_0_50px_-16px_hsl(var(--primary))]'
                  : 'relative flex h-full flex-col border border-zinc-800 bg-zinc-950 p-8'}
              >
                {p.featured && <Badge className="absolute right-6 top-6">Most deployed</Badge>}
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-red-400">{p.tag}</p>
                <h3 className="mt-3 font-display text-2xl font-bold uppercase text-white">{p.name}</h3>
                <p className="mt-6">
                  <span className="font-display text-5xl font-bold text-white">{p.price}</span>
                  <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">{p.unit}</span>
                </p>
                <ul className="mt-7 grid flex-1 gap-3 border-t border-zinc-900 pt-6">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2.5 text-sm text-zinc-300"><Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={3} />{f}</li>
                  ))}
                </ul>
                <Button asChild variant={p.featured ? 'default' : 'outline'} className="mt-8 w-full">
                  <a href="#contact">Scope my engagement</a>
                </Button>
              </motion.div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

const QUOTES = [
  ['Aegis found in three weeks what two prior pentests missed — an API flaw exposing customer PII. Their report got our board to fund the fix the same day.', 'CISO · Regional fintech, 4.2M customers'],
  ['Their red team walked our domain in 41 minutes. The purple-team debrief rewired our detections — we have not been caught sleeping since.', 'Head of Infrastructure · Logistics group'],
  ['I joined the SOC cohort anxious and under-qualified. Six months later I cleared the promotion board with my capstone as the centrepiece.', 'SOC Analyst · Academy alumna'],
];

export function Testimonials() {
  return (
    <section className="relative py-24 md:py-28" aria-label="Testimonials">
      <div className="container">
        <Reveal>
          <SectionTag index="08">Field reports</SectionTag>
          <h2 className="font-display text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">Proof, <span className="text-primary">not promises.</span></h2>
        </Reveal>
        <Stagger className="mt-12 grid gap-5 md:grid-cols-3" gap={0.1}>
          {QUOTES.map(([quote, who]) => (
            <StaggerItem key={who} className="h-full">
              <figure className="group flex h-full flex-col border border-zinc-800 bg-zinc-950 p-7 transition-colors hover:border-primary/50">
                <Quote className="size-6 text-primary" fill="currentColor" aria-hidden="true" />
                <blockquote className="mt-5 flex-1 text-[15px] leading-relaxed text-zinc-200">“{quote}”</blockquote>
                <figcaption className="mt-6 border-t border-zinc-900 pt-4 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">{who}</figcaption>
              </figure>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

const FAQS = [
  ['Will a red-team operation disrupt our production systems?', 'No. Every operation runs under signed rules of engagement with a named safety officer, emergency stop procedures and production-change windows. We prove impact with the minimum viable exploitation — we never exfiltrate real data or break services to make a point.'],
  ['How is Aegis different from running an automated scanner?', 'Scanners find known signatures. Our operators chain manual exploitation, business-logic abuse and identity attacks the way real adversaries do — then validate every finding by actually reaching the asset. Roughly 98% of our criticals are confirmed exploitable, versus single digits for scanner-only output.'],
  ['I’m new to cybersecurity. Where do I start?', 'Cybersecurity Foundations assumes zero background and gets you through networking, Linux and your first hardened lab in six weeks. From there, the Academy branches into ethical hacking, VAPT, blue team, cloud or GRC — each with live range labs and mentorship.'],
  ['Do you train our internal team privately?', 'Yes. Corporate cohorts run on private range tenancy with your stack (your cloud, your IdP patterns) and an executive debrief. We also run purple-team exercises that pair our red operators with your SOC in the same room.'],
  ['What does an engagement cost, really?', 'VAPT sprints start at ₹1.49L, full red-team operations at ₹4.9L, Academy seats at ₹24,999 — all fixed-scope after a free scoping call, ex-GST. No open-ended day rates, no surprise line items.'],
];

export function Faq() {
  return (
    <section id="faq" className="relative scroll-mt-28 border-t border-zinc-900 bg-[#050505] py-24 md:py-28">
      <div className="container grid gap-12 lg:grid-cols-[1fr_1.4fr]">
        <Reveal>
          <SectionTag index="09">Intel brief</SectionTag>
          <h2 className="font-display text-4xl font-bold uppercase leading-[1.02] tracking-tight text-white md:text-5xl">
            Questions<br />from the <span className="text-primary">field.</span>
          </h2>
          <p className="mt-5 max-w-sm text-zinc-400">Straight answers before you sign anything. Still unsure — a consultant, not a sales rep, replies within one business day.</p>
          <Button asChild variant="outline" className="mt-7"><a href="#contact">Ask a question</a></Button>
        </Reveal>
        <Reveal delay={0.1}>
          <Accordion type="single" collapsible defaultValue="faq-0">
            {FAQS.map(([q, a], i) => (
              <AccordionItem key={q} value={`faq-${i}`} className={i > 0 ? 'mt-3' : ''}>
                <AccordionTrigger>
                  <span><span className="mr-3 font-mono text-xs text-primary">Q{i + 1}</span>{q}</span>
                </AccordionTrigger>
                <AccordionContent>{a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}
