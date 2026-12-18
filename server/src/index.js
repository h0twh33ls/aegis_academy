import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import {
  initDb, dbMode, getCourses, getCourseBySlug, getServices, createEnrollment, createLead, getStats,
  getArticles, getArticleBySlug, findUserByEmail, createUser, createSession, getSession,
  deleteSession, getEnrollmentsByEmail, getSettings, upsertSettings, updateUserPassword,
  listUsers, updateUserRole, deleteUser, countAdmins,
  createCourse, updateCourse, deleteCourse, createService, updateService, deleteService,
  createArticle, updateArticle, deleteArticle, listEnrollmentsAdmin, deleteEnrollment, updateEnrollment,
  listLeadsAdmin, updateLead, deleteLead, getOverview,
} from './db.js';
import { hashPassword, verifyPassword, hashToken, SESSION_TTL_MS } from './auth.js';
import {
  EMAIL_RE, cleanStr, reqString, optString, reqEnum, reqInt, optFloat, stringList,
  paragraphs, reqSlug, imageRef, validModules, validHeroStats, validPairs,
} from './validate.js';
import { articleCategories } from './seedData.js';

const app = express();
const PORT = process.env.PORT || 4000;
const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
// Only trust proxy headers (X-Forwarded-For/Proto) when actually behind
// Vercel's edge — locally they are client-controlled and must be ignored
// (prevents rate-limit / IP spoofing via forged proxy headers).
app.set('trust proxy', process.env.VERCEL === '1' ? 1 : false);

// ---- security headers ---------------------------------------------------------------
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '));
  if (isProd) {
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  }
  next();
});

// ---- CORS: explicit allow-list only (same-origin production needs none) ----------
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({
  credentials: true,
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    return cb(null, false);
  },
}));
app.use(express.json({ limit: '64kb' }));

// Minimal cookie parser (no dependency needed for two cookies).
app.use((req, _res, next) => {
  req.cookies = {};
  const header = req.headers.cookie;
  if (header) {
    for (const part of header.split(';')) {
      const eq = part.indexOf('=');
      if (eq < 1) continue;
      const key = part.slice(0, eq).trim();
      try { req.cookies[key] = decodeURIComponent(part.slice(eq + 1).trim()); } catch { req.cookies[key] = part.slice(eq + 1).trim(); }
    }
  }
  next();
});

// On Vercel (serverless) there is no long-lived process to run initDb() at boot,
// so initialise the schema/seed lazily on the first request of each cold start.
let dbReady = null;
function ensureDb() {
  if (!dbReady) dbReady = initDb().catch((err) => { dbReady = null; throw err; });
  return dbReady;
}
if (process.env.VERCEL === '1') {
  app.use(async (_req, _res, next) => {
    try { await ensureDb(); next(); } catch (err) { next(err); }
  });
}

// ---- rate limiting -------------------------------------------------------------------
// Note: in-memory store is per-instance on serverless; combined with Vercel's
// edge limits this is a pragmatic brute-force brake, not a distributed quota.
const rateMsg = { ok: false, error: 'Too many requests. Please wait a few minutes and try again.' };
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false, message: rateMsg });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { ok: false, error: 'Too many authentication attempts. Please try again in 15 minutes.' } });
const writeLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: rateMsg });
app.use('/api', apiLimiter);

// ---- health -------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'aegis-api', database: dbMode, uptimeSeconds: Math.round(process.uptime()) });
});

// ---- public catalogue ---------------------------------------------------------------
app.get('/api/services', async (_req, res, next) => {
  try { res.json({ ok: true, data: await getServices() }); } catch (err) { next(err); }
});

app.get('/api/services/:slug', async (req, res, next) => {
  try {
    const service = (await getServices()).find((s) => s.slug === req.params.slug);
    if (!service) return res.status(404).json({ ok: false, error: 'Service not found.' });
    res.json({ ok: true, data: service });
  } catch (err) { next(err); }
});

app.get('/api/courses', async (req, res, next) => {
  try {
    const data = await getCourses({
      track: cleanStr(req.query.track, 40),
      level: cleanStr(req.query.level, 40),
      search: cleanStr(req.query.search, 80),
    });
    res.json({ ok: true, count: data.length, data });
  } catch (err) { next(err); }
});

