import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Crosshair, ServerCog } from 'lucide-react';
import { Badge } from './ui/badge.jsx';
import { Reveal, SectionTag } from './motion.jsx';

const SCRIPT = [
  { cmd: 'operator@aegis-range:~$ nmap -sV --top-ports 20 target.lab', out: ['22/tcp open ssh · 443/tcp open https · 8080/tcp open http-proxy', '[+] Fingerprinting complete — outdated OpenSSH 8.2 detected'] },
  { cmd: 'operator@aegis-range:~$ gobuster dir -u https://target.lab -w rockyou.txt', out: ['/admin [302] · /api/v1/users [401]', '[!] Unauthenticated API surface exposed'] },
  { cmd: 'operator@aegis-range:~$ aegis-exploit --idor /api/v1/users/1001 --prove-impact', out: ['[!] IDOR confirmed — full customer record returned', 'CVSS 8.2 · HIGH · Evidence bundle sealed'] },
  { cmd: 'operator@aegis-range:~$ aegis-report --generate --attck', out: ['[+] Report exported · Blue team notified · Debrief booked'] },
];

function Terminal() {
  const [lines, setLines] = useState([]);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLines([]);
    let t = 400;
    const timeouts = [];
    SCRIPT.forEach((entry) => {
      timeouts.push(setTimeout(() => !cancelled && setLines((l) => [...l, { type: 'cmd', text: entry.cmd, key: Math.random() }]), t));
      entry.out.forEach((o) => {
        t += 580;
        timeouts.push(setTimeout(() => !cancelled && setLines((l) => [...l, { type: 'out', text: o, key: Math.random() }]), t));
      });
      t += 1700;
    });
    timeouts.push(setTimeout(() => !cancelled && setRunId((v) => v + 1), t + 5200));
    return () => { cancelled = true; timeouts.forEach(clearTimeout); };
  }, [runId]);

  return (
    <div className="hud-corner overflow-hidden border border-zinc-800 bg-black shadow-[0_30px_70px_-30px_rgba(225,6,0,0.45)]">
      <div className="flex items-center gap-2 border-b border-zinc-800 bg-zinc-950 px-4 py-3">
        <span className="size-2.5 bg-red-500" aria-hidden="true" />
        <span className="size-2.5 bg-amber-400" aria-hidden="true" />
        <span className="size-2.5 bg-emerald-400" aria-hidden="true" />
        <span className="ml-3 flex-1 font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">aegis-range — live session 0421</span>
        <Badge variant="destructive" className="animate-pulse">● Rec</Badge>
      </div>
      <div className="scanlines min-h-[280px] p-5 font-mono text-[13px] leading-relaxed" aria-live="polite">
        {lines.map((l) => (
          <p key={l.key} className={l.type === 'cmd' ? 'mb-2 text-cyan-300' : 'mb-2 pl-4 text-emerald-300/90'}>{l.text}</p>
        ))}
        <span className="animate-blink text-primary" aria-hidden="true">▊</span>
      </div>
    </div>
  );
}

const FEED_POOL = [
  ['CRITICAL', 'Edge VPN zero-day under active exploitation — patch window: now', 'destructive'],
  ['HIGH', 'Ransomware affiliate pre-positioning in healthcare networks', 'amber'],
  ['INFO', 'AI-assisted phishing kits up 1,200% YoY — lure quality spiking', 'cyan'],
  ['HIGH', 'Public cloud buckets exposing customer data at scale', 'amber'],
  ['CRITICAL', 'Framework RCE chained with SSRF in the wild', 'destructive'],
  ['INFO', 'Passkeys cross 42% of enterprise authentication', 'cyan'],
];

function ThreatFeed() {
  const [items, setItems] = useState(() => FEED_POOL.slice(0, 4).map((f, i) => ({ level: f[0], text: f[1], variant: f[2], id: i, age: `${3 + i * 4}m ago` })));
  useEffect(() => {
    let n = 4;
    const id = setInterval(() => {
      setItems((prev) => {
        const f = FEED_POOL[n % FEED_POOL.length];
        n += 1;
        return [{ level: f[0], text: f[1], variant: f[2], id: Date.now(), age: 'just now' }, ...prev].slice(0, 4);
      });
    }, 4200);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col border border-zinc-800 bg-zinc-950/80 p-6">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.24em] text-white">
          <Activity className="size-4 text-primary" /> Threat intel — today
        </h3>
        <Badge variant="green">● Live</Badge>
      </div>
      <ul className="grid flex-1 gap-4">
        {items.map((it) => (
          <motion.li key={it.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }} className="flex items-start gap-3 border-b border-zinc-900 pb-4 last:border-none last:pb-0">
            <Badge variant={it.variant} className="mt-0.5 shrink-0">{it.level}</Badge>
            <span className="text-sm leading-snug text-zinc-200">{it.text}
              <small className="mt-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-600">{it.age} · Aegis Intel Desk</small>
            </span>
          </motion.li>
        ))}
      </ul>
      <p className="mt-5 font-mono text-[10px] leading-relaxed text-zinc-600">Illustrative feed for demonstration — retainer clients receive verified, actionable intel.</p>
    </div>
  );
}

const CARDS = [
  { icon: Crosshair, title: 'Red-cell range', text: 'Full adversary campaigns rehearsed against realistic estates — EDR, identity, cloud and people, all in play.' },
  { icon: ServerCog, title: 'Evolving VAPT playgrounds', text: 'Vulnerable apps rebuilt around fresh CVEs monthly, so your testing reflexes never go stale.' },
  { icon: Activity, title: 'SOC simulator', text: 'Real attack telemetry replayed under the clock. Triage, hunt, escalate — scored by operators.' },
];

export default function Labs() {
  return (
    <section id="labs" className="relative scroll-mt-28 border-t border-zinc-900 bg-[#050505] py-24 md:py-32">
      <div className="container">
        <Reveal>
          <SectionTag index="05">Inside the range</SectionTag>
          <h2 className="max-w-3xl font-display text-4xl font-bold uppercase leading-[1.02] tracking-tight text-white md:text-6xl">
            Where students become <span className="text-primary">operators.</span>
          </h2>
          <p className="mt-5 max-w-2xl text-zinc-400">No expired screenshots, no toy VMs. Every course runs in our isolated range — this is a working session, live:</p>
        </Reveal>

        <Reveal delay={0.08} className="mt-12 grid gap-5 lg:grid-cols-[1.55fr_1fr]">
          <Terminal />
          <ThreatFeed />
        </Reveal>

        <div className="mt-5 grid gap-px border border-zinc-800 bg-zinc-800 md:grid-cols-3">
          {CARDS.map((c, i) => (
            <Reveal key={c.title} delay={i * 0.08}>
              <div className="group h-full bg-zinc-950 p-7 transition-colors hover:bg-zinc-900/50">
                <c.icon className="size-7 text-primary" strokeWidth={1.7} />
                <h3 className="mt-4 font-display text-lg font-bold uppercase text-white">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-500">{c.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
