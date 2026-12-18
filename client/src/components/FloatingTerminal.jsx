import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Minus, TerminalSquare, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { aegisEvent } from '../lib/utils.js';

const BOOT = [
  { type: 'sys', text: 'AEGIS Command Deck v3.1 — authorised operators only' },
  { type: 'sys', text: 'Type "help" for commands. Try: scan · vapt · redteam · attack' },
];
const HELP = [
  'help ............ show this list',
  'scan ............ run a recon sweep (demo)',
  'vapt / services . jump to operations',
  'redteam ......... open the kill chain',
  'academy ......... jump to courses',
  'labs ............ open the cyber range',
  'pricing ......... engagement pricing',
  'book / contact .. start a scoping call',
  'enroll .......... reserve a course seat',
  'attack .......... trigger simulation alert',
  'whoami .......... operator identity',
  'clear ........... wipe the terminal',
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default function FloatingTerminal() {
  const navigate = useNavigate();
  // Closed by default — opens only when the user clicks the pill, the dock, or runs a palette command.
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [lines, setLines] = useState(BOOT);
  const [history, setHistory] = useState([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const dragStart = useRef(null);
  const bodyRef = useRef(null);
  const inputRef = useRef(null);
  const seqRef = useRef(0);

  const print = useCallback((type, text) => {
    setLines((l) => [...l.slice(-60), { type, text, key: Math.random() }]);
  }, []);

  const runScan = useCallback(async () => {
    const seq = ++seqRef.current;
    const steps = [
      ['sys', '[*] Recon sweep initialised — target: aegis.lab'],
      ['out', '[+] 22/tcp ssh · 443/tcp https · 8080/tcp http-proxy'],
      ['out', '[+] DNS footprint: 14 hosts · 3 cloud ranges mapped'],
      ['warn', '[!] Exposed admin portal on :8080 — auth-bypass candidate'],
      ['out', '[+] Attack paths enumerated: 3 · fastest time-to-objective: 41 min'],
      ['ok', '[+] Sweep complete. Run "vapt" or "redteam" to act on this intel.'],
    ];
    for (const [type, text] of steps) {
      if (seqRef.current !== seq) return;
      await sleep(520);
      print(type, text);
    }
  }, [print]);

  const execute = useCallback(async (raw) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    print('cmd', `operator@aegis:~$ ${raw.trim()}`);
    setHistory((h) => [cmd, ...h].slice(0, 30));
    setHistIdx(-1);
    const go = (hash, note) => { navigate(`/${hash}`); if (note) print('ok', note); };
    switch (cmd) {
      case 'help': HELP.forEach((h) => print('out', h)); break;
      case 'scan': runScan(); break;
      case 'vapt': case 'services': go('#services', '[+] Operations grid locked. Scroll to scope a VAPT.'); break;
      case 'redteam': case 'killchain': go('#killchain', '[+] Kill chain briefing loaded.'); aegisEvent('alert', { msg: 'Red team simulation armed' }); break;
      case 'academy': case 'courses': go('#academy', '[+] Academy catalogue loaded — pick a track.'); break;
      case 'enroll': go('#academy', '[+] Choose a course card → Enrol to reserve a seat.'); break;
      case 'labs': case 'range': case 'terminal': go('#labs', '[+] Cyber range online.'); break;
      case 'research': case 'articles': case 'article': navigate('/research'); print('ok', '[+] Research library opened.'); break;
      case 'login': case 'signin': navigate('/login'); print('ok', '[+] Secure sign-in — operator auth required.'); break;
      case 'register': case 'signup': navigate('/register'); print('ok', '[+] Operator registration form loaded.'); break;
      case 'dashboard': navigate('/dashboard'); break;
      case 'pricing': case 'price': go('#pricing', '[+] Engagement pricing grid loaded.'); break;
      case 'book': case 'contact': case 'hire': go('#contact', '[+] Secure channel open — transmit your request.'); break;
      case 'attack': case 'alert':
        aegisEvent('alert', { msg: 'Intrusion simulation — this is a drill' });
        print('warn', '[!] Simulation alert broadcast to HQ. Detection timer started.');
        break;
      case 'whoami': print('out', 'operator_7f3a — clearance: RED · role: offensive lead · coffee: critical'); break;
      case 'clear': setLines([]); break;
      case 'exit': case 'close': setOpen(false); break;
      case 'date': print('out', new Date().toString()); break;
      default: print('err', `command not found: ${cmd} — type "help"`); break;
    }
  }, [print, runScan, navigate]);

  // Open/close from the dock & palette; external "run scan" requests.
  useEffect(() => {
    const toggle = () => { setOpen((o) => !o); setTimeout(() => inputRef.current?.focus(), 120); };
    const scan = () => { setOpen(true); runScan(); };
    window.addEventListener('aegis:toggle-terminal', toggle);
    window.addEventListener('aegis:run-scan', scan);
    return () => { window.removeEventListener('aegis:toggle-terminal', toggle); window.removeEventListener('aegis:run-scan', scan); };
  }, [runScan]);

  useEffect(() => { if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight; }, [lines, open]);

  const onSubmit = (e) => { e.preventDefault(); execute(input); setInput(''); };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowUp' && history.length) { e.preventDefault(); const idx = Math.min(histIdx + 1, history.length - 1); setHistIdx(idx); setInput(history[idx]); }
    if (e.key === 'ArrowDown' && history.length) { e.preventDefault(); const idx = histIdx - 1; setHistIdx(idx); setInput(idx < 0 ? '' : history[idx]); }
  };

  const startDrag = (e) => {
    if (e.target.closest('button')) return;
    dragStart.current = { px: e.clientX, py: e.clientY, ox: drag.x, oy: drag.y };
    const move = (ev) => {
      if (!dragStart.current) return;
      setDrag({
        x: dragStart.current.ox + (ev.clientX - dragStart.current.px),
        y: dragStart.current.oy + (ev.clientY - dragStart.current.py),
      });
    };
    const up = () => { dragStart.current = null; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const tone = {
    sys: 'text-zinc-500', cmd: 'text-cyan-300', out: 'text-zinc-300',
    ok: 'text-emerald-300', warn: 'text-amber-300', err: 'text-red-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: [0, -7, 0] }}
      transition={{ opacity: { delay: 1.1, duration: 0.5 }, y: { delay: 1.1, repeat: Infinity, duration: 5, ease: 'easeInOut' } }}
      className="fixed bottom-4 right-4 z-[70] sm:bottom-6 sm:right-6"
    >
      <div style={{ transform: `translate(${drag.x}px, ${drag.y}px)` }} className="w-[min(370px,calc(100vw-2rem))]">
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.div
              key="term"
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              className="hud-corner overflow-hidden border border-zinc-700 bg-[#060606] shadow-[0_28px_70px_-18px_rgba(225,6,0,0.6)]"
            >
              <div onPointerDown={startDrag} className="flex cursor-grab touch-none items-center gap-2 border-b border-zinc-800 bg-zinc-950 px-4 py-3 active:cursor-grabbing" role="presentation" aria-label="Drag terminal">
                <span className="size-2.5 bg-red-500" aria-hidden="true" />
                <span className="size-2.5 bg-amber-400" aria-hidden="true" />
                <span className="size-2.5 bg-emerald-400" aria-hidden="true" />
                <span className="ml-2 flex-1 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-400">Aegis command deck</span>
                <button onClick={() => setOpen(false)} aria-label="Minimise terminal" className="grid size-7 place-items-center text-zinc-400 transition-colors hover:bg-primary hover:text-white"><Minus className="size-4" /></button>
                <button onClick={() => setOpen(false)} aria-label="Close terminal" className="grid size-7 place-items-center text-zinc-400 transition-colors hover:bg-primary hover:text-white"><X className="size-4" /></button>
              </div>

              <div ref={bodyRef} className="scanlines h-[240px] overflow-y-auto scroll-smooth p-4 font-mono text-[12px] leading-relaxed [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-zinc-700">
                {lines.map((l, i) => <p key={l.key ?? `boot-${i}`} className={`mb-1.5 whitespace-pre-wrap ${tone[l.type] || tone.out}`}>{l.text}</p>)}
              </div>

              <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-zinc-800 bg-zinc-950 px-4 py-3">
                <span className="font-mono text-[12px] font-bold text-red-500" aria-hidden="true">❯</span>
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder='type "help" — try scan, vapt, attack'
                  aria-label="Terminal command input"
                  className="w-full bg-transparent font-mono text-[12px] text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                  autoComplete="off" spellCheck="false"
                />
                <span className="animate-blink font-mono text-red-500" aria-hidden="true">▊</span>
              </form>
            </motion.div>
          ) : (
            <motion.button
              key="pill"
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
              onClick={() => { setOpen(true); setTimeout(() => inputRef.current?.focus(), 150); }}
              className="clip-btn group flex items-center gap-3 border border-red-500/60 bg-black/90 px-5 py-3.5 font-mono text-[11px] font-extrabold uppercase tracking-[0.22em] text-white shadow-[0_18px_50px_-14px_hsl(var(--primary))] backdrop-blur-md transition-colors hover:bg-primary"
              aria-label="Open floating command terminal"
            >
              <TerminalSquare className="size-5 animate-pulse text-red-400 group-hover:text-white" />
              Command deck
              <span className="border border-zinc-700 px-1.5 py-0.5 text-[9px] text-zinc-400 group-hover:border-white/50 group-hover:text-white">⌘K</span>
              <ChevronDown className="size-4 rotate-180" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
