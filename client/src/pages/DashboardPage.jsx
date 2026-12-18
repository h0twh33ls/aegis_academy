import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Bookmark, CalendarDays, GraduationCap, LayoutDashboard, LogOut, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchMyEnrollments } from '../lib/api.js';
import { loadBookmarks, formatDate } from '../components/Research.jsx';
import { Button } from '../components/ui/button.jsx';
import { Reveal } from '../components/motion.jsx';
import Skeleton from '../components/ui/skeleton.jsx';

export default function DashboardPage() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState([]);
  const [state, setState] = useState({ loading: true, error: '' });

  useEffect(() => {
    if (loading || !user) return undefined;
    let alive = true;
    fetchMyEnrollments()
      .then(({ data }) => { if (alive) { setEnrollments(data); setState({ loading: false, error: '' }); } })
      .catch(() => { if (alive) setState({ loading: false, error: 'Could not load your enrolments. Is the API running?' }); });
    return () => { alive = false; };
  }, [user, loading]);

  if (loading) {
    return <main className="container min-h-[50vh] pb-28 pt-40" aria-busy="true"><Skeleton className="mx-auto h-8 max-w-sm" /></main>;
  }
  if (!user) return <Navigate to="/login" replace state={{ from: '/dashboard' }} />;

  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const savedCount = loadBookmarks().length;

  const onLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      window.alert(error.message);
    }
  };

  return (
    <main className="relative pb-28 pt-36 md:pt-44">
      <div className="container">
        <Reveal>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.3em] text-primary">Operator dashboard</p>
          <div className="mt-6 flex flex-wrap items-center gap-5 border border-zinc-800 bg-zinc-950 p-7">
            <span className="clip-btn grid size-16 shrink-0 place-items-center bg-primary font-display text-2xl font-bold text-white shadow-[0_0_28px_-6px_hsl(var(--primary))]" aria-hidden="true">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-3xl font-bold uppercase tracking-tight text-white">{user.name}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
                <span className="flex items-center gap-1.5"><Mail className="size-3.5 text-red-500" /> {user.email}</span>
                {user.createdAt && <span className="flex items-center gap-1.5"><CalendarDays className="size-3.5 text-red-500" /> Member since {formatDate(String(user.createdAt).slice(0, 10))}</span>}
              </p>
            </div>
            <span className="flex items-center gap-2 border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
              <ShieldCheck className="size-4" /> Account active
            </span>
            {user.role === 'admin' && (
              <Button asChild><Link to="/admin"><LayoutDashboard /> Admin panel</Link></Button>
            )}
            <Button variant="outline" onClick={onLogout}><LogOut /> Log out</Button>
          </div>
        </Reveal>

        <div className="mt-6 grid gap-px border border-zinc-800 bg-zinc-800 sm:grid-cols-2">
          {[
            ['My enrolments', state.loading ? '…' : enrollments.length],
            ['Saved articles', savedCount],
          ].map(([label, value]) => (
            <div key={label} className="bg-zinc-950 px-6 py-6 text-center">
              <p className="font-display text-3xl font-bold text-white">{value}</p>
              <p className="mt-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">{label}</p>
            </div>
          ))}
        </div>

        <Reveal delay={0.08} className="mt-10">
          <h2 className="flex items-center gap-3 font-display text-xl font-bold uppercase text-white">
            <GraduationCap className="size-6 text-red-500" /> My Academy enrolments
          </h2>
          {state.error && <p className="mt-4 border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200" role="alert">{state.error}</p>}
          {state.loading ? (
            <div className="mt-5 grid gap-2" aria-label="Loading enrolments" aria-busy="true">
              {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-20" />)}
            </div>
          ) : enrollments.length === 0 ? (
            <div className="mt-5 border border-dashed border-zinc-800 p-8 text-center">
              <p className="text-zinc-400">No account-linked enrolments yet. Reservations made while signed in with this account appear here.</p>
              <Button asChild className="mt-5"><Link to="/#academy">Browse Academy courses <ArrowRight /></Link></Button>
            </div>
          ) : (
            <ul className="mt-5 grid gap-px border border-zinc-800 bg-zinc-800">
              {enrollments.map((e) => (
                <li key={e.ref} className="flex flex-wrap items-center gap-x-6 gap-y-2 bg-zinc-950 px-6 py-5">
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-bold text-white">{e.courseTitle}</p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">{e.cohort || 'Standard cohort'}</p>
                  </div>
                  <span className="font-mono text-xs text-zinc-400">{formatDate(String(e.createdAt).slice(0, 10))}</span>
                  <span className="border border-zinc-700 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-300">{e.ref}</span>
                </li>
              ))}
            </ul>
          )}
        </Reveal>

        <Reveal delay={0.12} className="mt-12 grid gap-px border border-zinc-800 bg-zinc-800 sm:grid-cols-3">
          {[
            ['Academy courses', 'Reserve a seat in the next cohort', '/#academy'],
            ['Articles & research', 'Intrusion anatomy and detection notes', '/research'],
            ['Book a VAPT', 'Scope an engagement with an operator', '/#contact'],
          ].map(([title, text, href]) => (
            <Link key={title} to={href} className="group bg-zinc-950 p-6 transition-colors hover:bg-zinc-900/60">
              <h3 className="flex items-center justify-between font-display font-bold uppercase text-white">
                {title} <ArrowRight className="size-4 text-red-500 transition-transform group-hover:translate-x-1" />
              </h3>
              <p className="mt-2 flex items-center gap-2 text-sm text-zinc-500">
                {title.startsWith('Articles') && <Bookmark className="size-3.5 shrink-0" />} {text}
              </p>
            </Link>
          ))}
        </Reveal>
      </div>
    </main>
  );
}
