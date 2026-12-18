import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight, BookOpen, Command, Crosshair, Cpu, GraduationCap, HandCoins, LogIn, Radar,
  Siren, TerminalSquare, UserPlus, Wrench,
} from 'lucide-react';
import { aegisEvent } from '../lib/utils.js';

export default function CommandPalette() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const ACTIONS = [
    { icon: Crosshair, group: 'Operations', label: 'Book a VAPT assessment', hint: 'Scoping call', run: () => navigate('/#contact') },
    { icon: Radar, group: 'Operations', label: 'Open red-team kill chain', hint: 'Attack simulation', run: () => { navigate('/#killchain'); aegisEvent('alert', { msg: 'Kill-chain briefing loaded' }); } },
    { icon: Cpu, group: 'Operations', label: 'Run recon scan in terminal', hint: 'Demo sweep', run: () => aegisEvent('run-scan') },
    { icon: Siren, group: 'Operations', label: 'Trigger simulation alert', hint: 'Drill', run: () => aegisEvent('alert', { msg: 'Simulation alert — this is a drill' }) },
    { icon: GraduationCap, group: 'Academy', label: 'Browse courses & enrol', hint: '9 programmes', run: () => navigate('/#academy') },
    { icon: BookOpen, group: 'Research', label: 'Articles & research briefs', hint: 'Intel library', run: () => navigate('/research') },
    { icon: TerminalSquare, group: 'Range', label: 'Open the cyber range', hint: 'Live lab', run: () => { navigate('/#labs'); aegisEvent('toggle-terminal'); } },
    { icon: HandCoins, group: 'Company', label: 'Engagement pricing', hint: 'Fixed scope', run: () => navigate('/#pricing') },
    { icon: Wrench, group: 'Company', label: 'Methodology & process', hint: '5 phases', run: () => navigate('/#methodology') },
    { icon: ArrowUpRight, group: 'Company', label: 'All services grid', hint: '6 operations', run: () => navigate('/#services') },
    { icon: LogIn, group: 'Account', label: 'Operator login', hint: 'Dashboard', run: () => navigate('/login') },
    { icon: UserPlus, group: 'Account', label: 'Register as operator', hint: 'Free account', run: () => navigate('/register') },
  ];

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    const onToggle = () => setOpen((o) => !o);
    window.addEventListener('keydown', onKey);
    window.addEventListener('aegis:toggle-palette', onToggle);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('aegis:toggle-palette', onToggle); };
  }, []);

  useEffect(() => { if (open) { setQuery(''); setActive(0); setTimeout(() => inputRef.current?.focus(), 60); } }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ACTIONS;
    return ACTIONS.filter((a) => `${a.group} ${a.label} ${a.hint}`.toLowerCase().includes(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const runActive = (idx) => {
    const item = filtered[idx];
    if (!item) return;
    setOpen(false);
    setTimeout(() => item.run(), 60);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, filtered.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === 'Enter') { e.preventDefault(); runActive(active); }
  };

  let lastGroup = null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[85] grid items-start justify-center bg-black/80 p-4 pt-[12vh] backdrop-blur-sm"
          onClick={() => setOpen(false)} role="presentation"
        >
          <motion.div
            initial={{ opacity: 0, y: -18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            className="hud-corner w-full max-w-xl border border-zinc-700 bg-zinc-950 shadow-[0_40px_90px_-20px_rgba(225,6,0,0.55)]"
            role="dialog" aria-modal="true" aria-label="Command palette"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-zinc-800 px-4 py-3.5">
              <Command className="size-5 shrink-0 text-primary" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Type a command — vapt, redteam, academy, scan…"
                aria-label="Search commands"
                className="w-full bg-transparent font-mono text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                autoComplete="off" spellCheck="false"
              />
              <kbd className="shrink-0 border border-zinc-700 px-1.5 py-0.5 font-mono text-[9px] font-bold text-zinc-500">ESC</kbd>
            </div>
            <div ref={listRef} className="max-h-[46vh] overflow-y-auto p-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-zinc-700">
              {filtered.length === 0 && (
                <p className="px-4 py-8 text-center font-mono text-xs uppercase tracking-[0.2em] text-zinc-600">No matching command</p>
              )}
              {filtered.map((item, i) => {
                const groupHeader = item.group !== lastGroup ? item.group : null;
                lastGroup = item.group;
                return (
                  <div key={item.label}>
                    {groupHeader && (
                      <p className="px-3 pb-1.5 pt-3 font-mono text-[9px] font-extrabold uppercase tracking-[0.28em] text-red-500">{groupHeader}</p>
                    )}
                    <button
                      data-idx={i}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => runActive(i)}
                      className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${i === active ? 'bg-primary text-white' : 'text-zinc-300 hover:bg-zinc-900'}`}
                    >
                      <item.icon className={`size-4.5 shrink-0 ${i === active ? 'text-white' : 'text-red-400'}`} />
                      <span className="flex-1 text-sm font-medium">{item.label}</span>
                      <span className={`font-mono text-[10px] uppercase tracking-[0.14em] ${i === active ? 'text-white/80' : 'text-zinc-600'}`}>{item.hint}</span>
                      {i === active && <span className="font-mono text-xs" aria-hidden="true">↵</span>}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-5 border-t border-zinc-800 px-4 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-600">
              <span>↑↓ navigate</span><span>↵ execute</span><span>esc close</span>
              <span className="ml-auto text-red-500/80">Aegis OS</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
