import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Crosshair, FastForward, Lock } from 'lucide-react';

/**
 * Professional offensive-operations boot sequence.
 * A streamed terminal session against a simulated lab target:
 * recon → exploitation → privilege escalation → purple-team debrief.
 * Deliberately restrained: mono type, muted zinc palette, single red accent.
 */

const DURATION = 3800;

const EVENTS = [
  { at: 2, kind: 'sys', text: '[SYS] Secure channel established · TLS 1.3 · session 0x7F3A-91C4' },
  { at: 9, kind: 'cmd', text: 'whoami' },
  { at: 13, kind: 'out', text: 'aegis-operator — authorised red-team · rules of engagement signed' },
  { at: 19, kind: 'cmd', text: 'nmap -sV -sC --top-ports 20 target.aegis.lab' },
  { at: 27, kind: 'out', text: '22/tcp   open  ssh         OpenSSH_9.3p1' },
  { at: 31, kind: 'out', text: '443/tcp  open  https       nginx 1.24 (HTTP/2)' },
  { at: 35, kind: 'out', text: '8080/tcp open  http-proxy  Apache Tomcat 10.1.8', tone: 'warn' },
  { at: 41, kind: 'sys', text: '[RECON] 3 services fingerprinted · attack surface mapped' },
  { at: 44, kind: 'out', text: '[*] TLS handshake complete · certificate CN=target.aegis.lab' },
  { at: 47, kind: 'cmd', text: 'searchsploit "tomcat 10.1" — candidate review' },
  { at: 50, kind: 'out', text: 'EDB-51342 · AJP file disclosure (lab build)' },
  { at: 54, kind: 'out', text: '[*] Target version 10.1.8 confirmed in range — module applicable' },
  { at: 59, kind: 'cmd', text: 'aegis-framework -m exploit/http tomcat_ajp_lfi -o session' },
  { at: 63, kind: 'out', text: '[*] Loading module · checks passed · payload staged (lab only)' },
  { at: 67, kind: 'out', text: '[*] Crafted AJP packet delivered to target.aegis.lab:8080' },
  { at: 72, kind: 'out', text: '[+] Session 1 opened · uid=www-data(33) gid=33(wheel)' },
  { at: 75, kind: 'out', text: '[*] Session migrated to meterpreter-compatible channel' },
  { at: 78, kind: 'cmd', text: 'sudo -l — enumerate local privileges' },
  { at: 81, kind: 'out', text: '[*] Sudoers: www-data may run /opt/lab/backup.sh as root' },
  { at: 84, kind: 'out', text: '(root) NOPASSWD: /opt/lab/backup.sh — privesc path validated' },
  { at: 87, kind: 'sys', text: '[SYS] Evidence captured · command log hashed (sha256)' },
  { at: 90, kind: 'sys', text: '[MITRE ATT&CK] T1190 · T1068 · T1003 — technique coverage mapped' },
  { at: 95, kind: 'sys', text: '[PURPLE] Evidence bundle sealed · blue team debrief queued' },
  { at: 99, kind: 'ok', text: '[OK] Objective reached in simulated environment — access granted' },
];

const toneClass = {
  sys: 'text-zinc-500',
  cmd: 'text-zinc-100',
  out: 'text-zinc-400',
  ok: 'text-zinc-100',
};

function phaseFor(pct) {
  if (pct < 12) return 'Establishing secure channel';
  if (pct < 41) return 'Reconnaissance';
  if (pct < 59) return 'Vulnerability review';
  if (pct < 78) return 'Exploitation — simulated target';
  if (pct < 90) return 'Privilege escalation';
  if (pct < 99) return 'Purple-team debrief';
  return 'Access granted';
}

const barWidth = (pct, from, to) =>
  `${Math.min(100, Math.max(0, ((pct - from) / (to - from)) * 100))}%`;

function CoverageRow({ label, code, width, active }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
        <span className={active ? 'text-zinc-200' : 'text-zinc-500'}>{label}</span>
        <span className="text-zinc-600">{code}</span>
      </div>
      <div className="h-1 w-full bg-zinc-800">
        <div
          className="h-full bg-red-600 transition-[width] duration-200 ease-linear"
          style={{ width }}
        />
      </div>
    </div>
  );
}

