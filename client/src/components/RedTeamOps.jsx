import { lazy, Suspense, useRef } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Crown, EyeOff, KeyRound, Radar, Route, Siren } from 'lucide-react';
import { Reveal, SectionTag } from './motion.jsx';
import { Badge } from './ui/badge.jsx';
import { Button } from './ui/button.jsx';
import SceneFallback from './SceneFallback.jsx';

const Scene3D = lazy(() => import('./Scene3D.jsx'));

const PHASES = [
  { icon: Radar, title: 'Recon', code: 'TA0043', text: 'OSINT, DNS, cloud footprint, leaked credentials. We build the target map attackers actually use.' },
  { icon: KeyRound, title: 'Initial access', code: 'TA0001', text: 'Phishing, exposed services, valid accounts — the quiet way in, not the noisy way.' },
  { icon: EyeOff, title: 'Evasion', code: 'TA0005', text: 'EDR bypass, living-off-the-land, staged payloads. If your tools blink, we get bolder.' },
  { icon: Route, title: 'Lateral movement', code: 'TA0008', text: 'Privilege escalation and pivot paths until the domain, cloud or data plane gives way.' },
  { icon: Crown, title: 'Objective', code: 'TA0010', text: 'Exfiltration rehearsal, fraud-path proof, or domain dominance — measured against your crown jewels.' },
  { icon: Siren, title: 'Purple debrief', code: 'DEBRIEF', text: 'We replay every move with your SOC, tune detections together, and you re-test until we fail.' },
];

export default function RedTeamOps() {
  const lineRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: lineRef, offset: ['start 75%', 'end 45%'] });
  const scaleX = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });

  return (
    <section id="killchain" className="relative scroll-mt-28 overflow-hidden border-y border-zinc-900 bg-[#070202] py-24 md:py-32">
      <div className="scanlines pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
      <div className="container relative">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_420px]">
          <div>
            <Reveal>
              <SectionTag index="02">Operation protocol</SectionTag>
              <h2 className="font-display text-4xl font-bold uppercase leading-[1.02] tracking-tight text-white md:text-6xl">
                The kill chain,<br /><span className="text-outline-red">run against you.</span>
              </h2>
              <p className="mt-5 max-w-xl text-zinc-400">
                A red-team engagement isn&apos;t a scan. It&apos;s a covert campaign with a rules-of-engagement
                contract, a safety officer, and one objective: reach what matters — before a real actor does.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Badge variant="destructive">No-notice option</Badge>
                <Badge variant="outline">ATT&amp;CK® mapped</Badge>
                <Badge variant="cyan">Blue team scored</Badge>
              </div>
            </Reveal>

            <div ref={lineRef} className="relative mt-12">
              <div className="absolute left-[19px] top-2 h-[calc(100%-16px)] w-px bg-zinc-800 md:left-2 md:top-[19px] md:h-px md:w-[calc(100%-16px)]" aria-hidden="true" />
              <motion.div
                className="absolute left-[19px] top-2 h-[calc(100%-16px)] w-px origin-top bg-primary shadow-[0_0_12px_hsl(var(--primary))] md:left-2 md:top-[19px] md:h-px md:w-[calc(100%-16px)] md:origin-left"
                style={{ scaleX, scaleY: scrollYProgress }} aria-hidden="true"
              />
              <ol className="grid gap-8 md:grid-cols-3 md:gap-5 xl:grid-cols-6">
                {PHASES.map((p, i) => (
                  <motion.li
                    key={p.title}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.55, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                    className="group relative flex gap-4 md:block"
                  >
                    <span className="clip-btn relative z-10 grid size-10 shrink-0 place-items-center border border-zinc-700 bg-black text-red-400 transition-all duration-300 group-hover:border-primary group-hover:bg-primary group-hover:text-white md:mb-4">
                      <p.icon className="size-5" strokeWidth={1.9} />
                    </span>
                    <div>
                      <p className="font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-zinc-600">Phase 0{i + 1} · {p.code}</p>
                      <h3 className="mt-1 font-display text-base font-bold uppercase text-white">{p.title}</h3>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-500">{p.text}</p>
                    </div>
                  </motion.li>
                ))}
              </ol>
            </div>

            <Reveal delay={0.15} className="mt-12 flex flex-wrap gap-4">
              <Button asChild size="lg"><a href="#contact">Commission a red team</a></Button>
              <Button asChild variant="outline" size="lg"><a href="#labs">Watch the range</a></Button>
            </Reveal>
          </div>

          <Reveal delay={0.1} y={16} className="relative h-[340px] lg:h-[520px]">
            <div className="hud-corner relative h-full border border-zinc-800 bg-black/60">
              <Suspense fallback={<SceneFallback className="h-full w-full" />}>
                <Scene3D variant="core" className="h-full w-full" />
              </Suspense>
              <span className="absolute left-3 top-3 font-mono text-[9px] font-bold uppercase tracking-[0.26em] text-red-400">● Adv. simulation core</span>
              <span className="absolute bottom-3 right-3 font-mono text-[9px] uppercase tracking-[0.22em] text-zinc-600">Render: live · Pauses off-screen</span>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