app.get('/api/courses/:slug', async (req, res, next) => {
  try {
    const course = await getCourseBySlug(req.params.slug);
    if (!course) return res.status(404).json({ ok: false, error: 'Course not found.' });
    res.json({ ok: true, data: course });
  } catch (err) { next(err); }
});

app.get('/api/articles', async (req, res, next) => {
  try {
    const data = await getArticles({
      category: cleanStr(req.query.category, 60),
      search: cleanStr(req.query.search, 80),
    });
    res.json({ ok: true, count: data.length, data });
  } catch (err) { next(err); }
});

app.get('/api/articles/:slug', async (req, res, next) => {
  try {
    const article = await getArticleBySlug(req.params.slug);
    if (!article) return res.status(404).json({ ok: false, error: 'Article not found.' });
    res.json({ ok: true, data: article });
  } catch (err) { next(err); }
});

app.get('/api/settings', async (_req, res, next) => {
  try { res.json({ ok: true, data: await getSettings() }); } catch (err) { next(err); }
});

// ---- public write (rate-limited) ----------------------------------------------------
app.post('/api/enrollments', writeLimiter, async (req, res, next) => {
  try {
    const courseSlug = reqSlug(req.body, 'courseSlug');
    const name = reqString(req.body, 'name', 80);
    const email = reqString(req.body, 'email', 120).toLowerCase();
    if (!EMAIL_RE.test(email)) return res.status(400).json({ ok: false, error: 'Invalid email address.' });
    const course = await getCourseBySlug(courseSlug);
    if (!course) return res.status(400).json({ ok: false, error: 'Invalid course.' });
    const { ref } = await createEnrollment({
      courseSlug, name, email,
      phone: optString(req.body, 'phone', 30),
      cohort: optString(req.body, 'cohort', 60),
    });
    res.status(201).json({ ok: true, ref, course: courseSlug });
  } catch (err) { next(err); }
});

app.post('/api/leads', writeLimiter, async (req, res, next) => {
  try {
    const name = reqString(req.body, 'name', 80);
    const email = reqString(req.body, 'email', 120).toLowerCase();
    if (!EMAIL_RE.test(email)) return res.status(400).json({ ok: false, error: 'Invalid email address.' });
    const interest = reqEnum(req.body, 'interest', [...INTERESTS]);
    const { ref } = await createLead({
      name, email,
      company: optString(req.body, 'company', 120),
      interest, message: optString(req.body, 'message', 1000),
    });
    res.status(201).json({ ok: true, ref });
  } catch (err) { next(err); }
});

// ---- helpers ------------------------------------------------------------------------
const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: isProd,
  path: '/',
  maxAge: SESSION_TTL_MS,
};

function setAuthCookies(res, token, csrfToken) {
  res.cookie('aegis_session', token, COOKIE_OPTS);
  res.cookie('aegis_csrf', csrfToken, { ...COOKIE_OPTS, httpOnly: false }); // readable by JS for headers
}

function clearAuthCookies(res) {
  res.clearCookie('aegis_session', { ...COOKIE_OPTS, maxAge: 0 });
  res.clearCookie('aegis_csrf', { ...COOKIE_OPTS, maxAge: 0 });
}

function getCsrfFromReq(req) {
  // Accept from header (preferred) or cookie fallback
  return req.get('x-csrf-token') || req.cookies?.aegis_csrf || '';
}

function requireCsrf(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const session = req.session;
  if (!session) return res.status(401).json({ ok: false, error: 'Session required for CSRF.' });
  const sent = getCsrfFromReq(req);
  const expected = session.csrfHash || '';
  if (!sent || !expected || hashToken(sent) !== expected) {
    return res.status(403).json({ ok: false, error: 'Invalid CSRF token.' });
  }
  next();
}

// Attach session from cookie (preferred) or Bearer fallback.
app.use(async (req, _res, next) => {
  try {
    const cookieToken = req.cookies?.aegis_session;
    const bearer = req.get('authorization')?.startsWith('Bearer ') ? req.get('authorization').slice(7) : null;
    const session = await getSession(cookieToken || bearer);
    req.session = session;
    req.user = session?.user ?? null;
  } catch {
    req.session = null;
    req.user = null;
  }
  next();
});

