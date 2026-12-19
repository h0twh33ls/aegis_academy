import { lazy, Suspense, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Crosshair, GraduationCap, ShieldAlert, TerminalSquare } from 'lucide-react';
import { Button } from './ui/button.jsx';
import { Badge } from './ui/badge.jsx';
import { Counter, EASE } from './motion.jsx';
import { fetchSettings } from '../lib/api.js';
import SceneFallback from './SceneFallback.jsx';

const Scene3D = lazy(() => import('./Scene3D.jsx'));

const line = (delay) => ({
  initial: { y: '110%' },
  animate: { y: '0%' },
  transition: { duration: 0.9, delay, ease: EASE },
});

const OPERATION = [
  { phase: 'Recon', code: 'nmap -sV target.aegis.lab', result: '3 services fingerprinted · 1 exposed panel' },
  { phase: 'Initial Access', code: './exploit --module tomcat_ajp_lfi', result: 'Session opened — www-data shell' },
  { phase: 'Privilege Escalation', code: 'sudo -l', result: 'NOPASSWD path validated' },
  { phase: 'Lateral Movement', code: 'bloodhound --target DC01', result: 'Shortest path: 3 hops to Domain Admin' },
  { phase: 'Objective', code: 'aegis-report --debrief', result: 'ATT&CK mapped · blue team notified' },
];

function useCycle(length, ms) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % length), ms);
    return () => clearInterval(id);
  }, [length, ms]);
  return index;
}

function OperationStrip() {
  const step = useCycle(OPERATION.length, 2400);
  const op = OPERATION[step];
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 1.0, ease: EASE }}
      className="mt-8 max-w-xl border border-zinc-800 bg-black/60 backdrop-blur-sm"
      aria-label="Live simulated operation"
    >
      <div className="flex items-center gap-3 px-4 pt-3.5">
        <span className="size-1.5 animate-pulse bg-red-500 shadow-[0_0_10px_rgba(225,6,0,0.9)]" aria-hidden="true" />
        <span className="font-mono text-[9px] font-bold uppercase tracking-[0.26em] text-zinc-500">Live operation — simulated range</span>
        <span className="ml-auto font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-red-400">
          Phase {step + 1}/{OPERATION.length}
        </span>
      </div>
      <div className="mx-4 mt-3 flex gap-1" aria-hidden="true">
        {OPERATION.map((item, i) => (
          <span key={item.phase} className={`h-1 flex-1 transition-colors duration-500 ${i <= step ? 'bg-red-600' : 'bg-zinc-800'}`} />
        ))}
      </div>
      <div className="min-h-[68px] px-4 pb-3.5 pt-3">
        <AnimatePresence mode="wait">
          <motion.div
            key={op.phase}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            <p className="truncate font-mono text-[13px] text-zinc-100">
              <span className="mr-2 font-bold text-red-500">$</span>{op.code}
            </p>
            <p className="mt-1 truncate font-mono text-[11px] text-zinc-500">
              <span className="text-emerald-400">[+]</span> {op.result}
              <span className="text-zinc-300"> · {op.phase}</span>
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}



export default function Hero() {
  const [stats, setStats] = useState([]);
  useEffect(() => {
    let alive = true;
    fetchSettings().then((s) => {
      if (alive && Array.isArray(s.heroStats) && s.heroStats.length === 4) setStats(s.heroStats);
    });
    return () => { alive = false; };
  }, []);

  return (
    <section id="top" className="relative overflow-hidden pt-36 md:pt-44">
      {/* 3D layer — full-bleed canvas; the globe itself is offset right inside the scene on desktop */}
      <div className="absolute inset-0 opacity-45 sm:opacity-100" aria-hidden="true">
        <Suspense fallback={<SceneFallback className="h-full w-full" />}>
          <Scene3D variant="globe" className="h-full w-full" />
        </Suspense>
      </div>
      {/* readability + atmosphere */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-60 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_35%,black,transparent)]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-primary/70 shadow-[0_0_18px_hsl(var(--primary))]" aria-hidden="true" />

      <div className="container relative">
        <div className="max-w-3xl">
          <motion.div initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE }} className="mb-7 flex flex-wrap items-center gap-3">
            <Badge variant="destructive"><ShieldAlert className="size-3.5" /> Offensive security · Est. 2019</Badge>
            <span className="hidden font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-zinc-500 sm:block">Id_ AEGIS-OPS // Clearance: Public</span>
          </motion.div>

          <h1 className="font-impact uppercase leading-[0.92] tracking-wide text-white">
            <span className="block overflow-hidden pb-1"><motion.span className="block text-[17vw] sm:text-7xl lg:text-[92px]" {...line(0.08)}>We break in.</motion.span></span>
            <span className="block overflow-hidden pb-1"><motion.span className="block text-[17vw] sm:text-7xl lg:text-[92px]" {...line(0.22)}>Before <span className="text-outline-red">CRIMINALS</span></motion.span></span>
            <span className="block overflow-hidden pb-2"><motion.span className="block text-[17vw] text-primary sm:text-7xl lg:text-[92px]" {...line(0.36)}>do.</motion.span></span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.55, ease: EASE }}
            className="mt-6 max-w-xl text-base leading-relaxed text-zinc-400 md:text-lg"
          >
            Aegis runs <span className="font-semibold text-white">VAPT, red-team operations and ethical-hacking engagements</span> against
            banks, SaaS platforms and hospitals — then trains your people in our Academy to make sure it never works twice.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.7, ease: EASE }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <Button asChild size="lg">
              <a href="#contact"><Crosshair /> Launch an attack simulation</a>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a href="#academy"><GraduationCap /> Train as an operator</a>
            </Button>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.9 }}
            className="mt-6 flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-600"
          >
            <TerminalSquare className="size-4 text-primary" aria-hidden="true" />
            PTES · OWASP ASVS · MITRE ATT&amp;CK® · NDA-first · Report in 5 days
          </motion.p>

          <OperationStrip />
        </div>
      </div>

      {/* sweeping scan beam */}
      <div className="animate-scan-y pointer-events-none absolute inset-x-0 top-0 z-[5] h-28 bg-gradient-to-b from-transparent via-red-500/[0.08] to-transparent" aria-hidden="true" />

      {/* stats strip — configured in Admin → Settings */}
      {stats.length === 4 && (
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 1.0, ease: EASE }}
        className="container relative mt-16 md:mt-24"
      >
        <dl className="hud-corner grid grid-cols-2 border border-zinc-800 bg-black/70 backdrop-blur-md lg:grid-cols-4">
          {stats.map((s, i) => (
            <div key={s.label} className={`px-6 py-6 ${i > 0 ? 'border-zinc-800 max-lg:odd:border-l lg:border-l' : ''} ${i >= 2 ? 'max-lg:border-t max-lg:border-zinc-800' : ''}`}>
              <dt className="font-display text-3xl font-bold text-white md:text-4xl">
                <Counter to={s.value} suffix={s.suffix} />
              </dt>
              <dd className="mt-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">{s.label}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 hidden justify-center md:flex" aria-hidden="true">
          <motion.span animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }} className="text-zinc-500">
            <ChevronDown className="size-5" />
          </motion.span>
        </div>
      </motion.div>
      )}
    </section>
  );
}
