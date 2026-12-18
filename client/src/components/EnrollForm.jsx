import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { submitEnrollment } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from './ui/button.jsx';
import { FieldError, Input, Label, NativeSelect } from './ui/form-controls.jsx';

const COHORTS = ['Next cohort — seats open', 'Weekend cohort', 'Weekday evening cohort', 'Corporate / team cohort'];

/** Seat-reservation form used on the course detail page sidebar. */
export default function EnrollForm({ course }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '', email: user?.email || '', phone: '', cohort: COHORTS[0],
  });
  const [state, setState] = useState({ status: 'idle', error: '', ref: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Pre-fill once the auth session resolves (token validation is async).
  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        name: f.name || user.name || '',
        email: f.email || user.email || '',
      }));
    }
  }, [user]);

  async function handleSubmit(e) {
    e.preventDefault();
    setState({ status: 'busy', error: '', ref: '' });
    try {
      const { ref } = await submitEnrollment({ courseSlug: course.slug, ...form });
      setState({ status: 'done', error: '', fields: {}, ref });
    } catch (err) {
      setState({
        status: 'error',
        error: err.message === 'Failed to fetch'
          ? 'Could not reach the server. Is the API running on port 4000?'
          : err.message || 'Could not submit. Please try again.',
        fields: err.fields || {},
        ref: '',
      });
    }
  }

  if (state.status === 'done') {
    return (
      <div className="border border-emerald-500/40 bg-emerald-500/10 p-5" role="status">
        <CheckCircle2 className="size-7 text-emerald-400" />
        <p className="mt-3 font-display text-lg font-bold uppercase text-white">Seat reserved</p>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Reference <code className="font-mono text-emerald-300">{state.ref}</code>. Admissions emails your
          onboarding pack within one business day. Reservations submitted while signed in with this account appear under <span className="text-white">Dashboard → My enrolments</span>.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      {user && <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-400">Enrolling as {user.email} — details pre-filled</p>}
      <div className="grid gap-2">
        <Label htmlFor="ce-name">Full name</Label>
        <Input id="ce-name" required value={form.name} onChange={set('name')} placeholder="Ada Lovelace" autoComplete="name" aria-invalid={Boolean(state.fields?.name)} aria-describedby="ce-name-error" />
        <FieldError id="ce-name-error">{state.fields?.name}</FieldError>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="ce-email">Email</Label>
        <Input id="ce-email" required type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" aria-invalid={Boolean(state.fields?.email)} aria-describedby="ce-email-error" />
        <FieldError id="ce-email-error">{state.fields?.email}</FieldError>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="ce-phone">Phone <span className="normal-case text-zinc-600">(optional)</span></Label>
        <Input id="ce-phone" value={form.phone} onChange={set('phone')} placeholder="+91 …" autoComplete="tel" aria-invalid={Boolean(state.fields?.phone)} aria-describedby="ce-phone-error" />
        <FieldError id="ce-phone-error">{state.fields?.phone}</FieldError>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="ce-cohort">Cohort</Label>
        <NativeSelect id="ce-cohort" value={form.cohort} onChange={set('cohort')} aria-invalid={Boolean(state.fields?.cohort)} aria-describedby="ce-cohort-error">
          {COHORTS.map((c) => <option key={c}>{c}</option>)}
        </NativeSelect>
        <FieldError id="ce-cohort-error">{state.fields?.cohort}</FieldError>
      </div>
      {state.status === 'error' && <p className="border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-sm text-red-200" role="alert">{state.error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={state.status === 'busy'}>
        {state.status === 'busy' ? 'Reserving…' : 'Reserve my seat'}
      </Button>
      <p className="text-center font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-600">No payment now · EMI plans available</p>
    </form>
  );
}
