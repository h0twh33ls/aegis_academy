import { cloneElement, isValidElement, useCallback, useEffect, useId, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, Briefcase, FileText, Inbox, LayoutDashboard, LogOut,
  Pencil, Plus, ShieldCheck, Trash2, Users, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import * as api from '../lib/api.js';
import { articleCategoryOptions, courseLevels, leadInterestOptions, leadStatuses } from '../data/catalog.js';
import { Button } from '../components/ui/button.jsx';
import { Input, Label, NativeSelect, Textarea } from '../components/ui/form-controls.jsx';
import { cn } from '../lib/utils.js';
import Skeleton from '../components/ui/skeleton.jsx';
import AdminOverview from './AdminOverview.jsx';

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

function Field({ label, children, className, hint }) {
  const generatedId = useId();
  const control = isValidElement(children)
    ? cloneElement(children, { id: children.props.id || generatedId })
    : children;
  return (
    <div className={cn('grid gap-1.5', className)}>
      <Label htmlFor={isValidElement(control) ? control.props.id : undefined}>{label}</Label>
      {control}
      {hint && <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-600">{hint}</p>}
    </div>
  );
}

/** Textarea where each line becomes one array item (matches server stringList). */
function LinesField({ label, value, onChange, rows = 4, placeholder, hint }) {
  return (
    <Field label={label} hint={hint}>
      <Textarea
        rows={rows}
        value={Array.isArray(value) ? value.join('\n') : value}
        onChange={(e) => onChange(e.target.value.split('\n'))}
        placeholder={placeholder}
      />
    </Field>
  );
}

/** Textarea where blank-line-separated blocks become paragraph arrays. */
function ParagraphsField({ label, value, onChange, rows = 6, placeholder, hint }) {
  return (
    <Field label={label} hint={hint}>
      <Textarea
        rows={rows}
        value={Array.isArray(value) ? value.join('\n\n') : value}
        onChange={(e) => onChange(e.target.value.split(/\n\s*\n/))}
        placeholder={placeholder}
      />
    </Field>
  );
}

function Drawer({ title, subtitle, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-black/70 backdrop-blur-sm" onClick={onClose} role="presentation">
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-zinc-800 bg-zinc-950"
        role="dialog" aria-modal="true" aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 px-6 py-5">
          <div>
            <h2 className="font-display text-xl font-bold uppercase tracking-tight text-white">{title}</h2>
            {subtitle && <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">{subtitle}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center border border-zinc-800 text-zinc-400 transition-colors hover:border-primary hover:text-white">
            <X className="size-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
      </div>
    </div>
  );
}

function ErrorNote({ error }) {
  if (!error) return null;
  return <p className="border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200" role="alert">{error}</p>;
}

function EmptyRow({ colSpan, children }) {
  return <tr><td colSpan={colSpan} className="px-4 py-10 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-600">{children}</td></tr>;
}

const fmtDate = (iso) => (iso ? String(iso).slice(0, 10) : '—');
const slugify = (s) => String(s || '').toLowerCase().trim()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

function useCollection(listFn) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const data = await listFn();
      setItems(data || []);
      setError('');
    } catch (err) {
      setError(err.message);
      setItems([]);
    }
  }, [listFn]);
  useEffect(() => { load(); }, [load]);
  return { items, error, reload: load };
}

