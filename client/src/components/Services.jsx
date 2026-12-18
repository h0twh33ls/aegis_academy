import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight, Bug, CalendarClock, Check, ClipboardList, CloudCog, Crosshair, FileCheck2,
  FileSearch, RefreshCw, Radar, ShieldAlert, ShieldCheck, Target, Users, Zap,
} from 'lucide-react';
import { fetchServices } from '../lib/api.js';
import { Badge } from './ui/badge.jsx';
import { Button } from './ui/button.jsx';
import { Reveal, SectionTag, EASE } from './motion.jsx';
import { cn } from '../lib/utils.js';

const ICONS = {
  vapt: Crosshair,
  'red-team': ShieldAlert,
  'ethical-hacking': Bug,
  'cloud-security': CloudCog,
  'soc-blue-team': Radar,
  'compliance-audit': FileCheck2,
};

const FALLBACK_FACTS = {
  vapt: { timeline: '5–10 business days testing, report in 5 days', format: 'Fixed-scope web, API, mobile, cloud and network testing', standards: ['PTES', 'OWASP ASVS', 'CVSS v4'] },
  'red-team': { timeline: '3–6 weeks delivery', format: 'Covert full-scope adversary simulation', standards: ['MITRE ATT&CK®', 'PTES'] },
  'ethical-hacking': { timeline: '1–3 week sprints', format: 'External, internal, wireless and human-layer testing', standards: ['PTES', 'MITRE ATT&CK®'] },
  'cloud-security': { timeline: '1–3 weeks by estate size', format: 'AWS / Azure / GCP architecture and DevSecOps review', standards: ['CIS Benchmarks', 'Well-Architected'] },
  'soc-blue-team': { timeline: 'Assessment 2–4 weeks; retainers ongoing', format: 'SOC assessment, detection engineering, IR retainer', standards: ['MITRE ATT&CK®', 'NIST CSF'] },
  'compliance-audit': { timeline: '4–10 weeks to audit-ready', format: 'ISO 27001, SOC 2, PCI DSS, HIPAA, DPDP readiness', standards: ['ISO 27001', 'SOC 2', 'PCI DSS v4'] },
};

const PRINCIPLES = [
  { icon: Target, title: 'Exploitation proven', text: 'No finding is reported on a scanner signature alone — if we claim it, we exploited it in your scoped environment.' },
  { icon: FileSearch, title: 'Evidence replayable', text: 'Every claim ships with request/response evidence and reproduction steps your engineers can rerun themselves.' },
  { icon: ShieldCheck, title: 'Impact quantified', text: 'Findings are scored against your business context — data exposure, money movement, operational risk — not vendor severity defaults.' },
  { icon: RefreshCw, title: 'Fix verified', text: 'Remediation is re-tested and the report re-issued. “Fixed” means we failed to exploit it the second time.' },
];

function FactRow({ icon: Icon, label, children }) {
  return (
    <div className="border-b border-zinc-900 py-3.5 last:border-none">
      <dt className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-500">
        <Icon className="size-4 text-red-500" /> {label}
      </dt>
      <dd className="mt-2 text-sm leading-relaxed text-zinc-200">{children}</dd>
    </div>
  );
}

