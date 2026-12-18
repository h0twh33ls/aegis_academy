import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUp, Command, Siren, TerminalSquare } from 'lucide-react';
import { aegisEvent, cn, navigateTo } from '../lib/utils.js';

/* ------------------------------------------------------------------ cursor */
export function CursorFX() {
  const [enabled, setEnabled] = useState(false);
  const [hovering, setHovering] = useState(false);
  const mx = useMotionValue(-100);
  const my = useMotionValue(-100);
  const ringX = useSpring(mx, { stiffness: 260, damping: 24, mass: 0.5 });
  const ringY = useSpring(my, { stiffness: 260, damping: 24, mass: 0.5 });
  const bg = useMotionTemplate`radial-gradient(560px circle at ${mx}px ${my}px, rgba(225,6,0,0.075), transparent 65%)`;

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;
    setEnabled(true);
    const move = (e) => { mx.set(e.clientX); my.set(e.clientY); };
    const over = (e) => setHovering(Boolean(e.target.closest?.('a, button, input, select, textarea, [role="button"]')));
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('mouseover', over, { passive: true });
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('mouseover', over); };
  }, [mx, my]);

  if (!enabled) return null;
  return (
    <>
      <motion.div className="pointer-events-none fixed inset-0 z-[35]" style={{ background: bg }} aria-hidden="true" />
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[100]"
        style={{ x: ringX, y: ringY }}
        aria-hidden="true"
      >
        <motion.div
          animate={{ scale: hovering ? 1.9 : 1, rotate: hovering ? 45 : 0, opacity: 0.95 }}
          transition={{ type: 'spring', stiffness: 380, damping: 22 }}
          className="relative -ml-[18px] -mt-[18px] size-9 border border-red-500/80"
        >
          <span className="absolute left-1/2 top-[-5px] h-2 w-px -translate-x-1/2 bg-red-500" />
          <span className="absolute bottom-[-5px] left-1/2 h-2 w-px -translate-x-1/2 bg-red-500" />
          <span className="absolute left-[-5px] top-1/2 h-px w-2 -translate-y-1/2 bg-red-500" />
          <span className="absolute right-[-5px] top-1/2 h-px w-2 -translate-y-1/2 bg-red-500" />
        </motion.div>
      </motion.div>
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[100] size-1.5 bg-red-500 shadow-[0_0_10px_hsl(var(--primary))]"
        style={{ x: mx, y: my, translateX: '-50%', translateY: '-50%' }}
        aria-hidden="true"
      />
    </>
  );
}

/* ------------------------------------------------------------- alert flash */
export function AlertOverlay() {
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    let timer;
    const onAlert = (e) => {
      setAlert({ msg: e.detail?.msg || 'Intrusion simulation in progress', id: Date.now() });
      clearTimeout(timer);
      timer = setTimeout(() => setAlert(null), 3200);
    };
    window.addEventListener('aegis:alert', onAlert);
    return () => { window.removeEventListener('aegis:alert', onAlert); clearTimeout(timer); };
  }, []);

  return (
    <AnimatePresence>
      {alert && (
        <motion.div key={alert.id} className="pointer-events-none fixed inset-0 z-[95]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden="true">
          <motion.div
            className="absolute inset-0 bg-red-600/15"
            animate={{ opacity: [0.25, 0.85, 0.35, 0.7, 0.2] }}
            transition={{ duration: 1.1, times: [0, 0.25, 0.5, 0.75, 1] }}
          />
          <motion.div
            initial={{ y: -90 }} animate={{ y: 0 }} exit={{ y: -90 }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            className="absolute inset-x-0 top-20 flex justify-center"
          >
            <div className="flex items-center gap-3 border border-red-500 bg-black/85 px-5 py-3 font-mono text-xs font-extrabold uppercase tracking-[0.24em] text-red-300 shadow-[0_0_40px_-6px_hsl(var(--primary))]">
              <Siren className="size-4 animate-blink" /> {alert.msg}
              <Siren className="size-4 animate-blink" />
            </div>
          </motion.div>
          <div className="absolute inset-4 border border-red-500/50" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ dock */
const DOCK = [
  { icon: Command, label: 'Command palette (Ctrl+K)', action: () => aegisEvent('toggle-palette'), kbd: '⌘K' },
  { icon: TerminalSquare, label: 'Toggle floating terminal', action: () => aegisEvent('toggle-terminal') },
  { icon: Siren, label: 'Trigger simulation alert', action: () => aegisEvent('alert', { msg: 'Simulation alert — this is a drill' }) },
];

export function FloatingDock() {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 700);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-y-0 left-5 z-[60] hidden items-center xl:flex">
    <motion.div
      initial={{ opacity: 0, x: -18 }}
      animate={{ opacity: 1, x: 0, y: [0, -7, 0] }}
      transition={{
        opacity: { delay: 1.4, duration: 0.5 },
        x: { delay: 1.4, duration: 0.5 },
        y: { delay: 1.4, repeat: Infinity, duration: 4.5, ease: 'easeInOut' },
      }}
      className="pointer-events-auto"
    >
      <div className="hud-corner flex flex-col items-center gap-1.5 border border-zinc-700 bg-black/85 p-1.5 shadow-[0_18px_50px_-16px_rgba(225,6,0,0.55)] backdrop-blur-md">
        {DOCK.map((d) => (
          <button
            key={d.label}
            onClick={d.action}
            aria-label={d.label}
            title={d.label}
            className="clip-btn relative grid size-11 place-items-center text-zinc-300 transition-colors hover:bg-primary hover:text-white"
          >
            <d.icon className="size-5" strokeWidth={2} />
            {d.kbd && <span className="absolute -right-1 -top-1 border border-zinc-700 bg-zinc-900 px-1 font-mono text-[8px] font-bold text-red-400">{d.kbd}</span>}
          </button>
        ))}
        <AnimatePresence>
          {showTop && (
            <motion.button
              initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }}
              onClick={() => (window.location.pathname === '/' ? navigateTo('#top') : window.scrollTo({ top: 0, behavior: 'smooth' }))} aria-label="Back to top" title="Back to top"
              className="clip-btn grid size-11 place-items-center bg-primary text-white hover:bg-blood2"
            >
              <ArrowUp className="size-5" strokeWidth={2.4} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      <p className="mt-3 text-center font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-zinc-600 [writing-mode:vertical-rl]">
        Command deck
      </p>
    </motion.div>
    </div>
  );
}
