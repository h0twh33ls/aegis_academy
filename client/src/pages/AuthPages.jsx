import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Crosshair, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/ui/button.jsx';
import { FieldError, Input, Label } from '../components/ui/form-controls.jsx';
import { Reveal } from '../components/motion.jsx';
import { cn } from '../lib/utils.js';

const PERKS = [
  'Enrolment history and cohort scheduling',
  'Reserved seats tracked in your dashboard',
  'Priority access to red-team career cohorts',
];

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <main className="relative overflow-hidden pb-28 pt-32 md:pt-40">
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,black,transparent)]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(760px_400px_at_15%_10%,rgba(225,6,0,0.09),transparent_60%)]" aria-hidden="true" />
      <div className="container relative grid items-start gap-12 lg:grid-cols-2">
        <Reveal className="hidden lg:block">
          <p className="flex items-center gap-3 font-mono text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
            <span className="inline-block size-2 bg-primary shadow-[0_0_12px_hsl(var(--primary))]" aria-hidden="true" />
            Operator access
          </p>
          <h1 className="mt-6 font-impact text-6xl uppercase leading-[0.95] tracking-wide text-white">
            Restricted<br /><span className="text-outline-red">range</span><br />entry.
          </h1>
          <p className="mt-6 max-w-md text-zinc-400">
            One Aegis account for the Academy, the range and your research library.
            VAPT clients get a separate consultant-managed channel — this login is for operators and students.
          </p>
          <ul className="mt-8 grid gap-3.5">
            {PERKS.map((p) => (
              <li key={p} className="flex items-center gap-3 text-sm text-zinc-300">
                <span className="clip-btn grid size-7 shrink-0 place-items-center bg-primary/15 text-red-400"><Check className="size-4" strokeWidth={3} /></span> {p}
              </li>
            ))}
          </ul>
          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-zinc-900 pt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
            <span><strong className="block font-display text-xl normal-case tracking-normal text-white">Course</strong> catalogue</span>
            <span><strong className="block font-display text-xl normal-case tracking-normal text-white">Cohort</strong> enrolments</span>
            <span><strong className="block font-display text-xl normal-case tracking-normal text-white">Secure</strong> sessions</span>
          </div>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="hud-corner border border-zinc-800 bg-black/85 p-7 backdrop-blur md:p-9">
            <div className="mb-7 flex items-center gap-3">
              <span className="clip-btn grid size-10 place-items-center bg-primary text-white"><Crosshair className="size-5" strokeWidth={2.4} /></span>
              <div>
                <h2 className="font-display text-xl font-bold uppercase tracking-tight text-white">{title}</h2>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">{subtitle}</p>
              </div>
            </div>
            {children}
            <div className="mt-7 border-t border-zinc-900 pt-5 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
              {footer}
            </div>
          </div>
        </Reveal>
      </div>
    </main>
  );
}

function PasswordField({ id, label, value, onChange, autoComplete, placeholder, error }) {
  const [show, setShow] = useState(false);
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="pr-11"
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-error`}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition-colors hover:text-white"
        >
          {show ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
        </button>
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

function strengthOf(pw) {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
}

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [state, setState] = useState({ busy: false, error: '', fields: {} });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (!loading && user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: '', fields: {} });
    try {
      const u = await login(form.email.trim(), form.password);
      navigate(u?.role === 'admin' ? '/admin' : (location.state?.from || '/dashboard'), { replace: true });
    } catch (err) {
      setState({ busy: false, error: err.message === 'Failed to fetch' ? 'Could not reach the server. Is the API running on port 4000?' : err.message, fields: err.fields || {} });
    }
  };

  return (
    <AuthShell
      title="Operator login"
      subtitle="Session · Encrypted channel"
      footer={<>No account yet? <Link to="/register" className="font-bold text-red-400 hover:text-red-300">Register as operator</Link></>}
    >
      <form onSubmit={submit} className="grid gap-5">
        <div className="grid gap-2">
          <Label htmlFor="login-email">Email</Label>
          <Input id="login-email" required type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" aria-invalid={Boolean(state.fields.email)} aria-describedby="login-email-error" />
          <FieldError id="login-email-error">{state.fields.email}</FieldError>
        </div>
        <PasswordField id="login-password" label="Password" value={form.password} onChange={set('password')} autoComplete="current-password" placeholder="••••••••" error={state.fields.password} />
        {state.error && <p className="border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200" role="alert">{state.error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={state.busy}>
          <KeyRound /> {state.busy ? 'Authenticating…' : 'Authenticate'}
        </Button>
        <p className="flex items-center justify-center gap-2 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-600">
          <ShieldCheck className="size-3.5 text-emerald-400" /> Passwords hashed with scrypt · server-side sessions
        </p>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [state, setState] = useState({ busy: false, error: '', fields: {} });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const strength = strengthOf(form.password);

  if (!loading && user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setState({ busy: false, error: 'Passwords do not match.', fields: {} });
      return;
    }
    setState({ busy: true, error: '', fields: {} });
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setState({ busy: false, error: err.message === 'Failed to fetch' ? 'Could not reach the server. Is the API running on port 4000?' : err.message, fields: err.fields || {} });
    }
  };

  return (
    <AuthShell
      title="Register operator"
      subtitle="Create your Aegis account"
      footer={<>Already registered? <Link to="/login" className="font-bold text-red-400 hover:text-red-300">Log in</Link></>}
    >
      <form onSubmit={submit} className="grid gap-5">
        <div className="grid gap-2">
          <Label htmlFor="reg-name">Full name</Label>
          <Input id="reg-name" required value={form.name} onChange={set('name')} placeholder="Ada Lovelace" autoComplete="name" aria-invalid={Boolean(state.fields.name)} aria-describedby="reg-name-error" />
          <FieldError id="reg-name-error">{state.fields.name}</FieldError>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="reg-email">Email</Label>
          <Input id="reg-email" required type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" aria-invalid={Boolean(state.fields.email)} aria-describedby="reg-email-error" />
          <FieldError id="reg-email-error">{state.fields.email}</FieldError>
        </div>
        <PasswordField id="reg-password" label="Password (min. 8 characters)" value={form.password} onChange={set('password')} autoComplete="new-password" placeholder="Create a strong password" error={state.fields.password} />
        <div aria-hidden="true">
          <div className="flex gap-1.5">
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={cn('h-1.5 flex-1 -skew-x-12 transition-colors', i <= strength ? (strength <= 1 ? 'bg-red-700' : strength === 2 ? 'bg-amber-400' : 'bg-emerald-400') : 'bg-zinc-800')} />
            ))}
          </div>
          <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-zinc-600">
            Strength: {['—', 'Weak', 'Fair', 'Strong', 'Excellent'][strength]}
          </p>
        </div>
        <PasswordField id="reg-confirm" label="Confirm password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" placeholder="Repeat password" />
        {state.error && <p className="border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200" role="alert">{state.error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={state.busy}>
          {state.busy ? 'Creating account…' : <><span>Create account</span><ArrowRight /></>}
        </Button>
        <p className="text-center font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-600">
          By registering you agree to authorised-testing-only use of the range.
        </p>
      </form>
    </AuthShell>
  );
}
