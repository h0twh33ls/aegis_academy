import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Award, BarChart3, Briefcase, CalendarDays, Check, ChevronRight,
  FlaskConical, FolderGit2, MonitorPlay, PlayCircle, ShieldCheck, Star, Users, Wrench, ListChecks,
} from 'lucide-react';
import { fetchCourse, fetchCourses, inr } from '../lib/api.js';
import { Badge } from '../components/ui/badge.jsx';
import { Button } from '../components/ui/button.jsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../components/ui/accordion.jsx';
import EnrollForm from '../components/EnrollForm.jsx';
import { Reveal, SectionTag } from '../components/motion.jsx';

const LEVEL_VARIANT = { Beginner: 'green', Intermediate: 'amber', Advanced: 'destructive' };

const INCLUSIONS = [
  'Live instructor-led sessions + recordings',
  'Full access to the Aegis cyber range labs',
  'Mentor-reviewed capstone project',
  'Certificate of completion (verifiable)',
  'Career launchpad: portfolio & interview prep',
];

export default function CoursePage() {
  const { slug } = useParams();
  const [course, setCourse] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setCourse(null);
    fetchCourse(slug).then(async ({ course: found }) => {
      if (!alive) return;
      setCourse(found);
      setLoading(false);
      if (found) {
        const { courses } = await fetchCourses({ track: found.track });
        if (alive) setRelated(courses.filter((c) => c.slug !== slug).slice(0, 3));
      }
    });
    return () => { alive = false; };
  }, [slug]);

  if (loading) {
    return (
      <main className="pb-28 pt-40">
        <p className="text-center font-mono text-xs uppercase tracking-[0.24em] text-zinc-500">Loading course outline<span className="ml-1 inline-block animate-blink">▊</span></p>
      </main>
    );
  }

  if (!course) {
    return (
      <main className="pb-28 pt-40">
        <div className="container text-center">
          <p className="font-impact text-6xl text-primary">404</p>
          <h1 className="mt-4 font-display text-2xl font-bold uppercase text-white">Course not found</h1>
          <p className="mt-2 text-zinc-500">This programme may have been retired or renamed.</p>
          <Button asChild className="mt-8"><Link to="/#academy"><ArrowLeft /> Back to Academy</Link></Button>
        </div>
      </main>
    );
  }

  const imgSrc = course.image || `/images/courses/${course.slug}.jpg`;
  const topicCount = (course.modules || []).reduce((n, m) => n + (m.topics?.length || 0), 0);

  const meta = [
    { icon: CalendarDays, label: 'Duration', value: `${course.durationWeeks} weeks` },
    { icon: PlayCircle, label: 'Lessons', value: String(course.lessons) },
    { icon: BarChart3, label: 'Level', value: course.level },
    { icon: MonitorPlay, label: 'Format', value: course.format },
  ];

  return (
    <main className="relative pb-28 pt-32 md:pt-40">
      <div className="container">
        {/* breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
          <Link to="/#academy" className="hover:text-red-400">Academy</Link>
          <ChevronRight className="size-3.5" aria-hidden="true" />
          <span>{course.track}</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
          <span className="max-w-[46vw] truncate text-zinc-200">{course.title}</span>
        </nav>

        {/* hero */}
        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1.45fr_1fr]">
          <Reveal>
            <div className="flex flex-wrap gap-2">
              <Badge>{course.track} track</Badge>
              <Badge variant={LEVEL_VARIANT[course.level] || 'secondary'}>{course.level}</Badge>
              <span className="flex items-center gap-1.5 border border-zinc-800 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-400">
                <Star className="size-3.5 text-amber-400" fill="currentColor" /> {Number(course.rating).toFixed(1)} · {Number(course.students).toLocaleString('en-IN')} students
              </span>
            </div>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight text-white md:text-[52px]">{course.title}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-400">{course.description}</p>

            <dl className="mt-8 grid grid-cols-2 gap-px border border-zinc-800 bg-zinc-800 sm:grid-cols-4">
              {meta.map((m) => (
                <div key={m.label} className="bg-zinc-950 px-4 py-4">
                  <dt className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-600"><m.icon className="size-3.5 text-red-500" />{m.label}</dt>
                  <dd className="mt-1.5 font-display text-base font-bold text-white">{m.value}</dd>
                </div>
              ))}
            </dl>

            {course.whoFor?.length > 0 && (
              <div className="mt-7">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-500">Built for</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {course.whoFor.map((w) => <Badge key={w} variant="secondary">{w}</Badge>)}
                </div>
              </div>
            )}
          </Reveal>

          <Reveal delay={0.1}>
            <div className="hud-corner relative overflow-hidden border border-zinc-800 bg-zinc-950">
              <img src={imgSrc} alt={`${course.title} — course artwork`} className="aspect-[4/3] w-full object-cover" loading="eager" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" aria-hidden="true" />
              <span className="absolute bottom-4 left-4 flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-white">
                <span className="size-1.5 animate-pulse bg-red-500" aria-hidden="true" /> {course.track} · {course.level}
              </span>
              <span className="absolute right-4 top-4 border border-zinc-700 bg-black/70 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-200 backdrop-blur">
                {course.durationWeeks} weeks · {course.lessons} lessons
              </span>
            </div>
          </Reveal>
        </div>

        <div className="mt-14 grid items-start gap-10 lg:grid-cols-[1.7fr_1fr]">
          {/* main column */}
          <div className="min-w-0">
            <Reveal>
              <SectionTag index="OUT">What you will learn</SectionTag>
              <div className="grid gap-3 sm:grid-cols-2">
                {(course.outcomes || []).map((o) => (
                  <div key={o} className="flex gap-3 border border-zinc-900 bg-zinc-950 p-4">
                    <Check className="mt-0.5 size-5 shrink-0 text-red-500" strokeWidth={2.6} />
                    <p className="text-[15px] leading-relaxed text-zinc-200">{o}</p>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.06} className="mt-14">
              <SectionTag index="CUR">Detailed curriculum outline</SectionTag>
              {(course.modules || []).length > 0 ? (
                <Accordion type="single" collapsible defaultValue="mod-0">
                  {course.modules.map((mod, i) => (
                    <AccordionItem key={mod.title} value={`mod-${i}`} className={i > 0 ? 'mt-3' : ''}>
                      <AccordionTrigger>
                        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                          <span className="font-mono text-xs font-bold text-red-500">MODULE 0{i + 1}</span>
                          <span>{mod.title}</span>
                          <span className="font-mono text-[10px] font-normal uppercase tracking-[0.16em] text-zinc-500">
                            {mod.duration} · {mod.topics?.length || 0} lessons
                          </span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent>
                        <ul className="grid gap-2.5">
                          {(mod.topics || []).map((topic) => (
                            <li key={topic} className="flex items-start gap-2.5 text-zinc-300">
                              <PlayCircle className="mt-0.5 size-4 shrink-0 text-cyan-400" /> {topic}
                            </li>
                          ))}
                        </ul>
                        {mod.lab && (
                          <p className="mt-4 flex items-start gap-2.5 border-l-2 border-red-500 bg-red-500/5 px-3.5 py-3 text-sm text-zinc-300">
                            <FlaskConical className="mt-0.5 size-4 shrink-0 text-red-400" />
                            <span><strong className="font-mono text-[10px] uppercase tracking-[0.18em] text-red-400">Hands-on lab — </strong>{mod.lab.replace(/^Lab:\s*/, '')}</span>
                          </p>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              ) : (
                <ol className="grid gap-2.5">
                  {(course.syllabus || []).map((s, i) => (
                    <li key={s} className="flex gap-3 border border-zinc-900 bg-zinc-950 px-4 py-3 text-zinc-300">
                      <span className="font-mono font-bold text-red-500">0{i + 1}</span> {s}
                    </li>
                  ))}
                </ol>
              )}
              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-600">
                {topicCount > 0 && `${topicCount} detailed lessons across ${(course.modules || []).length} modules · `}
                Every module ends with a scored lab in the Aegis cyber range.
              </p>
            </Reveal>

            {(course.projects || []).length > 0 && (
              <Reveal delay={0.06} className="mt-14">
                <SectionTag index="PRJ">Projects &amp; capstone</SectionTag>
                <div className="grid gap-px border border-zinc-800 bg-zinc-800 md:grid-cols-3">
                  {course.projects.map((p, i) => (
                    <div key={p} className="bg-zinc-950 p-6">
                      <FolderGit2 className="size-6 text-red-500" strokeWidth={1.8} />
                      <p className="mt-4 font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-zinc-600">Project 0{i + 1}</p>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-200">{p}</p>
                    </div>
                  ))}
                </div>
              </Reveal>
            )}

            {(course.tools || []).length > 0 && (
              <Reveal delay={0.06} className="mt-14">
                <SectionTag index="TLS">Tools &amp; technologies</SectionTag>
                <div className="flex flex-wrap gap-2">
                  {course.tools.map((tool) => (
                    <span key={tool} className="flex items-center gap-2 border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-mono text-xs font-bold text-zinc-200">
                      <Wrench className="size-3.5 text-red-500" /> {tool}
                    </span>
                  ))}
                </div>
              </Reveal>
            )}

            <Reveal delay={0.06} className="mt-14 grid gap-5 md:grid-cols-2">
              {(course.prerequisites || []).length > 0 && (
                <div className="border border-zinc-800 bg-zinc-950 p-6">
                  <h3 className="flex items-center gap-2.5 font-display text-base font-bold uppercase text-white"><ListChecks className="size-5 text-red-500" /> Prerequisites</h3>
                  <ul className="mt-4 grid gap-2.5">
                    {course.prerequisites.map((p) => (
                      <li key={p} className="flex gap-2.5 text-sm text-zinc-300"><Check className="mt-0.5 size-4 shrink-0 text-cyan-400" strokeWidth={3} />{p}</li>
                    ))}
                  </ul>
                </div>
              )}
              {(course.whoFor || []).length > 0 && (
                <div className="border border-zinc-800 bg-zinc-950 p-6">
                  <h3 className="flex items-center gap-2.5 font-display text-base font-bold uppercase text-white"><Users className="size-5 text-red-500" /> Who this is for</h3>
                  <ul className="mt-4 grid gap-2.5">
                    {course.whoFor.map((w) => (
                      <li key={w} className="flex gap-2.5 text-sm text-zinc-300"><Check className="mt-0.5 size-4 shrink-0 text-cyan-400" strokeWidth={3} />{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </Reveal>

            {(course.careerRoles || []).length > 0 && (
              <Reveal delay={0.06} className="mt-14">
                <SectionTag index="ROL">Career outcomes</SectionTag>
                <div className="flex flex-wrap gap-2">
                  {course.careerRoles.map((r) => (
                    <span key={r} className="flex items-center gap-2 border border-red-500/40 bg-red-500/10 px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-red-200">
                      <Briefcase className="size-3.5" /> {r}
                    </span>
                  ))}
                </div>
              </Reveal>
            )}
          </div>

          {/* sticky enrol sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-28">
            <Reveal delay={0.08}>
              <div className="hud-corner border border-zinc-700 bg-zinc-950 p-6">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-500">Tuition</p>
                <p className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-bold text-white">{inr(course.priceInr)}</span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">one-time · EMI available</span>
                </p>
                <ul className="my-5 grid gap-2.5 border-y border-zinc-900 py-5">
                  {INCLUSIONS.map((inc) => (
                    <li key={inc} className="flex gap-2.5 text-sm text-zinc-300"><Check className="mt-0.5 size-4 shrink-0 text-emerald-400" strokeWidth={3} />{inc}</li>
                  ))}
                </ul>
                <EnrollForm course={course} />
              </div>
            </Reveal>
            <Reveal delay={0.12}>
              <div className="flex gap-3 border border-zinc-900 bg-zinc-950 p-5">
                <ShieldCheck className="size-6 shrink-0 text-emerald-400" strokeWidth={1.8} />
                <p className="text-sm leading-relaxed text-zinc-400">
                  <strong className="text-zinc-100">Fit-first enrolment.</strong> No payment is taken now — admissions confirms
                  prerequisites and cohort fit within one business day. Authorised-training environment only.
                </p>
              </div>
            </Reveal>
            <Reveal delay={0.16}>
              <div className="flex items-center gap-3 border border-zinc-900 bg-zinc-950 p-5">
                <Award className="size-7 shrink-0 text-red-500" strokeWidth={1.7} />
                <p className="text-sm leading-relaxed text-zinc-400">
                  Graduates leave with a <strong className="text-zinc-100">mentor-reviewed capstone</strong> and a verifiable
                  certificate — not just a completion badge.
                </p>
              </div>
            </Reveal>
          </aside>
        </div>

        {/* related */}
        {related.length > 0 && (
          <section className="mt-20" aria-label="Related courses">
            <SectionTag index="NXT">Continue in the same track</SectionTag>
            <div className="grid gap-px border border-zinc-800 bg-zinc-800 md:grid-cols-3">
              {related.map((c) => (
                <Link key={c.slug} to={`/courses/${c.slug}`} className="group bg-zinc-950">
                  <div className="relative h-36 overflow-hidden">
                    <img src={c.image || `/images/courses/${c.slug}.jpg`} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 to-transparent" aria-hidden="true" />
                    <Badge variant={LEVEL_VARIANT[c.level] || 'secondary'} className="absolute left-4 top-4">{c.level}</Badge>
                  </div>
                  <div className="p-6">
                    <h3 className="font-display text-lg font-bold leading-snug text-white group-hover:text-red-300">{c.title}</h3>
                    <p className="mt-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
                      <span>{c.durationWeeks} weeks · {inr(c.priceInr)}</span>
                      <ArrowRight className="size-4 text-red-500 transition-transform group-hover:translate-x-1" />
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
