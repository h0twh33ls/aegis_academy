import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight, Bug, Check, CloudCog, Crosshair, FileCheck2, Radar, ShieldAlert,
} from 'lucide-react';
import { fetchServices } from '../lib/api.js';
import { Badge } from './ui/badge.jsx';
import { Button } from './ui/button.jsx';
import { Reveal, SectionTag, Stagger, StaggerItem } from './motion.jsx';

const ICONS = {
  vapt: Crosshair,
  'red-team': ShieldAlert,
  'ethical-hacking': Bug,
  'cloud-security': CloudCog,
  'soc-blue-team': Radar,
  'compliance-audit': FileCheck2,
};

export default function Services() {
  const [services, setServices] = useState([]);
  const [live, setLive] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchServices().then(({ services: s, live: isLive }) => {
      if (!alive) return;
      setServices(s);
      setLive(isLive);
    });
    return () => { alive = false; };
  }, []);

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
              Every finding is manually exploited, impact-proven and mapped to MITRE ATT&amp;CK®.
              If we can’t break it, we say so — in writing.
              {!live && <span className="text-zinc-600"> (Catalogue preview — start the API for live data.)</span>}
            </p>
          </div>
        </Reveal>

        <Stagger className="mt-14 grid gap-px border border-zinc-800 bg-zinc-800 md:grid-cols-2 xl:grid-cols-3">
          {services.map((s, i) => {
            const Icon = ICONS[s.slug] || Crosshair;
            return (
              <StaggerItem key={s.slug}>
                <motion.article
                  whileHover={{ y: -4 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                  className="group relative flex h-full flex-col overflow-hidden bg-zinc-950 p-7"
                >
                  <span className="pointer-events-none absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100" aria-hidden="true" />
                  <span className="pointer-events-none absolute -right-3 -top-5 font-impact text-[84px] leading-none text-white/[0.04] transition-colors group-hover:text-primary/15" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="relative mb-6 flex items-start justify-between">
                    <span className="clip-btn grid size-12 place-items-center border border-zinc-800 bg-zinc-900 text-red-400 transition-all duration-300 group-hover:border-primary group-hover:bg-primary group-hover:text-white">
                      <Icon className="size-6" strokeWidth={1.8} />
                    </span>
                    {s.tag && <Badge variant={i % 2 ? 'cyan' : 'default'}>{s.tag}</Badge>}
                  </div>
                  <h3 className="relative font-display text-2xl font-bold uppercase tracking-tight text-white">{s.title}</h3>
                  <p className="relative mt-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-red-400">{s.subtitle}</p>
                  <p className="relative mt-4 flex-1 text-sm leading-relaxed text-zinc-400">{s.description}</p>
                  <ul className="relative mt-5 grid gap-2.5 border-t border-zinc-900 pt-5">
                    {(s.points || []).map((p) => (
                      <li key={p} className="flex gap-2.5 text-sm text-zinc-300">
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={3} /> {p}
                      </li>
                    ))}
                  </ul>
                  <a href="#contact" className="relative mt-6 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-300 transition-colors hover:text-primary">
                    Scope this operation <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </motion.article>
              </StaggerItem>
            );
          })}
        </Stagger>

        <Reveal delay={0.1} className="mt-px">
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
