import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, FileKey2, Timer, UserCheck } from 'lucide-react';
import { fetchSettings, submitLead } from '../lib/api.js';
import { Button } from './ui/button.jsx';
import { FieldError, Input, Label, NativeSelect, Textarea } from './ui/form-controls.jsx';
import { Reveal, SectionTag } from './motion.jsx';
import { leadInterestOptions as INTERESTS } from '../data/catalog.js';

const EMPTY = { name: '', email: '', company: '', interest: 'vapt', message: '' };

const ASSURANCES = [
  { icon: Timer, text: 'Consultant replies within 1 business day' },
  { icon: FileKey2, text: 'NDA signed before any scoping detail' },
  { icon: UserCheck, text: 'Fixed-scope quote — no open-ended meters' },
  { icon: CheckCircle2, text: 'Stored in our Postgres-backed CRM' },
];

export default function Contact() {
  const [form, setForm] = useState(EMPTY);
  const [contactEmail, setContactEmail] = useState('');
  const [state, setState] = useState({ status: 'idle', error: '', fields: {}, ref: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    fetchSettings().then((s) => { if (s.contactEmail) setContactEmail(s.contactEmail); });
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setState({ status: 'busy', error: '', ref: '' });
    try {
      const { ref } = await submitLead(form);
      setState({ status: 'done', error: '', fields: {}, ref });
      setForm(EMPTY);
    } catch (err) {
      setState({
        status: 'error',
        error: err.message === 'Failed to fetch'
          ? 'Could not reach the server. Start the API (npm run dev) and try again.'
          : err.message || 'Something went wrong. Please try again.',
        fields: err.fields || {},
        ref: '',
      });
    }
  }

  return (
    <section id="contact" className="relative scroll-mt-28 overflow-hidden py-24 md:py-32">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(800px_420px_at_15%_20%,rgba(225,6,0,0.12),transparent_60%)]" aria-hidden="true" />
      <div className="container relative grid items-start gap-14 lg:grid-cols-[1fr_1.05fr]">
        <Reveal>
          <SectionTag index="10">Open a channel</SectionTag>
          <h2 className="font-impact text-5xl uppercase leading-[0.98] tracking-wide text-white md:text-7xl">
            Ready to<br /><span className="text-outline-red">get hacked</span><br /><span className="text-primary">— legally?</span>
          </h2>
          <p className="mt-6 max-w-md text-zinc-400">
            Tell us what you&apos;re protecting — or what you want to become. No sales scripts: an operator
            replies with honest next steps and indicative pricing.
          </p>
          <ul className="mt-8 grid gap-4">
            {ASSURANCES.map((a) => (
              <li key={a.text} className="flex items-center gap-3 text-sm text-zinc-300">
                <span className="clip-btn grid size-9 shrink-0 place-items-center border border-zinc-800 bg-zinc-950 text-red-400"><a.icon className="size-4" strokeWidth={2} /></span>
                {a.text}
              </li>
            ))}
          </ul>
          {contactEmail && (
            <div className="mt-9 border-l-2 border-primary bg-zinc-950/70 py-4 pl-5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-zinc-500">Direct channel</p>
              <a href={`mailto:${contactEmail}`} className="mt-1 block font-display text-lg font-bold text-white hover:text-red-400">{contactEmail}</a>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-600">Admissions &amp; operations · Mon–Sat · 09:00–19:00 IST</p>
            </div>
          )}
        </Reveal>

        <Reveal delay={0.1}>
          <form onSubmit={handleSubmit} className="hud-corner border border-zinc-800 bg-zinc-950/90 p-7 md:p-9">
            <p className="mb-7 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-zinc-500">
              <span>Transmission form</span><span className="text-red-500">AES · TLS 1.3</span>
            </p>
            {state.status === 'done' ? (
              <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="border border-emerald-500/40 bg-emerald-500/10 p-6" role="status">
                <CheckCircle2 className="size-8 text-emerald-400" />
                <p className="mt-4 font-display text-xl font-bold uppercase text-white">Transmission received</p>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                  Reference <code className="font-mono text-emerald-300">{state.ref}</code>. Confirmation is in your inbox;
                  an Aegis consultant follows up within one business day.
                </p>
                <Button type="button" variant="outline" className="mt-6" onClick={() => setState({ status: 'idle', error: '', fields: {}, ref: '' })}>
                  Send another transmission
                </Button>
              </motion.div>
            ) : (
              <div className="grid gap-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="grid gap-2"><Label htmlFor="c-name">Full name *</Label><Input id="c-name" required value={form.name} onChange={set('name')} placeholder="Your name" autoComplete="name" aria-invalid={Boolean(state.fields?.name)} aria-describedby="c-name-error" /><FieldError id="c-name-error">{state.fields?.name}</FieldError></div>
                  <div className="grid gap-2"><Label htmlFor="c-email">Email *</Label><Input id="c-email" required type="email" value={form.email} onChange={set('email')} placeholder="you@company.com" autoComplete="email" aria-invalid={Boolean(state.fields?.email)} aria-describedby="c-email-error" /><FieldError id="c-email-error">{state.fields?.email}</FieldError></div>
                </div>
                <div className="grid gap-2"><Label htmlFor="c-company">Company / institution <span className="normal-case text-zinc-600">(optional)</span></Label><Input id="c-company" value={form.company} onChange={set('company')} placeholder="Organisation name" autoComplete="organization" aria-invalid={Boolean(state.fields?.company)} aria-describedby="c-company-error" /><FieldError id="c-company-error">{state.fields?.company}</FieldError></div>
                <div className="grid gap-2"><Label htmlFor="c-interest">Mission type *</Label>
                  <NativeSelect id="c-interest" value={form.interest} onChange={set('interest')} aria-invalid={Boolean(state.fields?.interest)} aria-describedby="c-interest-error">
                    {INTERESTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </NativeSelect>
                  <FieldError id="c-interest-error">{state.fields?.interest}</FieldError>
                </div>
                <div className="grid gap-2"><Label htmlFor="c-message">Situation report</Label><Textarea id="c-message" rows={4} value={form.message} onChange={set('message')} placeholder="e.g. We need a VAPT before our SOC 2 audit next month. 3 web apps, 1 API…" aria-invalid={Boolean(state.fields?.message)} aria-describedby="c-message-error" /><FieldError id="c-message-error">{state.fields?.message}</FieldError></div>
                {state.status === 'error' && <p className="border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200" role="alert">{state.error}</p>}
                <Button type="submit" size="lg" className="w-full" disabled={state.status === 'busy'}>
                  {state.status === 'busy' ? 'Encrypting & sending…' : <><span>Transmit request</span><ArrowRight /></>}
                </Button>
                <p className="text-center font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-600">One reply. No spam. No data resale.</p>
              </div>
            )}
          </form>
        </Reveal>
      </div>
    </section>
  );
}
