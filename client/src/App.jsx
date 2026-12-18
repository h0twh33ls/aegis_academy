import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import FloatingTerminal from './components/FloatingTerminal.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import { AlertOverlay, CursorFX, FloatingDock } from './components/Effects.jsx';
import BootLoader from './components/BootLoader.jsx';
import HomePage from './pages/HomePage.jsx';
import ArticlesPage from './pages/ArticlesPage.jsx';
import ArticlePage from './pages/ArticlePage.jsx';
import CoursePage from './pages/CoursePage.jsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.4 });
  return (
    <motion.div
      className="fixed inset-x-0 top-0 z-[90] h-[3px] origin-left bg-gradient-to-r from-primary via-red-400 to-primary"
      style={{ scaleX }}
      aria-hidden="true"
    />
  );
}

function RouteMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    const metaByRoute = [
      { match: (path) => path === '/', title: 'Aegis Academy | Cybersecurity Training & Security Testing', description: 'Authorised security testing, red-team operations and practical cybersecurity training from Aegis Academy.' },
      { match: (path) => path === '/research', title: 'Security Research | Aegis Academy', description: 'Technical research briefs on intrusion paths, defensive engineering and security operations.' },
      { match: (path) => path.startsWith('/articles/'), title: 'Research Brief | Aegis Academy', description: 'Aegis research on practical cybersecurity, threat analysis and defence.' },
      { match: (path) => path.startsWith('/courses/'), title: 'Cybersecurity Programme | Aegis Academy', description: 'Programme outline, curriculum and enrolment information from Aegis Academy.' },
      { match: (path) => path === '/login', title: 'Operator Login | Aegis Academy', description: 'Sign in to your Aegis Academy operator account.', robots: 'noindex, nofollow' },
      { match: (path) => path === '/register', title: 'Create an Account | Aegis Academy', description: 'Create an account to manage your Aegis Academy enrolments.', robots: 'noindex, nofollow' },
      { match: (path) => path === '/dashboard', title: 'Operator Dashboard | Aegis Academy', description: 'Manage your Aegis Academy enrolments and account.', robots: 'noindex, nofollow' },
      { match: (path) => path.startsWith('/admin'), title: 'Administration | Aegis Academy', description: 'Aegis Academy administration console.', robots: 'noindex, nofollow' },
    ];
    const meta = metaByRoute.find((entry) => entry.match(pathname)) || metaByRoute[0];
    document.title = meta.title;

    const setMeta = (selector, attributes, content) => {
      let element = document.head.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', { name: 'description' }, meta.description);
    setMeta('meta[property="og:title"]', { property: 'og:title' }, meta.title);
    setMeta('meta[property="og:description"]', { property: 'og:description' }, meta.description);
    setMeta('meta[name="robots"]', { name: 'robots' }, meta.robots || 'index, follow');
  }, [pathname]);

  return null;
}

function Shell() {
  const [booted, setBooted] = useState(false);
  const finishBoot = useCallback(() => setBooted(true), []);
  const lenisRef = useRef(null);
  const location = useLocation();
  const isAdminArea = location.pathname.startsWith('/admin');

  // The admin console is a standalone, minimal surface — no site chrome.
  useEffect(() => {
    if (isAdminArea) setBooted(true);
  }, [isAdminArea]);

  // Lock scroll behind the boot-sequence loader.
  useEffect(() => {
    const root = document.documentElement;
    const prev = root.style.overflow;
    if (!booted) root.style.overflow = 'hidden';
    else root.style.overflow = prev || '';
    return () => { root.style.overflow = prev || ''; };
  }, [booted]);

  // Lenis smooth scrolling + same-page anchor routing (site only, not /admin).
  useEffect(() => {
    if (isAdminArea) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenisRef.current = lenis;
    let rafId;
    const raf = (time) => { lenis.raf(time); rafId = requestAnimationFrame(raf); };
    rafId = requestAnimationFrame(raf);

    const onClick = (e) => {
      const anchor = e.target.closest?.('a[href^="#"]');
      if (!anchor) return;
      if (anchor.closest('[data-lenis-prevent], [data-scrollable], [role="dialog"]')) return;
      const id = anchor.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: id === '#top' ? 0 : -90, duration: 1.4 });
    };
    document.addEventListener('click', onClick);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('click', onClick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isAdminArea]);

  // Route changes: jump to top, or to the hashed section once boot finishes.
  useEffect(() => {
    if (!booted) return;
    const { hash, pathname } = location;
    const timer = setTimeout(() => {
      if (hash) {
        const el = document.querySelector(hash);
        if (el) {
          if (lenisRef.current) lenisRef.current.scrollTo(el, { offset: hash === '#top' ? 0 : -90, duration: 1.2 });
          else el.scrollIntoView();
          return;
        }
      }
      if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true });
      else window.scrollTo(0, 0);
      void pathname;
    }, 60);
    return () => clearTimeout(timer);
  }, [location, booted]);

  if (isAdminArea) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <RouteMetadata />
        <Routes>
          <Route path="/admin" element={<ProtectedRoute role="admin"><AdminPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <RouteMetadata />
      <ScrollProgress />
      <CursorFX />
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/research" element={<ArticlesPage />} />
        <Route path="/articles/:slug" element={<ArticlePage />} />
        <Route path="/courses/:slug" element={<CoursePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
      <FloatingDock />
      <FloatingTerminal />
      <CommandPalette />
      <AlertOverlay />
      <AnimatePresence>
        {!booted && <BootLoader onComplete={finishBoot} />}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </BrowserRouter>
  );
}
