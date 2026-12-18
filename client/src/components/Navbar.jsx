import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Crosshair, LayoutDashboard, LogIn, LogOut, Menu, ShieldCheck, UserPlus, X, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchSettings } from '../lib/api.js';
import { Button } from './ui/button.jsx';
import { cn } from '../lib/utils.js';

const LINKS = [
  ['Operations', '/#services'],
  ['Academy', '/#academy'],
  ['Research', '/research'],
  ['Kill Chain', '/#killchain'],
  ['Range', '/#labs'],
  ['Pricing', '/#pricing'],
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchSettings().then((s) => { if (s.announcement) setAnnouncement(s.announcement); });
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const onLogout = async () => {
    try {
      await logout();
      setOpen(false);
      navigate('/');
    } catch (error) {
      window.alert(error.message);
    }
  };

  const initials = user?.name?.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <header className={cn('fixed inset-x-0 top-0 z-50 transition-all duration-300', scrolled ? 'border-b border-zinc-800 bg-black/85 backdrop-blur-xl' : 'border-b border-transparent bg-gradient-to-b from-black/70 to-transparent')}>
      <div className="hidden border-b border-zinc-800/80 bg-black/60 md:block">
        <div className="container flex h-8 items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-500">
          <span className="flex items-center gap-2">
            <span className="size-1.5 bg-primary shadow-[0_0_10px_hsl(var(--primary))] animate-pulse-dot" aria-hidden="true" />
            System online · Threat level: <span className="text-red-400">Elevated</span>
          </span>
          <span className="hidden lg:block">{announcement || 'SOC-monitored range · Authorised testing only'}</span>
          <span className="text-zinc-400">28.61°N / 77.20°E — HQ</span>
        </div>
      </div>

      <div className="container flex h-16 items-center justify-between gap-4">
        <Link to="/" className="group flex items-center gap-3" aria-label="Aegis — home">
          <span className="clip-btn grid size-10 place-items-center bg-primary text-white shadow-[0_0_24px_-4px_hsl(var(--primary))] transition-transform group-hover:rotate-90 duration-500">
            <Crosshair className="size-5" strokeWidth={2.4} />
          </span>
          <span className="leading-none">
            <span className="block font-impact text-[22px] tracking-[0.18em] text-white">AEGIS</span>
            <span className="block font-mono text-[8.5px] font-bold uppercase tracking-[0.32em] text-zinc-500">Red Team Institute</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          {LINKS.map(([label, href]) => (
            <Link key={href} to={href} className="group relative font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-zinc-400 transition-colors hover:text-white">
              {label}
              <span className="absolute -bottom-1.5 left-0 h-px w-0 bg-primary transition-all duration-300 group-hover:w-full" aria-hidden="true" />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {loading ? (
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-600 md:block">Verifying session…</span>
          ) : user ? (
            <>
              <span className="hidden items-center gap-2.5 md:flex">
                <span className="clip-btn grid size-9 place-items-center bg-primary font-display text-xs font-bold text-white" aria-hidden="true">{initials}</span>
                <span className="max-w-[130px] truncate font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-300">{user.name}</span>
              </span>
              <Button asChild variant="ghost" size="sm" className="hidden text-zinc-300 hover:text-white sm:inline-flex">
                <Link to="/dashboard"><LayoutDashboard /> Dashboard</Link>
              </Button>
              {user.role === 'admin' && (
                <Button asChild variant="ghost" size="sm" className="hidden text-red-300 hover:text-red-200 sm:inline-flex">
                  <Link to="/admin"><ShieldCheck /> Admin</Link>
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={onLogout} aria-label="Log out">
                <LogOut className="sm:mr-1" /> <span className="hidden sm:inline">Logout</span>
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden text-zinc-300 hover:text-white sm:inline-flex">
                <Link to="/login"><LogIn /> Login</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/register"><UserPlus /> Register</Link>
              </Button>
            </>
          )}
          <button className="grid size-10 place-items-center border border-zinc-800 text-zinc-200 lg:hidden" onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-zinc-800 bg-black/95 backdrop-blur-xl lg:hidden"
            aria-label="Mobile"
          >
            <div className="container grid gap-1 py-4">
              {LINKS.map(([label, href], i) => (
                <motion.span
                  key={href}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Link
                    to={href}
                    onClick={() => setOpen(false)}
                    className="block border-l-2 border-transparent px-3 py-3 font-mono text-sm font-bold uppercase tracking-[0.2em] text-zinc-300 transition-colors hover:border-primary hover:text-white"
                  >
                    <span className="mr-3 text-primary">0{i + 1}</span>{label}
                  </Link>
                </motion.span>
              ))}
              {!user && !loading && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button asChild variant="outline"><Link to="/login" onClick={() => setOpen(false)}><LogIn /> Login</Link></Button>
                  <Button asChild><Link to="/register" onClick={() => setOpen(false)}><UserPlus /> Register</Link></Button>
                </div>
              )}
              {user && (
                <Button asChild variant="outline" className="mt-3"><Link to="/dashboard" onClick={() => setOpen(false)}><LayoutDashboard /> My dashboard</Link></Button>
              )}
              <Button asChild className="mt-2 w-full"><Link to="/#contact" onClick={() => setOpen(false)}><Zap /> Book a VAPT</Link></Button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
