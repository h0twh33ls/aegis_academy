import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Award, CalendarDays, Check, CreditCard, Gamepad2, Layers, PlaySquare, Search, Star, Users, X,
} from 'lucide-react';
import { fetchCourses, submitEnrollment, inr } from '../lib/api.js';
import { levels } from '../data/catalog.js';
import { Badge } from './ui/badge.jsx';
import { Button } from './ui/button.jsx';
import { FieldError, Input, Label, NativeSelect } from './ui/form-controls.jsx';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs.jsx';
import { Reveal, SectionTag, Stagger, StaggerItem } from './motion.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const COHORTS = ['Next cohort — seats open', 'Weekend cohort', 'Weekday evening cohort', 'Corporate / team cohort'];
const LEVEL_BARS = { Beginner: 1, Intermediate: 2, Advanced: 3 };
const LEVEL_VARIANT = { Beginner: 'green', Intermediate: 'amber', Advanced: 'destructive' };

function DangerMeter({ level }) {
  const filled = LEVEL_BARS[level] || 1;
  return (
    <span className="flex items-center gap-2" title={`${level} difficulty`}>
      <span className="flex gap-1" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <span key={i} className={`h-3.5 w-1.5 -skew-x-12 ${i <= filled ? 'bg-primary shadow-[0_0_8px_hsl(var(--primary))]' : 'bg-zinc-800'}`} />
        ))}
      </span>
      <span className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-500">{level}</span>
    </span>
  );
}

