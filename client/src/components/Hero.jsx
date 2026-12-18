import { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, ChevronDown, Crosshair, GraduationCap, Lock, ShieldAlert, TerminalSquare } from 'lucide-react';
import { Button } from './ui/button.jsx';
import { Badge } from './ui/badge.jsx';
import { Counter, EASE } from './motion.jsx';
import { fetchSettings } from '../lib/api.js';

const Scene3D = lazy(() => import('./Scene3D.jsx'));

const line = (delay) => ({
  initial: { y: '110%' },
  animate: { y: '0%' },
  transition: { duration: 0.9, delay, ease: EASE },
});

function PacketCounter() {
  const [pkts, setPkts] = useState(48291);
  useEffect(() => {
    const id = setInterval(() => setPkts((v) => Math.max(31000, v + Math.round((Math.random() - 0.42) * 2400))), 900);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{pkts.toLocaleString('en-IN')}</span>;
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
      {/* 3D layer — a single canvas: full-bleed & faint on mobile, right-weighted on desktop */}
      <div className="absolute inset-y-0 right-0 w-full opacity-40 sm:w-[64%] sm:opacity-90" aria-hidden="true">
        <Suspense fallback={null}>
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
          <p className="mt-1 text-right text-red-500/80">Target locked</p>
        </div>
      </div>

      {/* sweeping scan beam */}
      <div className="animate-scan-y pointer-events-none absolute inset-x-0 top-0 z-[5] h-28 bg-gradient-to-b from-transparent via-red-500/[0.08] to-transparent" aria-hidden="true" />

      {/* floating HUD intel cards over the globe */}
      <FloatCard className="right-[4%] top-[21%]" delay={0} duration={5}>
        <Activity className="size-5 text-red-400" />
        <span>
          <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-zinc-500">Packets / sec</span>
          <span className="block font-display text-lg font-bold leading-tight text-white"><PacketCounter /></span>
        </span>
        <span className="size-1.5 animate-pulse bg-emerald-400" aria-hidden="true" />
      </FloatCard>

      <FloatCard className="right-[24%] top-[52%]" delay={0.15} duration={6}>
        <Crosshair className="animate-spin-slow size-6 text-red-400" />
        <span>
          <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-zinc-500">Target locked</span>
          <span className="block font-mono text-xs font-bold text-white">185.220.××.×× :443</span>
        </span>
      </FloatCard>

      <FloatCard className="right-[7%] top-[63%]" delay={0.3} duration={5.5}>
        <Lock className="size-5 text-cyan-300" />
        <span>
          <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-zinc-500">Session</span>
          <span className="block font-mono text-xs font-bold text-white">ENCRYPTED · TLS 1.3</span>
        </span>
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
