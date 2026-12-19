import { lazy, Suspense, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Crosshair, GraduationCap, Radar, ShieldAlert, Target, Terminal, TerminalSquare } from 'lucide-react';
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

const TECHNIQUES = [
  { code: 'T1566.002', name: 'Spearphishing Link', phase: 'Initial Access' },
  { code: 'T1078', name: 'Valid Accounts', phase: 'Initial Access' },
  { code: 'T1059.001', name: 'PowerShell', phase: 'Execution' },
  { code: 'T1003.001', name: 'LSASS Memory', phase: 'Credential Access' },
  { code: 'T1021.002', name: 'SMB / Windows Admin Shares', phase: 'Lateral Movement' },
  { code: 'T1489', name: 'Service Stop', phase: 'Impact' },
];

const BEACON_LINES = [
  '[*] beacon check-in · jitter 23% · sleep 45s',
  '[+] 3 hosts enumerated · 1 high-value target',
  '[*] task queued: enumerate domain shares',
  '[!] EDR heartbeat nominal — staying dark',
  '[+] credential material staged for exfil rehearsal',
];

const OBJECTIVE_STEPS = ['Recon', 'Initial Access', 'Evasion', 'PrivEsc', 'Objective'];

function useCycle(length, ms) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % length), ms);
    return () => clearInterval(id);
  }, [length, ms]);
  return index;
}

function TechniqueTicker() {
  const index = useCycle(TECHNIQUES.length, 2400);
  const t = TECHNIQUES[index];
  return (
    <div className="w-64">
      <p className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-zinc-500">
        <Radar className="size-4 text-red-400" /> ATT&CK® sequence
        <span className="ml-auto text-red-400">{t.phase}</span>
      </p>
      <AnimatePresence mode="wait">
        <motion.div
          key={t.code}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="mt-2"
        >
          <p className="font-mono text-xl font-extrabold tracking-wide text-cyan-300">{t.code}</p>
          <p className="font-display text-sm font-bold leading-tight text-white">{t.name}</p>
        </motion.div>
      </AnimatePresence>
      <div className="mt-3 flex gap-1" aria-hidden="true">
        {TECHNIQUES.map((item, i) => (
          <span key={item.code} className={`h-1 flex-1 -skew-x-12 transition-colors duration-300 ${i <= index ? 'bg-red-600' : 'bg-zinc-800'}`} />
        ))}
      </div>
    </div>
  );
}

function BeaconCard() {
  const index = useCycle(BEACON_LINES.length, 2600);
  const visible = [0, 1, 2].map((offset) => BEACON_LINES[(index + offset) % BEACON_LINES.length]);
  return (
    <div className="w-72">
      <p className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-zinc-500">
        <Terminal className="size-4 text-red-400" /> implant-07 // c2 check-in
        <span className="ml-auto size-1.5 animate-pulse bg-emerald-400" aria-hidden="true" />
      </p>
      <div className="mt-2.5 space-y-1 font-mono text-[11px] leading-relaxed">
        {visible.map((line, i) => (
          <motion.p
            key={`${line}-${i}`}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1 - i * 0.28, x: 0 }}
            transition={{ duration: 0.3 }}
            className={line.startsWith('[!]') ? 'text-amber-300' : line.startsWith('[+]') ? 'text-emerald-300' : 'text-zinc-400'}
          >
            {line}
          </motion.p>
        ))}
      </div>
    </div>
  );
}

function ObjectiveCard() {
  const step = useCycle(OBJECTIVE_STEPS.length, 2100);
  return (
    <div className="w-60">
      <p className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-zinc-500">
        <Target className="size-4 text-red-400" /> Objective: Domain Admin
        <span className="ml-auto font-bold text-red-400">{Math.round(((step + 1) / OBJECTIVE_STEPS.length) * 100)}%</span>
      </p>
      <div className="mt-3 flex gap-1" aria-hidden="true">
        {OBJECTIVE_STEPS.map((label, i) => (
          <span key={label} className={`h-3.5 flex-1 -skew-x-12 transition-colors duration-500 ${i <= step ? 'bg-red-600 shadow-[0_0_10px_rgba(225,6,0,0.7)]' : 'bg-zinc-800'}`} />
        ))}
      </div>
      <p className="mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em]">
        <span className="text-zinc-500">Phase</span>
        <AnimatePresence mode="wait">
          <motion.span
            key={OBJECTIVE_STEPS[step]}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.25 }}
            className="font-bold text-zinc-100"
          >
            {step + 1}/5 · {OBJECTIVE_STEPS[step]}
          </motion.span>
        </AnimatePresence>
      </p>
    </div>
  );
}

function FloatCard({ className, delay = 0, duration = 5, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0, y: [0, -10, 0] }}
      transition={{
        opacity: { delay: 1.1 + delay, duration: 0.6 },
        x: { delay: 1.1 + delay, duration: 0.6, ease: EASE },
        y: { delay: 1.1 + delay, repeat: Infinity, duration, ease: 'easeInOut' },
      }}
      className={`pointer-events-none absolute z-20 hidden items-center gap-3 border border-zinc-700/80 bg-black/70 px-4 py-3 backdrop-blur-md xl:flex ${className || ''}`}
      aria-hidden="true"
    >
      {children}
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
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/55 to-transparent" aria-hidden="true" />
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
            <span className="block overflow-hidden pb-1"><motion.span className="block text-[17vw] sm:text-7xl lg:text-[92px]" {...line(0.22)}>Before <span className="text-outline-red glitch" data-text="CRIMINALS">CRIMINALS</span></motion.span></span>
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
        </div>

        {/* HUD coordinates */}
        <div className="pointer-events-none absolute right-0 top-6 hidden font-mono text-[10px] uppercase tracking-[0.24em] text-zinc-600 xl:block" aria-hidden="true">
          <p>Node // 28.61 — 77.20</p>
          <p className="mt-1 text-right text-red-500/80">Range // Live fire</p>
        </div>
      </div>

      {/* sweeping scan beam */}
      <div className="animate-scan-y pointer-events-none absolute inset-x-0 top-0 z-[5] h-28 bg-gradient-to-b from-transparent via-red-500/[0.08] to-transparent" aria-hidden="true" />

      {/* floating red-team HUD cards over the globe */}
      <FloatCard className="right-[4%] top-[21%]" delay={0} duration={5}>
        <TechniqueTicker />
      </FloatCard>

      <FloatCard className="right-[23%] top-[50%]" delay={0.15} duration={6}>
        <BeaconCard />
      </FloatCard>

      <FloatCard className="right-[6%] top-[64%]" delay={0.3} duration={5.5}>
        <ObjectiveCard />
      </FloatCard>

      {/* rotating seal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }}
        transition={{ opacity: { delay: 1.5 }, scale: { delay: 1.5 }, y: { delay: 1.5, repeat: Infinity, duration: 6, ease: 'easeInOut' } }}
        className="pointer-events-none absolute right-[34%] top-[16%] z-20 hidden size-28 xl:block"
        aria-hidden="true"
      >
        <svg viewBox="0 0 100 100" className="animate-spin-slow size-full">
          <defs><path id="seal-circle" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" /></defs>
          <text className="fill-zinc-400 font-mono text-[8.2px] font-bold uppercase tracking-[0.22em]">
            <textPath href="#seal-circle">Aegis Red Team · Authorised Testing ·</textPath>
          </text>
        </svg>
        <Crosshair className="absolute left-1/2 top-1/2 size-7 -translate-x-1/2 -translate-y-1/2 text-red-500" />
      </motion.div>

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