export default function Services() {
  const [services, setServices] = useState([]);
  const [live, setLive] = useState(true);
  const [selectedSlug, setSelectedSlug] = useState(null);

  useEffect(() => {
    let alive = true;
    fetchServices().then(({ services: s, live: isLive }) => {
      if (!alive) return;
      setServices(s);
      setLive(isLive);
      setSelectedSlug((prev) => prev || s[0]?.slug || null);
    });
    return () => { alive = false; };
  }, []);

  const selected = services.find((s) => s.slug === selectedSlug) || services[0];
  const defaults = FALLBACK_FACTS[selected?.slug] || {};
  const details = selected?.details?.length ? selected.details : [selected?.description].filter(Boolean);
  const deliverables = selected?.deliverables?.length ? selected.deliverables : (selected?.points || []);
  const standards = selected?.standards?.length ? selected.standards : (defaults.standards || []);
  const timeline = selected?.timeline || defaults.timeline || 'Scoped per engagement';
  const format = selected?.format || defaults.format || 'Fixed-scope engagement';

  return (
    <section id="services" className="relative scroll-mt-28 py-24 md:py-32">
      <div className="container">
        <Reveal>
          <SectionTag index="01">Offensive operations</SectionTag>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="max-w-2xl font-display text-4xl font-bold uppercase leading-[1.02] tracking-tight text-white md:text-6xl">
              No scanner noise.<br /><span className="text-primary">Only validated access.</span>
            </h2>
            <p className="max-w-md text-zinc-400">
              Every engagement is run by the same operators who teach in our Academy: manual-first,
              evidence-backed and mapped to the frameworks your board and auditors trust.
              {!live && <span className="text-zinc-600"> (Catalogue preview — start the API for live data.)</span>}
            </p>
          </div>
        </Reveal>

        {/* validation doctrine */}
        <Reveal delay={0.06} className="mt-12 grid gap-10 border border-zinc-800 bg-zinc-950/70 p-7 md:p-9 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.26em] text-red-400">The validation standard</h3>
            <p className="mt-4 leading-relaxed text-zinc-300">
              A scanner tells you what <em>might</em> be wrong. That output is a hypothesis — and hypotheses don’t get
              budgets approved, audits passed, or breaches stopped. Our operators take each candidate finding, exploit it,
              chain it with the next weakness, and prove the business impact end-to-end before it ever reaches your report.
            </p>
            <p className="mt-3 leading-relaxed text-zinc-400">
              If we cannot exploit it, we say so — plainly, with the evidence of what we tried. That discipline is why
              roughly 98% of our critical findings are confirmed exploitable on re-test, and why the reports that follow
              them get funded instead of filed.
            </p>
            <div className="mt-6 flex flex-wrap gap-2" aria-label="Frameworks">
              {['PTES', 'OWASP WSTG / ASVS', 'MITRE ATT&CK®', 'CVSS v4', 'NIST SP 800-115', 'CIS Benchmarks'].map((f) => (
                <span key={f} className="border border-zinc-800 bg-zinc-900/60 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-300">{f}</span>
              ))}
            </div>
          </div>
          <ul className="grid gap-px border border-zinc-800 bg-zinc-800 sm:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <li key={p.title} className="bg-zinc-950 p-5">
                <p.icon className="size-6 text-red-500" strokeWidth={1.8} />
                <h4 className="mt-3 font-display text-sm font-bold uppercase text-white">{p.title}</h4>
                <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-500">{p.text}</p>
              </li>
            ))}
          </ul>
        </Reveal>

        {/* master / detail service brief */}
        <Reveal delay={0.1} className="mt-6">
          {services.length === 0 ? (
            <p className="border border-zinc-800 bg-zinc-950 py-16 text-center font-mono text-xs uppercase tracking-[0.24em] text-zinc-500">
              Loading operations<span className="ml-1 inline-block animate-blink">▊</span>
            </p>
          ) : (
            <div className="grid gap-px border border-zinc-800 bg-zinc-800 lg:grid-cols-[340px_1fr]">
              {/* selector */}
              <div className="flex overflow-x-auto bg-black lg:flex-col lg:overflow-visible" role="tablist" aria-label="Services">
                {services.map((s, i) => {
                  const Icon = ICONS[s.slug] || Crosshair;
                  const active = s.slug === selected?.slug;
                  return (
                    <button
                      key={s.slug}
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedSlug(s.slug)}
                      className={cn(
                        'group relative min-w-[230px] shrink-0 border-b border-zinc-900 px-5 py-5 text-left transition-colors lg:min-w-0',
                        active ? 'bg-red-500/[0.08]' : 'hover:bg-zinc-900/70',
                      )}
                    >
                      {active && <span className="absolute inset-y-0 left-0 w-[3px] bg-red-600 shadow-[0_0_14px_hsl(var(--primary))]" aria-hidden="true" />}
                      <span className="flex items-center gap-3">
                        <span className={cn('font-mono text-[10px] font-bold', active ? 'text-red-400' : 'text-zinc-600')}>{String(i + 1).padStart(2, '0')}</span>
                        <Icon className={cn('size-5', active ? 'text-red-400' : 'text-zinc-500 group-hover:text-zinc-300')} strokeWidth={1.9} />
                        <span className={cn('font-display text-base font-bold uppercase tracking-tight', active ? 'text-white' : 'text-zinc-300')}>{s.title}</span>
                      </span>
                      <span className="mt-1.5 block pl-9 font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">{s.subtitle}</span>
                      {s.tag && <span className="mt-2.5 block pl-9"><Badge variant={active ? 'default' : 'secondary'}>{s.tag}</Badge></span>}
                    </button>
                  );
                })}
              </div>

              {/* detail panel */}
              <div className="relative min-w-0 bg-zinc-950">
                <AnimatePresence mode="wait">
                  {selected && (
                    <motion.div
                      key={selected.slug}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.35, ease: EASE }}
                      className="p-7 md:p-9"
                      role="tabpanel"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <span className="clip-btn grid size-13 place-items-center border border-zinc-800 bg-zinc-900 p-3 text-red-400">
                            {(() => { const Icon = ICONS[selected.slug] || Crosshair; return <Icon className="size-6" strokeWidth={1.8} />; })()}
                          </span>
                          <div>
                            <h3 className="font-display text-2xl font-bold uppercase tracking-tight text-white md:text-3xl">{selected.title}</h3>
                            <p className="mt-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-red-400">{selected.subtitle}</p>
                          </div>
                        </div>
                        <span className="flex items-center gap-1.5 border border-zinc-800 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-300">
                          <CalendarClock className="size-3.5 text-red-500" /> {timeline}
                        </span>
                      </div>

                      <p className="mt-6 text-[17px] leading-relaxed text-zinc-200">{selected.description}</p>
                      {details.map((para, i) => (
                        <p key={i} className="mt-3 leading-relaxed text-zinc-400">{para}</p>
                      ))}
                      {details.length <= 1 && selected.description && null}

                      <div className="mt-9 grid gap-8 md:grid-cols-2">
                        <div>
                          <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-red-400">What you receive</h4>
                          <ul className="mt-4 grid gap-2.5">
                            {deliverables.map((d) => (
                              <li key={d} className="flex gap-2.5 text-sm leading-relaxed text-zinc-200">
                                <Check className="mt-0.5 size-4 shrink-0 text-red-500" strokeWidth={3} /> {d}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <dl>
                          <FactRow icon={CalendarClock} label="Timeline">{timeline}</FactRow>
                          <FactRow icon={ClipboardList} label="Engagement format">{format}</FactRow>
                          {selected.whoFor && (
                            <FactRow icon={Users} label="Who this is for">{selected.whoFor}</FactRow>
                          )}
                          {standards.length > 0 && (
                            <FactRow icon={ShieldCheck} label="Standards & frameworks">
                              <span className="flex flex-wrap gap-1.5">
                                {standards.map((st) => (
                                  <span key={st} className="border border-zinc-800 bg-zinc-900/70 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-300">{st}</span>
                                ))}
                              </span>
                            </FactRow>
                          )}
                        </dl>
                      </div>

                      {selected.sampleOutcome && (
                        <figure className="mt-8 border-l-2 border-red-600 bg-red-500/[0.06] px-5 py-4">
                          <figcaption className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-red-400">
                            <Target className="size-4" /> Sample validated outcome
                          </figcaption>
                          <blockquote className="mt-2 leading-relaxed text-zinc-200">{selected.sampleOutcome}</blockquote>
                        </figure>
                      )}

                      <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-zinc-900 pt-6">
                        <Button asChild>
                          <a href="#contact"><Zap /> Scope this operation</a>
                        </Button>
                        <a href="#academy" className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-400 transition-colors hover:text-red-400">
                          Train your team in-house <ArrowRight className="size-4" />
                        </a>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}
        </Reveal>

        <Reveal delay={0.12} className="mt-6">
          <div className="clip-panel flex flex-col items-start justify-between gap-6 border border-primary/40 bg-gradient-to-r from-primary/15 via-zinc-950 to-zinc-950 p-8 md:flex-row md:items-center">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-red-400">Not sure where you stand?</p>
              <h3 className="mt-2 font-display text-2xl font-bold uppercase text-white">Free 30-minute threat-modelling call</h3>
              <p className="mt-1 max-w-xl text-sm text-zinc-400">We map your external attack surface live on the call and recommend the smallest engagement that gives real assurance.</p>
            </div>
            <Button asChild size="lg" className="shrink-0"><a href="#contact">Get my scoping call</a></Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