const INTERESTS = new Set(['vapt', 'red-team', 'ethical-hacking', 'cloud-security', 'soc-blue-team', 'compliance-audit', 'academy', 'other']);
const ARTICLE_CATEGORIES = articleCategories.filter((c) => c !== 'All');

// ---- auth routes (cookie session + CSRF) -------------------------------------------
app.post('/api/auth/register', authLimiter, async (req, res, next) => {
  try {
    const name = reqString(req.body, 'name', 80);
    const email = reqString(req.body, 'email', 120).toLowerCase();
    const password = String(req.body?.password ?? '');
    if (name.length < 2) return res.status(400).json({ ok: false, error: 'Please enter your full name.' });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ ok: false, error: 'Invalid email address.' });
    if (password.length < 8) return res.status(400).json({ ok: false, error: 'Password must be at least 8 characters.' });
    if (await findUserByEmail(email)) {
      return res.status(409).json({ ok: false, error: 'An account with this email already exists. Please log in.' });
    }
    const user = await createUser({ name, email, passwordHash: hashPassword(password) });
    const { token, csrfToken } = await createSession(user.id);
    setAuthCookies(res, token, csrfToken);
    res.status(201).json({ ok: true, user, csrfToken });
  } catch (err) { next(err); }
});

app.post('/api/auth/login', authLimiter, async (req, res, next) => {
  try {
    const email = reqString(req.body, 'email', 120).toLowerCase();
    const password = String(req.body?.password ?? '');
    const found = await findUserByEmail(email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Invalid email or password.' });
    }
    const { token, csrfToken } = await createSession(found.id);
    setAuthCookies(res, token, csrfToken);
    res.json({ ok: true, user: { id: found.id, name: found.name, email: found.email, role: found.role, mustChangePassword: found.mustChangePassword, createdAt: found.createdAt }, csrfToken });
  } catch (err) { next(err); }
});

