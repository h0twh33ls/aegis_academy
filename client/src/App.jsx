import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { AuthProvider } from './context/AuthContext.jsx';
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
        <Routes>
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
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
        <Route path="/dashboard" element={<DashboardPage />} />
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