function SectionHeader({ title, subtitle, onNew }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-white">{title}</h2>
        {subtitle && <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">{subtitle}</p>}
      </div>
      {onNew && <Button size="sm" onClick={onNew}><Plus /> New</Button>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

function OverviewSection({ onNavigate }) {
  return <AdminOverview onNavigate={onNavigate} />;
}

// ---------------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------------

const EMPTY_COURSE = {
  slug: '', title: '', track: '', level: 'Beginner', durationWeeks: 8, lessons: 40,
  format: '', priceInr: 0, rating: 0, students: 0, description: '', image: '',
  outcomes: [], syllabus: [], modules: [], prerequisites: [], whoFor: [], tools: [], projects: [], careerRoles: [],
};

function ModulesEditor({ modules, onChange }) {
  const update = (i, patch) => onChange(modules.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  return (
    <Field label="Curriculum modules" hint="Each module: title, duration, comma-separated topics, lab note.">
      <div className="grid gap-3">
        {modules.map((m, i) => (
          <div key={i} className="grid gap-3 border border-zinc-800 bg-zinc-950 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Module {i + 1}</span>
              <button type="button" onClick={() => onChange(modules.filter((_, j) => j !== i))} className="text-zinc-600 transition-colors hover:text-red-400" aria-label="Remove module">
                <Trash2 className="size-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
              <Input value={m.title || ''} onChange={(e) => update(i, { title: e.target.value })} placeholder="Module title" />
              <Input value={m.duration || ''} onChange={(e) => update(i, { duration: e.target.value })} placeholder="e.g. 2 weeks" />
            </div>
            <Input value={(m.topics || []).join(', ')} onChange={(e) => update(i, { topics: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} placeholder="Topics, comma separated" />
            <Input value={m.lab || ''} onChange={(e) => update(i, { lab: e.target.value })} placeholder="Lab / exercise (optional)" />
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => onChange([...modules, { title: '', duration: '', topics: [], lab: '' }])}>
          <Plus /> Add module
        </Button>
      </div>
    </Field>
  );
}

function CourseForm({ initial, onClose, onSaved }) {
  const isNew = !initial?.slug;
  const [form, setForm] = useState(() => ({ ...EMPTY_COURSE, ...(initial || {}) }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setNum = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value === '' ? '' : Number(e.target.value) }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    const payload = {
      ...form,
      slug: form.slug || slugify(form.title),
      durationWeeks: Number(form.durationWeeks), lessons: Number(form.lessons),
      priceInr: Number(form.priceInr), rating: Number(form.rating) || 0, students: Number(form.students) || 0,
    };
    try {
      if (isNew) await api.adminCourses.create(payload);
      else await api.adminCourses.update(initial.slug, payload);
      onSaved();
    } catch (err) {
      setBusy(false);
      setError(err.message);
    }
  };

  return (
    <Drawer title={isNew ? 'New course' : `Edit — ${initial.title}`} subtitle={isNew ? 'Creates a public catalogue course' : `Slug: ${initial.slug} (immutable)`} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          {isNew && <Field label="Slug"><Input required value={form.slug} onChange={set('slug')} placeholder={slugify(form.title) || 'course-slug'} pattern="[a-z0-9]+(-[a-z0-9]+)*" /></Field>}
          <Field label="Title" className={isNew ? '' : 'sm:col-span-2'}><Input required value={form.title} onChange={set('title')} /></Field>
          {!isNew && <Field label="Slug"><Input value={form.slug} disabled /></Field>}
          <Field label="Track"><Input required value={form.track} onChange={set('track')} placeholder="e.g. Red Team" /></Field>
          <Field label="Level">
            <NativeSelect value={form.level} onChange={set('level')}>
              {courseLevels.map((l) => <option key={l}>{l}</option>)}
            </NativeSelect>
          </Field>
          <Field label="Duration (weeks)"><Input required type="number" min="1" max="52" value={form.durationWeeks} onChange={setNum('durationWeeks')} /></Field>
          <Field label="Lessons"><Input required type="number" min="1" max="500" value={form.lessons} onChange={setNum('lessons')} /></Field>
          <Field label="Format"><Input required value={form.format} onChange={set('format')} placeholder="Live online + labs" /></Field>
          <Field label="Price (INR)"><Input required type="number" min="0" value={form.priceInr} onChange={setNum('priceInr')} /></Field>
          <Field label="Rating (0–5)"><Input type="number" min="0" max="5" step="0.1" value={form.rating} onChange={setNum('rating')} /></Field>
          <Field label="Students"><Input type="number" min="0" value={form.students} onChange={setNum('students')} /></Field>
        </div>
        <Field label="Cover image"><Input value={form.image || ''} onChange={set('image')} placeholder="/images/courses/slug.jpg or https://…" /></Field>
        <Field label="Description"><Textarea required rows={3} value={form.description} onChange={set('description')} /></Field>
        <LinesField label="Outcomes" value={form.outcomes} onChange={(v) => setForm((f) => ({ ...f, outcomes: v }))} placeholder="One outcome per line" />
        <LinesField label="Syllabus" value={form.syllabus} onChange={(v) => setForm((f) => ({ ...f, syllabus: v }))} placeholder="One module title per line" />
        <ModulesEditor modules={form.modules || []} onChange={(v) => setForm((f) => ({ ...f, modules: v }))} />
        <div className="grid gap-5 sm:grid-cols-2">
          <LinesField label="Prerequisites" value={form.prerequisites} onChange={(v) => setForm((f) => ({ ...f, prerequisites: v }))} rows={3} />
          <LinesField label="Who it's for" value={form.whoFor} onChange={(v) => setForm((f) => ({ ...f, whoFor: v }))} rows={3} />
          <LinesField label="Tools" value={form.tools} onChange={(v) => setForm((f) => ({ ...f, tools: v }))} rows={3} />
          <LinesField label="Projects" value={form.projects} onChange={(v) => setForm((f) => ({ ...f, projects: v }))} rows={3} />
          <LinesField label="Career roles" value={form.careerRoles} onChange={(v) => setForm((f) => ({ ...f, careerRoles: v }))} rows={3} className="sm:col-span-2" />
        </div>
        <ErrorNote error={error} />
        <div className="flex justify-end gap-3 border-t border-zinc-900 pt-5">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : isNew ? 'Create course' : 'Save changes'}</Button>
        </div>
      </form>
    </Drawer>
  );
}

function CoursesSection() {
  const { items, error, reload } = useCollection(api.adminCourses.list);
  const [editing, setEditing] = useState(undefined); // undefined=closed, null=new, obj=edit
  const [busyId, setBusyId] = useState('');

  const remove = async (slug) => {
    if (!window.confirm(`Delete course "${slug}"? Its enrolments will also be removed.`)) return;
    setBusyId(slug);
    try { await api.adminCourses.remove(slug); await reload(); } catch (e) { window.alert(e.message); }
    setBusyId('');
  };

  return (
    <div>
      <SectionHeader title="Courses" subtitle={`${items?.length ?? 0} in catalogue`} onNew={() => setEditing(null)} />
      <ErrorNote error={error} />
      <div className="overflow-x-auto border border-zinc-800">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-950 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              <th className="px-4 py-3">Course</th><th className="px-4 py-3">Track</th><th className="px-4 py-3">Level</th>
              <th className="px-4 py-3">Price</th><th className="px-4 py-3">Students</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900">
            {items === null && <EmptyRow colSpan={6}>Loading…</EmptyRow>}
            {items?.length === 0 && <EmptyRow colSpan={6}>No courses yet — create the first one.</EmptyRow>}
            {items?.map((c) => (
              <tr key={c.slug} className="bg-zinc-950/60 transition-colors hover:bg-zinc-900/40">
                <td className="px-4 py-3">
                  <p className="font-semibold text-zinc-100">{c.title}</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-600">{c.slug}</p>
                </td>
                <td className="px-4 py-3 text-zinc-400">{c.track}</td>
                <td className="px-4 py-3 text-zinc-400">{c.level}</td>
                <td className="px-4 py-3 text-zinc-400">{api.inr(c.priceInr)}</td>
                <td className="px-4 py-3 text-zinc-400">{Number(c.students).toLocaleString('en-IN')}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setEditing(c)}><Pencil /> Edit</Button>
                    <Button variant="outline" size="sm" disabled={busyId === c.slug} onClick={() => remove(c.slug)}><Trash2 /> Delete</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing !== undefined && (
        <CourseForm
          initial={editing || undefined}
          onClose={() => setEditing(undefined)}
          onSaved={async () => { setEditing(undefined); await reload(); }}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------

const EMPTY_SERVICE = {
  slug: '', icon: '', title: '', subtitle: '', description: '', tag: '',
  points: [], details: [], deliverables: [], timeline: '', format: '', standards: [], whoFor: '', sampleOutcome: '',
};

function ServiceForm({ initial, onClose, onSaved }) {
  const isNew = !initial?.slug;
  const [form, setForm] = useState(() => ({ ...EMPTY_SERVICE, ...(initial || {}) }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    const payload = { ...form, slug: form.slug || slugify(form.title) };
    try {
      if (isNew) await api.adminServices.create(payload);
      else await api.adminServices.update(initial.slug, payload);
      onSaved();
    } catch (err) { setBusy(false); setError(err.message); }
  };

  return (
    <Drawer title={isNew ? 'New service' : `Edit — ${initial.title}`} subtitle={isNew ? 'Creates a public service offering' : `Slug: ${initial.slug} (immutable)`} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          {isNew && <Field label="Slug"><Input required value={form.slug} onChange={set('slug')} placeholder={slugify(form.title) || 'service-slug'} pattern="[a-z0-9]+(-[a-z0-9]+)*" /></Field>}
          <Field label="Icon (1–4 chars)"><Input required maxLength={4} value={form.icon} onChange={set('icon')} placeholder="◎" /></Field>
          <Field label="Tag"><Input value={form.tag} onChange={set('tag')} placeholder="Most requested" /></Field>
          <Field label="Title" className={isNew ? 'sm:col-span-2' : ''}><Input required value={form.title} onChange={set('title')} /></Field>
          {!isNew && <Field label="Slug"><Input value={form.slug} disabled /></Field>}
          <Field label="Subtitle"><Input required value={form.subtitle} onChange={set('subtitle')} placeholder="Vulnerability Assessment & Penetration Testing" /></Field>
          <Field label="Engagement format"><Input value={form.format} onChange={set('format')} placeholder="Fixed-fee · 2–4 weeks" /></Field>
          <Field label="Timeline"><Input value={form.timeline} onChange={set('timeline')} placeholder="e.g. 10 business days" /></Field>
        </div>
        <Field label="Description"><Textarea required rows={3} value={form.description} onChange={set('description')} /></Field>
        <LinesField label="Key points" value={form.points} onChange={(v) => setForm((f) => ({ ...f, points: v }))} placeholder="One selling point per line" />
        <ParagraphsField label="Detailed brief" value={form.details} onChange={(v) => setForm((f) => ({ ...f, details: v }))} placeholder="Paragraphs separated by blank lines" />
        <LinesField label="Deliverables" value={form.deliverables} onChange={(v) => setForm((f) => ({ ...f, deliverables: v }))} />
        <LinesField label="Standards / frameworks" value={form.standards} onChange={(v) => setForm((f) => ({ ...f, standards: v }))} placeholder="OWASP, PTES, MITRE ATT&CK…" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Who it's for"><Textarea rows={3} value={form.whoFor} onChange={set('whoFor')} /></Field>
          <Field label="Sample outcome"><Textarea rows={3} value={form.sampleOutcome} onChange={set('sampleOutcome')} /></Field>
        </div>
        <ErrorNote error={error} />
        <div className="flex justify-end gap-3 border-t border-zinc-900 pt-5">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : isNew ? 'Create service' : 'Save changes'}</Button>
        </div>
      </form>
    </Drawer>
  );
}

function ServicesSection() {
  const { items, error, reload } = useCollection(api.adminServices.list);
  const [editing, setEditing] = useState(undefined);
  const [busyId, setBusyId] = useState('');

  const remove = async (slug) => {
    if (!window.confirm(`Delete service "${slug}"?`)) return;
    setBusyId(slug);
    try { await api.adminServices.remove(slug); await reload(); } catch (e) { window.alert(e.message); }
    setBusyId('');
  };

  return (
    <div>
      <SectionHeader title="Services" subtitle={`${items?.length ?? 0} offerings`} onNew={() => setEditing(null)} />
      <ErrorNote error={error} />
      <div className="overflow-x-auto border border-zinc-800">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-950 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              <th className="px-4 py-3">Service</th><th className="px-4 py-3">Subtitle</th><th className="px-4 py-3">Tag</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900">
            {items === null && <EmptyRow colSpan={4}>Loading…</EmptyRow>}
            {items?.length === 0 && <EmptyRow colSpan={4}>No services yet — create the first one.</EmptyRow>}
            {items?.map((s) => (
              <tr key={s.slug} className="bg-zinc-950/60 transition-colors hover:bg-zinc-900/40">
                <td className="px-4 py-3">
                  <p className="font-semibold text-zinc-100"><span className="mr-2 font-mono text-red-400">{s.icon}</span>{s.title}</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-600">{s.slug}</p>
                </td>
                <td className="px-4 py-3 text-zinc-400">{s.subtitle}</td>
                <td className="px-4 py-3 text-zinc-400">{s.tag || '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setEditing(s)}><Pencil /> Edit</Button>
                    <Button variant="outline" size="sm" disabled={busyId === s.slug} onClick={() => remove(s.slug)}><Trash2 /> Delete</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing !== undefined && (
        <ServiceForm initial={editing || undefined} onClose={() => setEditing(undefined)} onSaved={async () => { setEditing(undefined); await reload(); }} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Articles
// ---------------------------------------------------------------------------

const EMPTY_ARTICLE = {
  slug: '', title: '', category: articleCategoryOptions[0], excerpt: '', author: '',
  date: new Date().toISOString().slice(0, 10), readMinutes: 5, tags: [], featured: false, content: [],
};

function ArticleForm({ initial, onClose, onSaved }) {
  const isNew = !initial?.slug;
  const [form, setForm] = useState(() => ({ ...EMPTY_ARTICLE, ...(initial || {}) }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    const payload = { ...form, slug: form.slug || slugify(form.title), readMinutes: Number(form.readMinutes) || 5 };
    try {
      if (isNew) await api.adminArticles.create(payload);
      else await api.adminArticles.update(initial.slug, payload);
      onSaved();
    } catch (err) { setBusy(false); setError(err.message); }
  };

  return (
    <Drawer title={isNew ? 'New article' : `Edit — ${initial.title}`} subtitle={isNew ? 'Creates a research article' : `Slug: ${initial.slug} (immutable)`} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          {isNew && <Field label="Slug"><Input required value={form.slug} onChange={set('slug')} placeholder={slugify(form.title) || 'article-slug'} pattern="[a-z0-9]+(-[a-z0-9]+)*" /></Field>}
          <Field label="Title" className={isNew ? 'sm:col-span-2' : 'sm:col-span-2'}><Input required value={form.title} onChange={set('title')} /></Field>
          {!isNew && <Field label="Slug"><Input value={form.slug} disabled className="sm:col-span-2" /></Field>}
          <Field label="Category">
            <NativeSelect value={form.category} onChange={set('category')}>
              {articleCategoryOptions.map((c) => <option key={c}>{c}</option>)}
            </NativeSelect>
          </Field>
          <Field label="Author"><Input required value={form.author} onChange={set('author')} placeholder="Aegis Red Team" /></Field>
          <Field label="Published on"><Input required type="date" value={String(form.date).slice(0, 10)} onChange={set('date')} /></Field>
          <Field label="Read minutes"><Input required type="number" min="1" max="200" value={form.readMinutes} onChange={set('readMinutes')} /></Field>
        </div>
        <Field label="Excerpt"><Textarea required rows={2} maxLength={300} value={form.excerpt} onChange={set('excerpt')} /></Field>
        <LinesField label="Tags" value={form.tags} onChange={(v) => setForm((f) => ({ ...f, tags: v }))} rows={2} placeholder="MITRE ATT&CK, Detection…" />
        <ParagraphsField label="Content" value={form.content} onChange={(v) => setForm((f) => ({ ...f, content: v }))} rows={10} placeholder="Article body — paragraphs separated by blank lines" />
        <label className="flex items-center gap-3 border border-zinc-800 bg-zinc-950 px-4 py-3">
          <input type="checkbox" checked={Boolean(form.featured)} onChange={set('featured')} className="size-4 accent-red-600" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-300">Featured article</span>
        </label>
        <ErrorNote error={error} />
        <div className="flex justify-end gap-3 border-t border-zinc-900 pt-5">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : isNew ? 'Publish article' : 'Save changes'}</Button>
        </div>
      </form>
    </Drawer>
  );
}

function ArticlesSection() {
  const { items, error, reload } = useCollection(api.adminArticles.list);
  const [editing, setEditing] = useState(undefined);
  const [busyId, setBusyId] = useState('');

  const remove = async (slug) => {
    if (!window.confirm(`Delete article "${slug}"?`)) return;
    setBusyId(slug);
    try { await api.adminArticles.remove(slug); await reload(); } catch (e) { window.alert(e.message); }
    setBusyId('');
  };

  return (
    <div>
      <SectionHeader title="Articles" subtitle={`${items?.length ?? 0} published`} onNew={() => setEditing(null)} />
      <ErrorNote error={error} />
      <div className="overflow-x-auto border border-zinc-800">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-950 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              <th className="px-4 py-3">Article</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Read</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900">
            {items === null && <EmptyRow colSpan={5}>Loading…</EmptyRow>}
            {items?.length === 0 && <EmptyRow colSpan={5}>No articles yet — publish the first one.</EmptyRow>}
            {items?.map((a) => (
              <tr key={a.slug} className="bg-zinc-950/60 transition-colors hover:bg-zinc-900/40">
                <td className="px-4 py-3">
                  <p className="font-semibold text-zinc-100">{a.featured && <span className="mr-1.5 text-red-400" title="Featured">★</span>}{a.title}</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-600">{a.slug} · {a.author}</p>
                </td>
                <td className="px-4 py-3 text-zinc-400">{a.category}</td>
                <td className="px-4 py-3 text-zinc-400">{fmtDate(a.date)}</td>
                <td className="px-4 py-3 text-zinc-400">{a.readMinutes} min</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setEditing(a)}><Pencil /> Edit</Button>
                    <Button variant="outline" size="sm" disabled={busyId === a.slug} onClick={() => remove(a.slug)}><Trash2 /> Delete</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing !== undefined && (
        <ArticleForm initial={editing || undefined} onClose={() => setEditing(undefined)} onSaved={async () => { setEditing(undefined); await reload(); }} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Enrolments
// ---------------------------------------------------------------------------

function EnrollmentForm({ item, onClose, onSaved }) {
  const [form, setForm] = useState({ name: item.name, email: item.email, phone: item.phone || '', cohort: item.cohort || '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api.adminEnrollments.update(item.ref, form);
      onSaved();
    } catch (err) { setBusy(false); setError(err.message); }
  };

  return (
    <Drawer title="Edit enrolment" subtitle={`${item.ref} · ${item.courseTitle || item.courseSlug}`} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        <Field label="Full name"><Input required value={form.name} onChange={set('name')} /></Field>
        <Field label="Email"><Input required type="email" value={form.email} onChange={set('email')} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Phone"><Input value={form.phone} onChange={set('phone')} /></Field>
          <Field label="Cohort"><Input value={form.cohort} onChange={set('cohort')} /></Field>
        </div>
        <ErrorNote error={error} />
        <div className="flex justify-end gap-3 border-t border-zinc-900 pt-5">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
        </div>
      </form>
    </Drawer>
  );
}

function EnrollmentsSection() {
  const { items, error, reload } = useCollection(api.adminEnrollments.list);
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState('');

  const remove = async (ref) => {
    if (!window.confirm(`Delete enrolment ${ref}?`)) return;
    setBusyId(ref);
    try { await api.adminEnrollments.remove(ref); await reload(); } catch (e) { window.alert(e.message); }
    setBusyId('');
  };

  return (
    <div>
      <SectionHeader title="Enrolments" subtitle={`${items?.length ?? 0} seat reservations`} />
      <ErrorNote error={error} />
      <div className="overflow-x-auto border border-zinc-800">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-950 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              <th className="px-4 py-3">Reference</th><th className="px-4 py-3">Candidate</th><th className="px-4 py-3">Course</th><th className="px-4 py-3">Cohort</th><th className="px-4 py-3">Date</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900">
            {items === null && <EmptyRow colSpan={6}>Loading…</EmptyRow>}
            {items?.length === 0 && <EmptyRow colSpan={6}>No enrolments yet.</EmptyRow>}
            {items?.map((e) => (
              <tr key={e.ref} className="bg-zinc-950/60 transition-colors hover:bg-zinc-900/40">
                <td className="px-4 py-3 font-mono text-xs text-zinc-400">{e.ref}</td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-zinc-100">{e.name}</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-600">{e.email}{e.phone ? ` · ${e.phone}` : ''}</p>
                </td>
                <td className="px-4 py-3 text-zinc-400">{e.courseTitle || e.courseSlug}</td>
                <td className="px-4 py-3 text-zinc-400">{e.cohort || '—'}</td>
                <td className="px-4 py-3 text-zinc-400">{fmtDate(e.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setEditing(e)}><Pencil /> Edit</Button>
                    <Button variant="outline" size="sm" disabled={busyId === e.ref} onClick={() => remove(e.ref)}><Trash2 /> Delete</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <EnrollmentForm item={editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await reload(); }} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------

function LeadForm({ item, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: item.name, email: item.email, company: item.company || '',
    interest: item.interest, message: item.message || '', status: item.status,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api.adminLeads.update(item.id, form);
      onSaved();
    } catch (err) { setBusy(false); setError(err.message); }
  };

  return (
    <Drawer title="Edit lead" subtitle={`${item.ref} · received ${fmtDate(item.createdAt)}`} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name"><Input required value={form.name} onChange={set('name')} /></Field>
          <Field label="Email"><Input required type="email" value={form.email} onChange={set('email')} /></Field>
          <Field label="Company"><Input value={form.company} onChange={set('company')} /></Field>
          <Field label="Interest">
            <NativeSelect value={form.interest} onChange={set('interest')}>
              {leadInterestOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </NativeSelect>
          </Field>
          <Field label="Status">
            <NativeSelect value={form.status} onChange={set('status')}>
              {leadStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
            </NativeSelect>
          </Field>
        </div>
        <Field label="Message"><Textarea rows={5} value={form.message} onChange={set('message')} /></Field>
        <ErrorNote error={error} />
        <div className="flex justify-end gap-3 border-t border-zinc-900 pt-5">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
        </div>
      </form>
    </Drawer>
  );
}

function LeadsSection() {
  const { items, error, reload } = useCollection(api.adminLeads.list);
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState('');

  const setStatus = async (lead, status) => {
    setBusyId(String(lead.id));
    try { await api.adminLeads.update(lead.id, { status }); await reload(); } catch (e) { window.alert(e.message); }
    setBusyId('');
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this lead?')) return;
    setBusyId(String(id));
    try { await api.adminLeads.remove(id); await reload(); } catch (e) { window.alert(e.message); }
    setBusyId('');
  };

  return (
    <div>
      <SectionHeader title="Leads" subtitle={`${items?.length ?? 0} enquiries`} />
      <ErrorNote error={error} />
      <div className="overflow-x-auto border border-zinc-800">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-950 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              <th className="px-4 py-3">Lead</th><th className="px-4 py-3">Interest</th><th className="px-4 py-3">Message</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900">
            {items === null && <EmptyRow colSpan={6}>Loading…</EmptyRow>}
            {items?.length === 0 && <EmptyRow colSpan={6}>No leads yet.</EmptyRow>}
            {items?.map((l) => (
              <tr key={l.id} className="bg-zinc-950/60 transition-colors hover:bg-zinc-900/40">
                <td className="px-4 py-3">
                  <p className="font-semibold text-zinc-100">{l.name}</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-600">{l.email}{l.company ? ` · ${l.company}` : ''}</p>
                </td>
                <td className="px-4 py-3 text-zinc-400">{l.interest}</td>
                <td className="max-w-[220px] truncate px-4 py-3 text-zinc-500" title={l.message}>{l.message || '—'}</td>
                <td className="px-4 py-3">
                  <NativeSelect
                    className="h-8 w-32 text-[11px]"
                    value={l.status}
                    disabled={busyId === String(l.id)}
                    onChange={(e) => setStatus(l, e.target.value)}
                  >
                    {leadStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                  </NativeSelect>
                </td>
                <td className="px-4 py-3 text-zinc-400">{fmtDate(l.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setEditing(l)}><Pencil /> Edit</Button>
                    <Button variant="outline" size="sm" disabled={busyId === String(l.id)} onClick={() => remove(l.id)}><Trash2 /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <LeadForm item={editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await reload(); }} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

function UserForm({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'user' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api.createAdminUser(form);
      onSaved();
    } catch (err) { setBusy(false); setError(err.message); }
  };

  return (
    <Drawer title="New user" subtitle="Creates a login account" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        <Field label="Full name"><Input required value={form.name} onChange={set('name')} /></Field>
        <Field label="Email"><Input required type="email" value={form.email} onChange={set('email')} /></Field>
        <Field label="Password" hint="Minimum 8 characters"><Input required type="password" minLength={8} value={form.password} onChange={set('password')} autoComplete="new-password" /></Field>
        <Field label="Role">
          <NativeSelect value={form.role} onChange={set('role')}>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </NativeSelect>
        </Field>
        <ErrorNote error={error} />
        <div className="flex justify-end gap-3 border-t border-zinc-900 pt-5">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create user'}</Button>
        </div>
      </form>
    </Drawer>
  );
}

function UsersSection() {
  const { items, error, reload } = useCollection(api.adminUsers);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState('');

  const setRole = async (u, role) => {
    setBusyId(String(u.id));
    try { await api.updateAdminUserRole(u.id, role); await reload(); } catch (e) { window.alert(e.message); }
    setBusyId('');
  };

  const remove = async (u) => {
    if (!window.confirm(`Delete user "${u.email}"? Their sessions will be revoked.`)) return;
    setBusyId(String(u.id));
    try { await api.deleteAdminUser(u.id); await reload(); } catch (e) { window.alert(e.message); }
    setBusyId('');
  };

  return (
    <div>
      <SectionHeader title="Users" subtitle={`${items?.length ?? 0} accounts`} onNew={() => setCreating(true)} />
      <ErrorNote error={error} />
      <div className="overflow-x-auto border border-zinc-800">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-950 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              <th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900">
            {items === null && <EmptyRow colSpan={4}>Loading…</EmptyRow>}
            {items?.length === 0 && <EmptyRow colSpan={4}>No users yet.</EmptyRow>}
            {items?.map((u) => (
              <tr key={u.id} className="bg-zinc-950/60 transition-colors hover:bg-zinc-900/40">
                <td className="px-4 py-3">
                  <p className="font-semibold text-zinc-100">{u.name}</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-600">{u.email}</p>
                </td>
                <td className="px-4 py-3">
                  <NativeSelect
                    className="h-8 w-28 text-[11px]"
                    value={u.role}
                    disabled={busyId === String(u.id)}
                    onChange={(e) => setRole(u, e.target.value)}
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </NativeSelect>
                </td>
                <td className="px-4 py-3 text-zinc-400">{fmtDate(u.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm" disabled={busyId === String(u.id)} onClick={() => remove(u)}><Trash2 /> Delete</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {creating && <UserForm onClose={() => setCreating(false)} onSaved={async () => { setCreating(false); await reload(); }} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

function PairEditor({ items, onChange, fields, addLabel }) {
  const update = (i, k, v) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  return (
    <div className="grid gap-3">
      {items.map((it, i) => (
        <div key={i} className="grid gap-3 border border-zinc-800 bg-zinc-950 p-4 sm:grid-cols-[1fr_auto]">
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map(([k, label, placeholder]) => (
              <Input key={k} value={it[k] || ''} onChange={(e) => update(i, k, e.target.value)} placeholder={placeholder || label} aria-label={label} className={k === 'answer' || k === 'quote' ? 'sm:col-span-2' : ''} />
            ))}
          </div>
          <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="self-start text-zinc-600 transition-colors hover:text-red-400" aria-label="Remove">
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => onChange([...items, Object.fromEntries(fields.map(([k]) => [k, '']))])}>
        <Plus /> {addLabel}
      </Button>
    </div>
  );
}

function SettingsSection() {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.adminSettings().then(setSettings).catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorNote error={error} />;
  if (!settings) return <div className="grid max-w-4xl gap-5" aria-label="Loading settings" aria-busy="true"><Skeleton className="h-12" /><Skeleton className="h-28" /><Skeleton className="h-40" /></div>;

  const set = (k) => (e) => { setSettings((s) => ({ ...s, [k]: e.target.value })); setSaved(false); };
  const setList = (k) => (v) => { setSettings((s) => ({ ...s, [k]: v })); setSaved(false); };
  const stats = settings.heroStats?.length === 4 ? settings.heroStats : [
    { value: 0, suffix: '', label: '' }, { value: 0, suffix: '', label: '' },
    { value: 0, suffix: '', label: '' }, { value: 0, suffix: '', label: '' },
  ];

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(''); setSaved(false);
    try {
      await api.saveAdminSettings({
        contactEmail: settings.contactEmail,
        announcement: settings.announcement,
        heroStats: stats.every((s) => !s.label && !s.value && !s.suffix)
          ? []
          : stats.map((s) => ({ value: Number(s.value) || 0, suffix: s.suffix || '', label: s.label || '' })),
        testimonials: settings.testimonials || [],
        faqs: settings.faqs || [],
      });
      setSaved(true);
    } catch (err) { setError(err.message); }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="grid max-w-4xl gap-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Contact email"><Input type="email" value={settings.contactEmail || ''} onChange={set('contactEmail')} placeholder="hello@aegis.example" /></Field>
        <Field label="Announcement bar"><Input value={settings.announcement || ''} onChange={set('announcement')} placeholder="Shown site-wide (optional)" /></Field>
      </div>

      <div>
        <h3 className="font-display text-lg font-bold uppercase text-white">Hero stats</h3>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-600">Exactly 4 stats shown in the hero strip.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {stats.map((s, i) => (
            <div key={i} className="grid grid-cols-[90px_90px_1fr] gap-2">
              <Input type="number" min="0" value={s.value} onChange={(e) => setList('heroStats')(stats.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} placeholder="Value" aria-label={`Stat ${i + 1} value`} />
              <Input value={s.suffix || ''} onChange={(e) => setList('heroStats')(stats.map((x, j) => (j === i ? { ...x, suffix: e.target.value } : x)))} placeholder="Suffix" aria-label={`Stat ${i + 1} suffix`} />
              <Input value={s.label || ''} onChange={(e) => setList('heroStats')(stats.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder="Label" aria-label={`Stat ${i + 1} label`} />
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-display text-lg font-bold uppercase text-white">Testimonials</h3>
        <div className="mt-4">
          <PairEditor
            items={settings.testimonials || []}
            onChange={setList('testimonials')}
            fields={[['quote', 'Quote', 'Client quote'], ['author', 'Author', 'Name, role, company']]}
            addLabel="Add testimonial"
          />
        </div>
      </div>

      <div>
        <h3 className="font-display text-lg font-bold uppercase text-white">FAQs</h3>
        <div className="mt-4">
          <PairEditor
            items={settings.faqs || []}
            onChange={setList('faqs')}
            fields={[['question', 'Question', 'Question'], ['answer', 'Answer', 'Answer']]}
            addLabel="Add FAQ"
          />
        </div>
      </div>

      <ErrorNote error={error} />
      <div className="flex items-center justify-end gap-4 border-t border-zinc-900 pt-5">
        {saved && <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-400">Saved</span>}
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</Button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const SECTIONS = [
  ['overview', 'Overview', LayoutDashboard],
  ['courses', 'Courses', BookOpen],
  ['services', 'Services', Briefcase],
  ['articles', 'Articles', FileText],
  ['enrolments', 'Enrolments', Inbox],
  ['leads', 'Leads', ShieldCheck],
  ['users', 'Users', Users],
  ['settings', 'Settings', Pencil],
];

function SectionNavigation({ activeSection, onSelect, vertical = false }) {
  return (
    <nav
      className={vertical ? 'grid gap-1' : 'flex min-w-max gap-1 px-4 py-2'}
      aria-label="Admin sections"
    >
      {SECTIONS.map(([key, label, Icon]) => {
        const active = activeSection === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(key)}
            aria-pressed={active}
            className={vertical
              ? cn(
                'group flex h-10 items-center gap-3 rounded-lg px-3 text-left text-xs font-medium transition-colors',
                active ? 'bg-red-400/[0.09] text-red-200' : 'text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200',
              )
              : cn(
                'flex h-9 items-center gap-2 rounded-lg border px-3 text-[11px] font-medium transition-colors',
                active ? 'border-white/[0.1] bg-white/[0.07] text-white' : 'border-transparent text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200',
              )}
          >
            <Icon className={cn(
              'size-4 shrink-0',
              active ? 'text-red-300' : 'text-zinc-600 group-hover:text-zinc-300',
            )} aria-hidden="true" />
            {label}
            {vertical && active && <span className="ml-auto size-1.5 rounded-full bg-red-300" />}
          </button>
        );
      })}
    </nav>
  );
}

export default function AdminPage() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [section, setSection] = useState('overview');
  const activeSection = SECTIONS.find(([key]) => key === section);

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-background"><p className="font-mono text-xs uppercase tracking-[0.24em] text-zinc-500">Verifying session<span className="ml-1 inline-block animate-blink">▊</span></p></main>;
  }
  if (!user) return <Navigate to="/login" replace state={{ from: '/admin' }} />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;

  const onLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      window.alert(error.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090d] text-zinc-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-white/[0.07] bg-[#090c11] xl:flex">
        <Link to="/" className="flex h-[76px] items-center gap-3 border-b border-white/[0.06] px-5">
          <span className="grid size-10 place-items-center rounded-xl border border-red-400/20 bg-red-400/[0.08] text-red-300">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-display text-base font-semibold tracking-[0.12em] text-white">AEGIS</span>
            <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-600">Academy operations</span>
          </span>
        </Link>

        <div className="mx-4 mt-5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-zinc-500">Workspace</span>
            <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xs font-medium text-zinc-200">Administration</p>
          <p className="mt-1 text-[10px] text-zinc-600">Content · enquiries · accounts</p>
        </div>

        <div className="px-4 pt-7">
          <p className="mb-2 px-3 font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-zinc-600">Workspace</p>
          <SectionNavigation activeSection={section} onSelect={setSection} vertical />
        </div>

        <div className="mt-auto border-t border-white/[0.06] p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.04] font-mono text-xs font-semibold text-zinc-300" aria-hidden="true">
              {user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium text-zinc-200">{user.name}</span>
              <span className="mt-0.5 block truncate text-[10px] text-zinc-600">Administrator</span>
            </span>
            <ShieldCheck className="size-4 text-emerald-400" aria-label="Administrator role" />
          </div>
        </div>
      </aside>

      <div className="min-w-0 xl:pl-[248px]">
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#090c11]/95 backdrop-blur-xl">
          <div className="flex h-[68px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <Link to="/" className="grid size-9 shrink-0 place-items-center rounded-lg border border-red-400/20 bg-red-400/[0.08] text-red-300 xl:hidden" aria-label="Aegis Academy home">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </Link>
              <div className="min-w-0">
                <p className="hidden font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-600 xl:block">Aegis Academy / Administration</p>
                <p className="truncate text-sm font-semibold text-zinc-100">{activeSection?.[1] || 'Overview'}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden max-w-36 truncate text-xs text-zinc-500 md:block">{user.name}</span>
              <Button asChild variant="ghost" size="sm" className="h-9 text-zinc-400 hover:text-white">
                <Link to="/"><ArrowLeft /> <span className="hidden sm:inline">View site</span></Link>
              </Button>
              <Button variant="outline" size="sm" className="h-9 border-white/[0.1] bg-white/[0.02] text-zinc-300" onClick={onLogout}>
                <LogOut /><span className="hidden sm:inline">Sign out</span>
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto border-t border-white/[0.04] xl:hidden">
            <SectionNavigation activeSection={section} onSelect={setSection} />
          </div>
        </header>

        <main className="mx-auto max-w-[1680px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {section === 'overview' && <OverviewSection onNavigate={setSection} />}
          {section === 'courses' && <CoursesSection />}
          {section === 'services' && <ServicesSection />}
          {section === 'articles' && <ArticlesSection />}
          {section === 'enrolments' && <EnrollmentsSection />}
          {section === 'leads' && <LeadsSection />}
          {section === 'users' && <UsersSection />}
          {section === 'settings' && <SettingsSection />}
        </main>
      </div>
    </div>
  );
}