app.post('/api/auth/logout', async (req, res, next) => {
  try {
    await deleteSession(req.cookies?.aegis_session);
    clearAuthCookies(res);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

app.get('/api/auth/me', async (req, res, next) => {
  try {
    const session = req.session;
    if (!session?.user) return res.status(401).json({ ok: false, error: 'Not authenticated.' });
    res.json({ ok: true, user: session.user, csrfToken: getCsrfFromReq(req) });
  } catch (err) { next(err); }
});

app.post('/api/auth/change-password', requireCsrf, async (req, res, next) => {
  try {
    if (!req.session?.user) return res.status(401).json({ ok: false, error: 'Not authenticated.' });
    const current = reqString(req.body, 'current', 128);
    const nextPass = reqString(req.body, 'next', 128);
    const confirm = reqString(req.body, 'confirm', 128);
    if (nextPass !== confirm) return res.status(400).json({ ok: false, error: 'New passwords do not match.' });
    if (nextPass.length < 8) return res.status(400).json({ ok: false, error: 'New password must be at least 8 characters.' });
    const found = await findUserByEmail(req.session.user.email);
    if (!found || !verifyPassword(current, found.passwordHash)) {
      return res.status(400).json({ ok: false, error: 'Current password is incorrect.' });
    }
    await updateUserPassword(found.id, hashPassword(nextPass));
    // Rotate session
    const oldToken = req.cookies?.aegis_session;
    await deleteSession(oldToken);
    const { token, csrfToken } = await createSession(found.id);
    setAuthCookies(res, token, csrfToken);
    res.json({ ok: true, csrfToken });
  } catch (err) { next(err); }
});

app.get('/api/me/enrollments', async (req, res, next) => {
  try {
    if (!req.session?.user) return res.status(401).json({ ok: false, error: 'Not authenticated.' });
    const data = await getEnrollmentsByEmail(req.session.user.email);
    res.json({ ok: true, count: data.length, data });
  } catch (err) { next(err); }
});

// ---- admin auth ---------------------------------------------------------------------
function requireAdmin(req, res, next) {
  if (!req.session?.user) return res.status(401).json({ ok: false, error: 'Not authenticated.' });
  if (req.session.user.role !== 'admin') return res.status(403).json({ ok: false, error: 'Admin access required.' });
  next();
}

// ---- admin: overview & settings -----------------------------------------------------
app.get('/api/admin/overview', requireAdmin, async (_req, res, next) => {
  try { res.json({ ok: true, data: await getOverview() }); } catch (err) { next(err); }
});

app.get('/api/admin/settings', requireAdmin, async (_req, res, next) => {
  try { res.json({ ok: true, data: await getSettings() }); } catch (err) { next(err); }
});

app.patch('/api/admin/settings', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const patch = {};
    if (req.body.contactEmail !== undefined) {
      const email = cleanStr(req.body.contactEmail, 120).toLowerCase();
      if (email && !EMAIL_RE.test(email)) throw new Error('"contactEmail" must be a valid email address.');
      patch.contactEmail = email;
    }
    if (req.body.announcement !== undefined) patch.announcement = cleanStr(req.body.announcement, 300);
    if (req.body.heroStats !== undefined) patch.heroStats = validHeroStats(req.body.heroStats);
    if (req.body.testimonials !== undefined) patch.testimonials = validPairs(req.body.testimonials, 'testimonials');
    if (req.body.faqs !== undefined) patch.faqs = validPairs(req.body.faqs, 'faqs');
    const merged = { ...(await getSettings()), ...patch };
    res.json({ ok: true, data: await upsertSettings(merged) });
  } catch (err) { next(err); }
});

// ---- admin: users -------------------------------------------------------------------
app.get('/api/admin/users', requireAdmin, async (_req, res, next) => {
  try { res.json({ ok: true, data: await listUsers() }); } catch (err) { next(err); }
});

app.post('/api/admin/users', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const name = reqString(req.body, 'name', 80);
    const email = reqString(req.body, 'email', 120).toLowerCase();
    const password = reqString(req.body, 'password', 128);
    const role = req.body.role ? reqEnum(req.body, 'role', ['user', 'admin']) : 'user';
    if (!EMAIL_RE.test(email)) return res.status(400).json({ ok: false, error: 'Invalid email address.' });
    if (password.length < 8) return res.status(400).json({ ok: false, error: 'Password must be at least 8 characters.' });
    if (await findUserByEmail(email)) {
      return res.status(409).json({ ok: false, error: 'A user with this email already exists.' });
    }
    const user = await createUser({ name, email, passwordHash: hashPassword(password), role });
    res.status(201).json({ ok: true, data: user });
  } catch (err) { next(err); }
});

app.patch('/api/admin/users/:id', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const role = reqEnum(req.body, 'role', ['user', 'admin']);
    if (await countAdmins() === 1 && req.body.role === 'user') {
      const all = await listUsers();
      const target = all.find((u) => String(u.id) === req.params.id);
      if (target && target.role === 'admin') {
        return res.status(400).json({ ok: false, error: 'Cannot demote the last admin.' });
      }
    }
    const updated = await updateUserRole(req.params.id, role);
    if (!updated) return res.status(404).json({ ok: false, error: 'User not found.' });
    res.json({ ok: true, data: updated });
  } catch (err) { next(err); }
});