export default function BootLoader({ onComplete }) {
  const [pct, setPct] = useState(0);
  const doneRef = useRef(false);
  const logRef = useRef(null);
  const reduced = useRef(
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const duration = reduced.current ? 1100 : DURATION;
    const start = performance.now();
    let raf = 0;
    let last = -1;
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onComplete?.();
    };
    const tick = (now) => {
      const p = Math.min(100, Math.floor(((now - start) / duration) * 100));
      if (p !== last) { last = p; setPct(p); }
      if (p < 100) raf = requestAnimationFrame(tick);
      else setTimeout(finish, 380);
    };
    raf = requestAnimationFrame(tick);
    const failsafe = setTimeout(finish, duration + 2500);
    return () => { cancelAnimationFrame(raf); clearTimeout(failsafe); };
  }, [onComplete]);

  const visible = EVENTS.filter((e) => pct >= e.at);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [visible.length]);

  const phase = phaseFor(pct);

  return (
    <motion.div
      className="fixed inset-0 z-[200] flex flex-col bg-[#070708] text-zinc-300"
      exit={{ y: '-100%' }}
      transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }}
      role="status"
      aria-label={`Loading Aegis — ${phase} — ${pct}%`}
    >
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_40%,black,transparent)]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(720px_380px_at_18%_0%,rgba(225,6,0,0.07),transparent_60%)]" aria-hidden="true" />

      {/* console title bar */}
      <header className="relative flex items-center gap-3 border-b border-zinc-800 bg-black/70 px-5 py-3.5 md:px-8">
        <span className="clip-btn grid size-8 place-items-center bg-primary text-white">
          <Crosshair className="size-4" strokeWidth={2.4} />
        </span>
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.26em] text-zinc-200">
          Aegis <span className="text-zinc-600">/</span> Offensive Operations Console
        </span>
        <span className="ml-auto hidden items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500 sm:flex">
          <Lock className="size-3.5 text-red-500" /> Encrypted session · 0x7F3A-91C4
        </span>
        <button
          onClick={() => onComplete?.()}
          className="ml-2 flex items-center gap-1.5 border border-zinc-700 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 transition-colors hover:border-red-500 hover:text-white"
        >
          Skip <FastForward className="size-3.5" />
        </button>
      </header>

      <div className="relative grid flex-1 gap-5 overflow-hidden p-5 md:grid-cols-[1.7fr_1fr] md:p-8">
        {/* terminal log */}
        <section className="flex min-h-0 flex-col border border-zinc-800 bg-black/80" aria-label="Boot log">
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-500">
            <span>operator@aegis — red-team session</span>
            <span className="flex items-center gap-2">
              <span className="size-1.5 animate-pulse bg-emerald-400" aria-hidden="true" /> Live
            </span>
          </div>
          <div ref={logRef} className="min-h-0 flex-1 space-y-1.5 overflow-y-auto scroll-smooth p-4 font-mono text-[12px] leading-relaxed md:text-[13px]">
            {visible.map((e, i) => (
              <motion.p
                key={i}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className={e.tone === 'warn' ? 'text-amber-300' : toneClass[e.kind]}
              >
                {e.kind === 'cmd' && <span className="mr-2 font-bold text-red-500">$</span>}
                {e.text}
              </motion.p>
            ))}
            <span className="inline-block animate-blink text-red-500" aria-hidden="true">▊</span>
          </div>
        </section>

        {/* right rail: target + ATT&CK coverage + radar */}
        <aside className="hidden min-h-0 flex-col gap-5 md:flex" aria-label="Operation status">
          <div className="border border-zinc-800 bg-black/80 p-5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-zinc-500">Target — simulated lab</p>
            <p className="mt-2 font-mono text-sm font-bold text-zinc-100">target.aegis.lab</p>
            <dl className="mt-4 space-y-2.5 font-mono text-[11px]">
              {[
                ['Status', pct < 59 ? 'Recon' : pct < 78 ? 'Session open' : pct < 90 ? 'Escalating' : 'Objective reached'],
                ['Stage', phase],
                ['Elapsed', `${(pct / 100 * (DURATION / 1000)).toFixed(1)}s`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between border-b border-zinc-900 pb-2">
                  <dt className="uppercase tracking-[0.18em] text-zinc-600">{k}</dt>
                  <dd className={k === 'Status' && pct >= 90 ? 'font-bold text-red-400' : 'text-zinc-300'}>{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="border border-zinc-800 bg-black/80 p-5">
            <p className="mb-4 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-zinc-500">MITRE ATT&amp;CK® coverage</p>
            <div className="space-y-4">
              <CoverageRow label="Reconnaissance" code="TA0043" width={barWidth(pct, 6, 41)} active={pct >= 41} />
              <CoverageRow label="Initial access" code="TA0001" width={barWidth(pct, 41, 72)} active={pct >= 72} />
              <CoverageRow label="Privilege escalation" code="TA0004" width={barWidth(pct, 72, 90)} active={pct >= 90} />
              <CoverageRow label="Purple-team debrief" code="REPORT" width={barWidth(pct, 90, 100)} active={pct >= 100} />
            </div>
          </div>

          <div className="border border-zinc-800 bg-black/80 p-5 font-mono text-[11px]">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.26em] text-zinc-500">Session telemetry</p>
            {[
              ['Channel', 'wss · encrypted'],
              ['Hops', 'lab-range / isolated'],
              ['Detection', 'blue-team notified at debrief'],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between border-b border-zinc-900 py-2 last:border-none">
                <span className="uppercase tracking-[0.18em] text-zinc-600">{k}</span>
                <span className="text-zinc-300">{v}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* footer progress */}
      <footer className="relative border-t border-zinc-800 bg-black/70 px-5 py-4 md:px-8" aria-hidden="true">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-zinc-400">
            <span className="mr-3 inline-block size-1.5 animate-pulse bg-red-500 align-middle" />
            {phase}
          </p>
          <p className="font-mono text-sm font-bold tabular-nums text-zinc-200">{pct}%</p>
        </div>
        <div className="mt-3 h-[3px] w-full bg-zinc-800">
          <div className="h-full bg-red-600 shadow-[0_0_12px_rgba(225,6,0,0.7)] transition-[width] duration-150 ease-linear" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2.5 font-mono text-[9px] uppercase tracking-[0.22em] text-zinc-600">
          Simulated lab target — no external systems are contacted · Authorised engagements only
        </p>
      </footer>
    </motion.div>
  );
}
