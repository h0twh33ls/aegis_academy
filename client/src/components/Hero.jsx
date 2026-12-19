import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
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

const OPS_SCRIPT = [
  {
    phase: 'Recon',
    cmd: 'nmap -sV -sC target.aegis.lab',
    out: ['22/tcp open ssh OpenSSH_9.3', '443/tcp open https nginx — HTTP/2', '8080/tcp open http-proxy Apache Tomcat 10.1.8'],
  },
  {
    phase: 'Initial Access',
    cmd: './exploit --module tomcat_ajp_lfi -o session',
    out: ['[*] Crafted AJP packet delivered', '[+] Session opened · uid=www-data(33)'],
  },
  {
    phase: 'Privilege Escalation',
    cmd: 'sudo -l',
    out: ['(root) NOPASSWD: /opt/lab/backup.sh', '[+] Escalation path validated — staying low and slow'],
  },
  {
    phase: 'Objective',
    cmd: 'aegis-report --attck --debrief',
    out: ['[+] Objective reached (simulated lab)', '[*] Debrief packet sealed · blue team notified'],
  },
];

function useCycle(length, ms) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % length), ms);
    return () => clearInterval(id);
  }, [length, ms]);
  return index;
}

function OpsConsole() {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [typed, setTyped] = useState(0);
  const [outShown, setOutShown] = useState(0);
  const logRef = useRef(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [5, -5]), { stiffness: 150, damping: 20 });
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-7, 7]), { stiffness: 150, damping: 20 });

  const current = OPS_SCRIPT[phaseIdx];

  // Typing → output → next phase state machine.
  useEffect(() => {
    let t;
    if (typed < current.cmd.length) {
      t = setTimeout(() => setTyped((v) => v + 1), 34);
    } else if (outShown < current.out.length) {
      t = setTimeout(() => setOutShown((v) => v + 1), 420);
    } else if (phaseIdx < OPS_SCRIPT.length - 1) {
      t = setTimeout(() => { setPhaseIdx((v) => v + 1); setTyped(0); setOutShown(0); }, 1500);
    } else {
      t = setTimeout(() => { setPhaseIdx(0); setTyped(0); setOutShown(0); }, 2600);
    }
    return () => clearTimeout(t);
  }, [phaseIdx, typed, outShown, current]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [phaseIdx, typed, outShown]);

  const onTilt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    rawX.set((e.clientX - r.left) / r.width - 0.5);
    rawY.set((e.clientY - r.top) / r.height - 0.5);
  };
  const resetTilt = () => { rawX.set(0); rawY.set(0); };

  const lineClass = (line) => (line.startsWith('[!]') ? 'text-amber-300' : line.startsWith('[+]') ? 'text-zinc-100' : 'text-zinc-400');

  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.9, ease: EASE }}
      className="relative"
    >
      <div className="pointer-events-none absolute -inset-6 bg-[radial-gradient(closest-side,rgba(225,6,0,0.14),transparent)]" aria-hidden="true" />
      <motion.div
        style={{ rotateX, rotateY, transformPerspective: 1100 }}
        onMouseMove={onTilt}
        onMouseLeave={resetTilt}
        className="hud-corner relative border border-zinc-700/90 bg-black/85 shadow-[0_40px_90px_-30px_rgba(225,6,0,0.55)] backdrop-blur-md"
        aria-label="Simulated red-team operation console"
      >
        <div className="flex items-center gap-3 border-b border-zinc-800 px-5 py-3.5">
          <TerminalSquare className="size-4.5 shrink-0 text-red-500" />
          <span className="font-mono text-[11px] font-bold tracking-wide text-zinc-200">aegis@ops:~<span className="text-zinc-500"> / operation-live-fire</span></span>
          <span className="ml-auto flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.2em]">
            <span className={`size-1.5 ${phaseIdx >= 1 ? 'bg-emerald-400' : 'animate-pulse bg-amber-400'}`} aria-hidden="true" />
            <span className={phaseIdx >= 1 ? 'text-emerald-300' : 'text-amber-300'}>{phaseIdx >= 1 ? 'Session open' : 'Staging'}</span>
          </span>
        </div>

        <div ref={logRef} className="scanlines h-[272px] overflow-y-auto scroll-smooth px-5 py-4 font-mono text-[12.5px] leading-[1.75] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {OPS_SCRIPT.slice(0, phaseIdx).map((phase) => (
            <div key={phase.phase} className="mb-3">
              <p className="text-zinc-100"><span className="mr-2 font-bold text-red-500">$</span>{phase.cmd}</p>
              {phase.out.map((line) => <p key={line} className={`pl-5 ${lineClass(line)}`}>{line}</p>)}
            </div>
          ))}
          <div>
            <p className="text-zinc-100">
              <span className="mr-2 font-bold text-red-500">$</span>
              {current.cmd.slice(0, typed)}
              <span className="ml-0.5 inline-block animate-blink text-red-500" aria-hidden="true">▊</span>
            </p>
            {current.out.slice(0, outShown).map((line) => (
              <motion.p key={line} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className={`pl-5 ${lineClass(line)}`}>
                {line}
              </motion.p>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4 border-t border-zinc-800 px-5 py-3.5">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-zinc-500">ATT&amp;CK® coverage</span>
          <div className="flex flex-1 gap-1" aria-hidden="true">
            {OPS_SCRIPT.map((phase, i) => (
              <span key={phase.phase} className={`h-1.5 flex-1 transition-colors duration-500 ${i < phaseIdx ? 'bg-red-600' : i === phaseIdx ? 'bg-red-500/60' : 'bg-zinc-800'}`} />
            ))}
          </div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-300">
            {phaseIdx + 1}/4 · {current.phase}
          </span>
        </div>
      </motion.div>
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
      <div className="absolute inset-0 opacity-40 sm:opacity-80" aria-hidden="true">
        <Suspense fallback={<SceneFallback className="h-full w-full" />}>
          <Scene3D variant="globe" className="h-full w-full" />
        </Suspense>
      </div>
      {/* readability + atmosphere */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-60 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_35%,black,transparent)]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-primary/70 shadow-[0_0_18px_hsl(var(--primary))]" aria-hidden="true" />

      <div className="container relative">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="min-w-0">
          <motion.div initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE }} className="mb-7 flex flex-wrap items-center gap-3">
            <Badge variant="destructive"><ShieldAlert className="size-3.5" /> Offensive security · Est. 2019</Badge>
            <span className="hidden font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-zinc-500 sm:block">Id_ AEGIS-OPS // Clearance: Public</span>
          </motion.div>

          <h1 className="font-display text-[13.5vw] font-bold leading-[0.98] tracking-tight text-white sm:text-6xl lg:text-[76px]">
            <span className="block overflow-hidden pb-1"><motion.span className="block" {...line(0.08)}>We break in.</motion.span></span>
            <span className="block overflow-hidden pb-2"><motion.span className="block" {...line(0.24)}>Before <span className="-skew-x-6 inline-block font-black italic text-primary">criminals</span> do.</motion.span></span>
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

          <OpsConsole />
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