app.delete('/api/admin/users/:id', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    if (await countAdmins() === 1) {
      const all = await listUsers();
      const target = all.find((u) => String(u.id) === req.params.id);
      if (target && target.role === 'admin') {
        return res.status(400).json({ ok: false, error: 'Cannot delete the last admin.' });
      }
    }
    await deleteUser(req.params.id);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// ---- admin: courses -----------------------------------------------------------------
app.get('/api/admin/courses', requireAdmin, async (req, res, next) => {
  try {
    const { track, level, search } = req.query;
    const data = await getCourses({ track: cleanStr(req.query.track, 40), level: cleanStr(req.query.level, 40), search: cleanStr(req.query.search, 80) });
    res.json({ ok: true, data });
  } catch (err) { next(err); }
});

app.post('/api/admin/courses', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const course = {
      slug: reqSlug(req.body),
      title: reqString(req.body, 'title', 160),
      track: reqString(req.body, 'track', 80),
      level: reqEnum(req.body, 'level', ['Beginner', 'Intermediate', 'Advanced']),
      durationWeeks: reqInt(req.body, 'durationWeeks', 1, 52),
      lessons: reqInt(req.body, 'lessons', 1, 500),
      format: reqString(req.body, 'format', 120),
      priceInr: reqInt(req.body, 'priceInr', 0, 9999999),
      rating: optFloat(req.body, 'rating', 0, 5, 0),
      students: reqInt(req.body, 'students', 0, 999999),
      description: reqString(req.body, 'description', 2000),
      outcomes: stringList(req.body.outcomes, { field: 'outcomes', maxItems: 12 }),
      syllabus: stringList(req.body.syllabus, { field: 'syllabus', maxItems: 16 }),
      image: imageRef(req.body.image),
      modules: validModules(req.body.modules),
      prerequisites: stringList(req.body.prerequisites, { field: 'prerequisites', maxItems: 12 }),
      whoFor: stringList(req.body.whoFor, { field: 'whoFor', maxItems: 12 }),
      tools: stringList(req.body.tools, { field: 'tools', maxItems: 20 }),
      projects: stringList(req.body.projects, { field: 'projects', maxItems: 12 }),
      careerRoles: stringList(req.body.careerRoles, { field: 'careerRoles', maxItems: 12 }),
    };
    const created = await createCourse(course);
    res.status(201).json({ ok: true, data: created });
  } catch (err) { next(err); }
});

app.patch('/api/admin/courses/:slug', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const course = {
      title: optString(req.body, 'title', 160),
      track: optString(req.body, 'track', 80),
      level: req.body.level ? reqEnum(req.body, 'level', ['Beginner', 'Intermediate', 'Advanced']) : undefined,
      durationWeeks: req.body.durationWeeks !== undefined ? reqInt(req.body, 'durationWeeks', 1, 52) : undefined,
      lessons: req.body.lessons !== undefined ? reqInt(req.body, 'lessons', 1, 500) : undefined,
      format: optString(req.body, 'format', 120),
      priceInr: req.body.priceInr !== undefined ? reqInt(req.body, 'priceInr', 0, 9999999) : undefined,
      rating: req.body.rating !== undefined ? optFloat(req.body, 'rating', 0, 5) : undefined,
      students: req.body.students !== undefined ? reqInt(req.body, 'students', 0, 999999) : undefined,
      description: optString(req.body, 'description', 2000),
      outcomes: req.body.outcomes !== undefined ? stringList(req.body.outcomes, { field: 'outcomes', maxItems: 12 }) : undefined,
      syllabus: req.body.syllabus !== undefined ? stringList(req.body.syllabus, { field: 'syllabus', maxItems: 16 }) : undefined,
      image: req.body.image !== undefined ? imageRef(req.body.image) : undefined,
      modules: req.body.modules !== undefined ? validModules(req.body.modules) : undefined,
      prerequisites: req.body.prerequisites !== undefined ? stringList(req.body.prerequisites, { field: 'prerequisites', maxItems: 12 }) : undefined,
      whoFor: req.body.whoFor !== undefined ? stringList(req.body.whoFor, { field: 'whoFor', maxItems: 12 }) : undefined,
      tools: req.body.tools !== undefined ? stringList(req.body.tools, { field: 'tools', maxItems: 20 }) : undefined,
      projects: req.body.projects !== undefined ? stringList(req.body.projects, { field: 'projects', maxItems: 12 }) : undefined,
      careerRoles: req.body.careerRoles !== undefined ? stringList(req.body.careerRoles, { field: 'careerRoles', maxItems: 12 }) : undefined,
    };
    const updated = await updateCourse(req.params.slug, course);
    if (!updated) return res.status(404).json({ ok: false, error: 'Course not found.' });
    res.json({ ok: true, data: updated });
  } catch (err) { next(err); }
});

