import { lazy, Suspense, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Crosshair, GraduationCap, TerminalSquare } from 'lucide-react';
import { Button } from './ui/button.jsx';
import { Counter, EASE } from './motion.jsx';
import { fetchSettings } from '../lib/api.js';
import SceneFallback from './SceneFallback.jsx';

const Scene3D = lazy(() => import('./Scene3D.jsx'));

const line = (delay) => ({
  initial: { y: '110%' },
  animate: { y: '0%' },
  transition: { duration: 0.85, delay, ease: EASE },
});

const COMMAND_LINES = [
  { phase: 'Recon', cmd: 'nmap -sV target.aegis.lab', result: '3 services · 1 exposed panel' },
  { phase: 'Initial Access', cmd: './exploit --module tomcat_ajp_lfi', result: 'Session opened — www-data' },
  { phase: 'Privilege Escalation', cmd: 'sudo -l', result: 'NOPASSWD path validated' },
  { phase: 'Lateral Movement', cmd: 'bloodhound --target DC01', result: '3 hops to Domain Admin' },
  { phase: 'Objective', cmd: 'aegis-report --attck --debrief', result: 'Coverage mapped · blue team notified' },
];

/** Single floating command panel over the globe — the hero's one live-fire artifact. */
function FloatingCommand() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % COMMAND_LINES.length), 2400);
    return () => clearInterval(id);
  }, []);
  const lineNow = COMMAND_LINES[index];

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0, y: [0, -8, 0] }}
      transition={{
        opacity: { delay: 1.2, duration: 0.6 },
        x: { delay: 1.2, duration: 0.6, ease: EASE },
        y: { delay: 1.2, repeat: Infinity, duration: 6, ease: 'easeInOut' },
      }}
      className="pointer-events-none absolute bottom-[21%] right-[4%] z-20 hidden w-[340px] border border-zinc-700/80 bg-black/70 px-4 py-3.5 backdrop-blur-md xl:block"
      aria-hidden="true"
    >
      <p className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.26em] text-zinc-500">
        <TerminalSquare className="size-4 text-red-500" />
        Live fire — simulated range
        <span className="ml-auto size-1.5 animate-pulse bg-red-500 shadow-[0_0_10px_rgba(225,6,0,0.9)]" />
      </p>
      <div className="mt-3 min-h-[52px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={lineNow.phase}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            <p className="truncate font-mono text-[12.5px] text-zinc-100">
              <span className="mr-2 font-bold text-red-500">$</span>{lineNow.cmd}
            </p>
            <p className="mt-1 truncate font-mono text-[11px] text-zinc-500">
              <span className="text-emerald-400">[+]</span> {lineNow.result}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-3 flex items-center gap-3 border-t border-zinc-800 pt-3">
        <div className="flex flex-1 gap-1" aria-hidden="true">
          {COMMAND_LINES.map((item, i) => (
            <span key={item.phase} className={`h-1 flex-1 transition-colors duration-500 ${i <= index ? 'bg-red-600' : 'bg-zinc-800'}`} />
          ))}
        </div>
        <span className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-400">
          {index + 1}/5 · {lineNow.phase}
        </span>
      </div>
    </motion.div>
  );
}

/**
 * Hero — deliberately simple: one bold statement, one subtle 3D globe as
 * ambience on the right, nothing floating, nothing competing with the copy.
 */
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
    <section id="top" className="relative flex min-h-[100svh] flex-col overflow-hidden">
      {/* 3D ambience — a single quiet globe, pushed right and dimmed */}
      <div className="absolute inset-0 opacity-40 sm:opacity-60" aria-hidden="true">
        <Suspense fallback={<SceneFallback className="h-full w-full" />}>
          <Scene3D variant="globe" className="h-full w-full" />
        </Suspense>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-background to-transparent" aria-hidden="true" />

      <div className="container relative flex flex-1 flex-col justify-center pb-16 pt-40">
        <motion.p
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="flex items-center gap-3 font-mono text-[11px] font-bold uppercase tracking-[0.32em] text-zinc-400"
        >
          <span className="h-[3px] w-10 bg-red-600 shadow-[0_0_12px_rgba(225,6,0,0.8)]" aria-hidden="true" />
          Red Team Institute — Offensive Security
        </motion.p>

        <h1 className="mt-7 font-impact uppercase leading-[0.92] tracking-wide text-white">
          <span className="block overflow-hidden pb-1">
            <motion.span className="block text-[15vw] sm:text-7xl lg:text-[104px]" {...line(0.08)}>We break in.</motion.span>
          </span>
          <span className="block overflow-hidden pb-2">
            <motion.span className="block text-[15vw] sm:text-7xl lg:text-[104px]" {...line(0.24)}>
              Before <span className="text-primary">criminals</span> do.
            </motion.span>
          </span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.5, ease: EASE }}
          className="mt-7 max-w-xl text-base leading-relaxed text-zinc-400 md:text-lg"
        >
          <span className="font-semibold text-white">VAPT, red-team operations and ethical hacking</span> — validated by
          exploitation, reported for the boardroom, re-tested until it holds.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.65, ease: EASE }}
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
          transition={{ duration: 0.7, delay: 0.85 }}
          className="mt-7 font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-600"
        >
          PTES · OWASP ASVS · MITRE ATT&CK® · NDA-first · Report in 5 days
        </motion.p>
      </div>

      <FloatingCommand />

      {/* bottom bar — configured stats when present, frameworks line otherwise */}
      <div className="container relative pb-10">
        {stats.length === 4 ? (
          <motion.dl
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 1.0, ease: EASE }}
            className="grid grid-cols-2 gap-x-6 gap-y-6 border-t border-zinc-800 pt-7 lg:grid-cols-4"
          >
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="order-2 mt-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">{s.label}</dt>
                <dd className="font-display text-3xl font-bold text-white md:text-4xl">
                  <Counter to={s.value} suffix={s.suffix} />
                </dd>
              </div>
            ))}
          </motion.dl>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 1.0 }}
            className="flex items-center justify-between border-t border-zinc-800 pt-5 font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-600"
            aria-hidden="true"
          >
            <span>VAPT · Red Team · Ethical Hacking · Purple Team</span>
            <span className="hidden items-center gap-2 sm:flex">
              Est. 2019 — Authorised testing only
              <motion.span animate={{ y: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}>
                <ChevronDown className="size-4 text-red-500" />
              </motion.span>
            </span>
          </motion.div>
        )}
      </div>
    </section>
  );
}