function CourseModal({ course, onClose }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '', email: user?.email || '', phone: '', cohort: COHORTS[0],
  });
  const [state, setState] = useState({ status: 'idle', error: '', ref: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);

  async function handleSubmit(e) {
    e.preventDefault();
    setState({ status: 'busy', error: '', ref: '' });
    try {
      const { ref } = await submitEnrollment({ courseSlug: course.slug, ...form });
      setState({ status: 'done', error: '', fields: {}, ref });
    } catch (err) {
      setState({ status: 'error', error: err.message || 'Could not submit. Please try again.', fields: err.fields || {}, ref: '' });
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-black/85 p-4 backdrop-blur-sm"
      onClick={onClose} role="presentation"
    >
      <motion.div
        initial={{ opacity: 0, y: 36, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="hud-corner relative my-8 w-full max-w-4xl border border-zinc-700 bg-zinc-950 p-6 md:p-9"
        role="dialog" aria-modal="true" aria-label={course.title}
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} aria-label="Close dialog" className="clip-btn absolute right-4 top-4 z-10 grid size-10 place-items-center bg-zinc-900 text-zinc-300 transition-colors hover:bg-primary hover:text-white">
          <X className="size-5" />
        </button>
        <div className="relative -mx-6 -mt-6 mb-6 h-44 overflow-hidden border-b border-zinc-800 md:-mx-9 md:-mt-9">
          <img src={course.image || `/images/courses/${course.slug}.jpg`} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/25 to-transparent" aria-hidden="true" />
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          <Badge>{course.track}</Badge>
          <Badge variant={LEVEL_VARIANT[course.level] || 'secondary'}>{course.level}</Badge>
        </div>
        <h3 className="pr-12 font-display text-3xl font-bold uppercase tracking-tight text-white">{course.title}</h3>
        <p className="mt-3 max-w-2xl text-zinc-400">{course.description}</p>

        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-y border-zinc-900 py-4 font-mono text-xs text-zinc-400">
          <span className="flex items-center gap-2"><CalendarDays className="size-4 text-primary" /> {course.durationWeeks} weeks</span>
          <span className="flex items-center gap-2"><PlaySquare className="size-4 text-primary" /> {course.lessons} lessons</span>
          <span>{course.format}</span>
          <span className="flex items-center gap-2"><Star className="size-4 text-amber-400" fill="currentColor" /> {Number(course.rating).toFixed(1)} · {Number(course.students).toLocaleString('en-IN')} students</span>
        </div>

        <div className="mt-7 grid gap-9 md:grid-cols-[1.1fr_1fr]">
          <div>
            <h4 className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-red-400">Exit capability</h4>
            <ul className="mt-3 grid gap-2.5">
              {(course.outcomes || []).map((o) => (
                <li key={o} className="flex gap-2.5 text-sm text-zinc-300"><Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={3} />{o}</li>
              ))}
            </ul>
            <h4 className="mt-7 font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-red-400">Syllabus</h4>
            <ol className="mt-3 grid gap-2.5">
              {(course.syllabus || []).map((s, i) => (
                <li key={s} className="flex gap-3 text-sm text-zinc-400">
                  <span className="font-mono font-bold text-zinc-600">0{i + 1}</span> {s}
                </li>
              ))}
            </ol>
            {(course.modules || []).length > 0 && (
              <>
                <h4 className="mt-7 font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-red-400">Detailed curriculum</h4>
                <ol className="mt-3 grid gap-3">
                  {course.modules.map((mod, i) => (
                    <li key={mod.title} className="flex gap-3 border border-zinc-900 bg-zinc-900/30 px-3.5 py-3">
                      <span className="font-mono text-sm font-bold text-red-500">0{i + 1}</span>
                      <span>
                        <span className="block text-sm font-semibold text-zinc-100">{mod.title} <span className="ml-1 font-mono text-[9px] font-normal uppercase tracking-[0.14em] text-zinc-500">{mod.duration} · {(mod.topics || []).length} lessons</span></span>
                        <span className="mt-1 block text-xs leading-relaxed text-zinc-500">{(mod.topics || []).join(' · ')}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            )}
            {(course.tools || []).length > 0 && (
              <>
                <h4 className="mt-7 font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-red-400">Tools covered</h4>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {course.tools.map((tool) => (
                    <span key={tool} className="border border-zinc-800 bg-zinc-900/60 px-2.5 py-1 font-mono text-[10px] font-bold text-zinc-300">{tool}</span>
                  ))}
                </div>
              </>
            )}
            <Button asChild variant="outline" className="mt-7 w-full">
              <Link to={`/courses/${course.slug}`} onClick={onClose}>Open full course outline →</Link>
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="h-fit border border-zinc-800 bg-zinc-900/40 p-6">
            <p className="font-display text-lg font-bold uppercase text-white">Reserve seat · <span className="text-primary">{inr(course.priceInr)}</span></p>
            {user && <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-400">Enrolling as {user.email} — details pre-filled</p>}
            {state.status === 'done' ? (
              <div className="mt-5 border border-emerald-500/40 bg-emerald-500/10 p-4" role="status">
                <p className="font-display font-bold uppercase text-emerald-300">Seat reserved</p>
                <p className="mt-2 text-sm text-zinc-300">Reference <code className="font-mono text-emerald-300">{state.ref}</code>. Admissions emails your onboarding pack within one business day.</p>
              </div>
            ) : (
              <div className="mt-5 grid gap-4">
                <div className="grid gap-2"><Label htmlFor="en-name">Full name</Label><Input id="en-name" required value={form.name} onChange={set('name')} placeholder="Ada Lovelace" autoComplete="name" aria-invalid={Boolean(state.fields?.name)} aria-describedby="en-name-error" /><FieldError id="en-name-error">{state.fields?.name}</FieldError></div>
                <div className="grid gap-2"><Label htmlFor="en-email">Email</Label><Input id="en-email" required type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" aria-invalid={Boolean(state.fields?.email)} aria-describedby="en-email-error" /><FieldError id="en-email-error">{state.fields?.email}</FieldError></div>
                <div className="grid gap-2"><Label htmlFor="en-phone">Phone <span className="normal-case text-zinc-600">(optional)</span></Label><Input id="en-phone" value={form.phone} onChange={set('phone')} placeholder="+91 …" autoComplete="tel" aria-invalid={Boolean(state.fields?.phone)} aria-describedby="en-phone-error" /><FieldError id="en-phone-error">{state.fields?.phone}</FieldError></div>
                <div className="grid gap-2"><Label htmlFor="en-cohort">Cohort</Label>
                  <NativeSelect id="en-cohort" value={form.cohort} onChange={set('cohort')} aria-invalid={Boolean(state.fields?.cohort)} aria-describedby="en-cohort-error">
                    {COHORTS.map((c) => <option key={c}>{c}</option>)}
                  </NativeSelect>
                  <FieldError id="en-cohort-error">{state.fields?.cohort}</FieldError>
                </div>
                {state.status === 'error' && <p className="border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-sm text-red-200" role="alert">{state.error}</p>}
                <Button type="submit" className="w-full" disabled={state.status === 'busy'}>
                  {state.status === 'busy' ? 'Reserving…' : 'Reserve my seat'}
                </Button>
                <p className="text-center font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-600">No payment now · EMI available</p>
              </div>
            )}
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
}

const PERKS = [
  { icon: Gamepad2, title: 'Live cyber ranges', text: 'Attack and defend in isolated ranges built from real production failures — scored, not toy VMs.' },
  { icon: Users, title: 'Operator-mentors', text: 'Learn from consultants who run VAPT and red-team ops for banks, SaaS and hospitals right now.' },
  { icon: Award, title: 'Career launchpad', text: 'Certification prep, portfolio reviews and warm introductions to hiring partners.' },
  { icon: CreditCard, title: 'Employer-ready', text: 'GST invoices, team cohorts and no-cost EMI — upskilling your finance team will approve.' },
];

export default function Academy() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(true);
  const [track, setTrack] = useState('All');
  const [level, setLevel] = useState('All');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [trackOptions, setTrackOptions] = useState(['All']);

  // Track filters are derived from the live catalogue so admin-created
  // tracks always appear without code changes.
  useEffect(() => {
    let alive = true;
    fetchCourses({}).then(({ courses: all }) => {
      if (!alive) return;
      const unique = [...new Set(all.map((c) => c.track).filter(Boolean))].sort();
      setTrackOptions(['All', ...unique]);
    });
    return () => { alive = false; };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const { courses: c, live: isLive } = await fetchCourses({ track, level, search });
    setCourses(c);
    setLive(isLive);
    setLoading(false);
  }, [track, level, search]);

  useEffect(() => { load(); }, [load]);

  return (
    <section id="academy" className="relative scroll-mt-28 py-24 md:py-32">
      <div className="container">
        <Reveal>
          <SectionTag index="03">The Academy</SectionTag>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="max-w-2xl font-display text-4xl font-bold uppercase leading-[1.02] tracking-tight text-white md:text-6xl">
              Train like an attacker.<br /><span className="text-primary">Graduate dangerous.</span>
            </h2>
            <p className="max-w-md text-zinc-400">
              Live cohorts, brutal-but-safe ranges and operator mentorship. Project-based: you graduate
              with a portfolio, not just a certificate.
              {!live && <span className="text-zinc-600"> (Catalogue preview — start the API for live data.)</span>}
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="mt-12">
          <div className="flex flex-col gap-4 border border-zinc-800 bg-zinc-950/70 p-4 md:flex-row md:items-center md:justify-between">
            <Tabs value={track} onValueChange={setTrack}>
              <TabsList aria-label="Filter by track">
                {trackOptions.map((t) => <TabsTrigger key={t} value={t}>{t}</TabsTrigger>)}
              </TabsList>
            </Tabs>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="grid gap-1.5">
                <Label htmlFor="level-filter">Level</Label>
                <NativeSelect id="level-filter" className="h-10 w-44" value={level} onChange={(e) => setLevel(e.target.value)}>
                  {levels.map((l) => <option key={l}>{l}</option>)}
                </NativeSelect>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="course-search">Search</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-600" />
                  <Input id="course-search" className="h-10 w-64 pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="red team, API, cloud…" />
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {loading ? (
          <p className="py-16 text-center font-mono text-xs uppercase tracking-[0.24em] text-zinc-500">Loading catalogue<span className="ml-1 inline-block animate-blink">▊</span></p>
        ) : courses.length === 0 ? (
          <p className="border border-dashed border-zinc-800 py-16 text-center font-mono text-xs uppercase tracking-[0.22em] text-zinc-500">No courses match. Clear the filters.</p>
        ) : (
          <Stagger className="mt-8 grid gap-px border border-zinc-800 bg-zinc-800 md:grid-cols-2 xl:grid-cols-3" key={`${track}-${level}`}>
            {courses.map((c, i) => (
              <StaggerItem key={c.slug}>
                <motion.article whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className="group flex h-full flex-col overflow-hidden bg-zinc-950">
                  <div className="relative h-44 shrink-0 overflow-hidden border-b border-zinc-800">
                    <img src={c.image || `/images/courses/${c.slug}.jpg`} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-transparent to-zinc-950/20" aria-hidden="true" />
                    <div className="absolute left-4 top-4 flex gap-2">
                      <Badge>{c.track}</Badge>
                      <Badge variant={LEVEL_VARIANT[c.level] || 'secondary'}>{c.level}</Badge>
                    </div>
                    <span className="font-impact absolute bottom-2.5 right-4 text-3xl tracking-wider text-white/30 transition-colors group-hover:text-primary/70">{String(i + 1).padStart(2, '0')}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="font-display text-[22px] font-bold uppercase leading-tight tracking-tight text-white">
                      <Link to={`/courses/${c.slug}`} className="transition-colors hover:text-red-300">{c.title}</Link>
                    </h3>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-zinc-400">{c.description}</p>
                    <div className="mt-6 grid gap-3 border-t border-zinc-900 pt-5">
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] text-zinc-500">
                        <span className="flex items-center gap-1.5"><CalendarDays className="size-3.5 text-primary" /> {c.durationWeeks} wks</span>
                        <span className="flex items-center gap-1.5"><Layers className="size-3.5 text-primary" /> {c.lessons} lessons</span>
                        <span className="flex items-center gap-1.5"><Star className="size-3.5 text-amber-400" fill="currentColor" /> {Number(c.rating).toFixed(1)}</span>
                      </div>
                      <DangerMeter level={c.level} />
                    </div>
                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-zinc-900 pt-5">
                      <div>
                        <p className="font-display text-xl font-bold text-white">{inr(c.priceInr)}</p>
                        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-600">{c.format}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button asChild variant="outline" size="sm">
                          <Link to={`/courses/${c.slug}`}>Full outline</Link>
                        </Button>
                        <Button size="sm" onClick={() => setSelected(c)}>Enrol →</Button>
                      </div>
                    </div>
                  </div>
                </motion.article>
              </StaggerItem>
            ))}
          </Stagger>
        )}

        <Stagger className="mt-10 grid gap-px border border-zinc-800 bg-zinc-800 sm:grid-cols-2 xl:grid-cols-4" gap={0.07}>
          {PERKS.map((p) => (
            <StaggerItem key={p.title}>
              <div className="group h-full bg-zinc-950 p-6 transition-colors hover:bg-zinc-900/60">
                <p.icon className="size-7 text-primary transition-transform duration-300 group-hover:-translate-y-1" strokeWidth={1.7} />
                <h3 className="mt-4 font-display text-base font-bold uppercase text-white">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-500">{p.text}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>

      <AnimatePresence>
        {selected && <CourseModal course={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </section>
  );
}