app.delete('/api/admin/courses/:slug', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const ok = await deleteCourse(req.params.slug);
    if (!ok) return res.status(404).json({ ok: false, error: 'Course not found.' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// ---- admin: services ----------------------------------------------------------------
app.get('/api/admin/services', requireAdmin, async (_req, res, next) => {
  try { res.json({ ok: true, data: await getServices() }); } catch (err) { next(err); }
});

app.post('/api/admin/services', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const service = {
      slug: reqSlug(req.body),
      icon: reqString(req.body, 'icon', 4),
      title: reqString(req.body, 'title', 80),
      subtitle: reqString(req.body, 'subtitle', 120),
      description: reqString(req.body, 'description', 2000),
      points: stringList(req.body.points, { field: 'points', maxItems: 10 }),
      tag: optString(req.body, 'tag', 40),
      details: paragraphs(req.body.details, { field: 'details', maxItems: 6 }),
      deliverables: stringList(req.body.deliverables, { field: 'deliverables', maxItems: 10 }),
      timeline: optString(req.body, 'timeline', 120),
      format: optString(req.body, 'format', 120),
      standards: stringList(req.body.standards, { field: 'standards', maxItems: 8 }),
      whoFor: optString(req.body, 'whoFor', 200),
      sampleOutcome: optString(req.body, 'sampleOutcome', 500),
    };
    const created = await createService(service);
    res.status(201).json({ ok: true, data: created });
  } catch (err) { next(err); }
});

app.patch('/api/admin/services/:slug', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const service = {
      icon: optString(req.body, 'icon', 4),
      title: optString(req.body, 'title', 80),
      subtitle: optString(req.body, 'subtitle', 120),
      description: optString(req.body, 'description', 2000),
      points: req.body.points !== undefined ? stringList(req.body.points, { field: 'points', maxItems: 10 }) : undefined,
      tag: optString(req.body, 'tag', 40),
      details: req.body.details !== undefined ? paragraphs(req.body.details, { field: 'details', maxItems: 6 }) : undefined,
      deliverables: req.body.deliverables !== undefined ? stringList(req.body.deliverables, { field: 'deliverables', maxItems: 10 }) : undefined,
      timeline: optString(req.body, 'timeline', 120),
      format: optString(req.body, 'format', 120),
      standards: req.body.standards !== undefined ? stringList(req.body.standards, { field: 'standards', maxItems: 8 }) : undefined,
      whoFor: optString(req.body, 'whoFor', 200),
      sampleOutcome: optString(req.body, 'sampleOutcome', 500),
    };
    const updated = await updateService(req.params.slug, service);
    if (!updated) return res.status(404).json({ ok: false, error: 'Service not found.' });
    res.json({ ok: true, data: updated });
  } catch (err) { next(err); }
});

app.delete('/api/admin/services/:slug', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const ok = await deleteService(req.params.slug);
    if (!ok) return res.status(404).json({ ok: false, error: 'Service not found.' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// ---- admin: articles ----------------------------------------------------------------
app.get('/api/admin/articles', requireAdmin, async (req, res, next) => {
  try {
    const { category, search } = req.query;
    const data = await getArticles({ category: cleanStr(req.query.category, 60), search: cleanStr(req.query.search, 80) });
    res.json({ ok: true, data });
  } catch (err) { next(err); }
});

app.post('/api/admin/articles', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const article = {
      slug: reqSlug(req.body),
      title: reqString(req.body, 'title', 160),
      category: reqEnum(req.body, 'category', ARTICLE_CATEGORIES),
      excerpt: reqString(req.body, 'excerpt', 300),
      author: reqString(req.body, 'author', 120),
      date: reqString(req.body, 'date', 20),
      readMinutes: reqInt(req.body, 'readMinutes', 1, 200),
      tags: stringList(req.body.tags, { field: 'tags', maxItems: 12 }),
      featured: Boolean(req.body.featured),
      content: paragraphs(req.body.content, { field: 'content', maxItems: 12 }),
    };
    const created = await createArticle(article);
    res.status(201).json({ ok: true, data: created });
  } catch (err) { next(err); }
});

app.patch('/api/admin/articles/:slug', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const article = {
      title: optString(req.body, 'title', 160),
      category: req.body.category ? reqEnum(req.body, 'category', ARTICLE_CATEGORIES) : undefined,
      excerpt: optString(req.body, 'excerpt', 300),
      author: optString(req.body, 'author', 120),
      date: optString(req.body, 'date', 20),
      readMinutes: req.body.readMinutes !== undefined ? reqInt(req.body, 'readMinutes', 1, 200) : undefined,
      tags: req.body.tags !== undefined ? stringList(req.body.tags, { field: 'tags', maxItems: 12 }) : undefined,
      featured: req.body.featured !== undefined ? Boolean(req.body.featured) : undefined,
      content: req.body.content !== undefined ? paragraphs(req.body.content, { field: 'content', maxItems: 12 }) : undefined,
    };
    const updated = await updateArticle(req.params.slug, article);
    if (!updated) return res.status(404).json({ ok: false, error: 'Article not found.' });
    res.json({ ok: true, data: updated });
  } catch (err) { next(err); }
});

app.delete('/api/admin/articles/:slug', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const ok = await deleteArticle(req.params.slug);
    if (!ok) return res.status(404).json({ ok: false, error: 'Article not found.' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// ---- admin: enrolments --------------------------------------------------------------
app.get('/api/admin/enrollments', requireAdmin, async (_req, res, next) => {
  try { res.json({ ok: true, data: await listEnrollmentsAdmin() }); } catch (err) { next(err); }
});

app.patch('/api/admin/enrollments/:ref', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const data = {};
    if (req.body.name !== undefined) data.name = reqString(req.body, 'name', 80);
    if (req.body.email !== undefined) {
      data.email = reqString(req.body, 'email', 120).toLowerCase();
      if (!EMAIL_RE.test(data.email)) return res.status(400).json({ ok: false, error: 'Invalid email address.' });
    }
    if (req.body.phone !== undefined) data.phone = optString(req.body, 'phone', 30);
    if (req.body.cohort !== undefined) data.cohort = optString(req.body, 'cohort', 60);
    const updated = await updateEnrollment(req.params.ref, data);
    if (!updated) return res.status(404).json({ ok: false, error: 'Enrollment not found.' });
    res.json({ ok: true, data: updated });
  } catch (err) { next(err); }
});

app.delete('/api/admin/enrollments/:ref', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const ok = await deleteEnrollment(req.params.ref);
    if (!ok) return res.status(404).json({ ok: false, error: 'Enrollment not found.' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// ---- admin: leads -------------------------------------------------------------------
app.get('/api/admin/leads', requireAdmin, async (_req, res, next) => {
  try { res.json({ ok: true, data: await listLeadsAdmin() }); } catch (err) { next(err); }
});

app.patch('/api/admin/leads/:id', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const fields = {};
    if (req.body.name !== undefined) fields.name = reqString(req.body, 'name', 80);
    if (req.body.email !== undefined) {
      fields.email = reqString(req.body, 'email', 120).toLowerCase();
      if (!EMAIL_RE.test(fields.email)) return res.status(400).json({ ok: false, error: 'Invalid email address.' });
    }
    if (req.body.company !== undefined) fields.company = optString(req.body, 'company', 120);
    if (req.body.interest !== undefined) fields.interest = reqEnum(req.body, 'interest', [...INTERESTS]);
    if (req.body.message !== undefined) fields.message = optString(req.body, 'message', 1000);
    if (req.body.status !== undefined) fields.status = reqEnum(req.body, 'status', ['new', 'contacted', 'qualified', 'closed']);
    const updated = await updateLead(req.params.id, fields);
    if (!updated) return res.status(404).json({ ok: false, error: 'Lead not found.' });
    res.json({ ok: true, data: updated });
  } catch (err) { next(err); }
});

app.delete('/api/admin/leads/:id', requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const ok = await deleteLead(req.params.id);
    if (!ok) return res.status(404).json({ ok: false, error: 'Lead not found.' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// ---- stats --------------------------------------------------------------------------
app.get('/api/stats', async (_req, res, next) => {
  try { res.json({ ok: true, data: await getStats() }); } catch (err) { next(err); }
});

// ---- global error handler -----------------------------------------------------------
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[api] error:', err.message, err.stack);
  res.status(500).json({ ok: false, error: isProd ? 'Something went wrong on the server. Please try again shortly.' : err.message });
});

async function start() {
  try {
    await initDb();
  } catch (err) {
    console.error('[db] PostgreSQL init failed — check DATABASE_URL in server/.env.');
    console.error('     Falling back to the API still serving catalogue data where possible.');
    console.error('     Detail:', err.message);
  }
  app.listen(PORT, () => {
    console.log(`[api] Aegis server listening on http://localhost:${PORT}  (database: ${dbMode})`);
  });
}

if (process.env.VERCEL !== '1') {
  start();
}

export default app;
