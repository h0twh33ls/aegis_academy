import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import {
  initDb, dbMode, getCourses, getCourseBySlug, getServices, createEnrollment, createLead, getStats,
  getArticles, getArticleBySlug, findUserByEmail, createUser, createSession, getUserByToken,
  deleteSession, getEnrollmentsByEmail,
} from './db.js';
import { hashPassword, verifyPassword } from './auth.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '32kb' }));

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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v, max = 500) => String(v ?? '').trim().slice(0, max);

function validateLead(body) {
  const data = {
    name: clean(body.name, 80),
    email: clean(body.email, 120).toLowerCase(),
    company: clean(body.company, 120),
    interest: clean(body.interest, 60),
    message: clean(body.message, 1000),
  };
  if (!data.name) return 'Please enter your name.';
  if (!EMAIL_RE.test(data.email)) return 'Please enter a valid email address.';
  if (!data.interest) return 'Please choose what you are interested in.';
  return { data };
}

const INTERESTS = new Set(['vapt', 'red-team', 'ethical-hacking', 'cloud-security', 'soc-blue-team', 'compliance-audit', 'academy', 'other']);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'aegis-api', database: dbMode, uptimeSeconds: Math.round(process.uptime()) });
});

app.get('/api/services', async (_req, res, next) => {
  try { res.json({ ok: true, data: await getServices() }); } catch (err) { next(err); }
});

app.get('/api/courses', async (req, res, next) => {
  try {
    const data = await getCourses({
      track: clean(req.query.track, 40),
      level: clean(req.query.level, 40),
      search: clean(req.query.search, 80),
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

app.post('/api/enrollments', async (req, res, next) => {
  try {
    const courseSlug = clean(req.body?.courseSlug, 80);
    const name = clean(req.body?.name, 80);
    const email = clean(req.body?.email, 120).toLowerCase();
    if (!name) return res.status(400).json({ ok: false, error: 'Please enter your name.' });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    const course = courseSlug ? await getCourseBySlug(courseSlug) : null;
    if (!course) return res.status(400).json({ ok: false, error: 'Please choose a valid course.' });
    const { ref } = await createEnrollment({
      courseSlug, name, email,
      phone: clean(req.body?.phone, 30),
      cohort: clean(req.body?.cohort, 60),
    });
    res.status(201).json({ ok: true, ref, course: courseSlug });
  } catch (err) { next(err); }
});

app.post('/api/leads', async (req, res, next) => {
  try {
    const result = validateLead(req.body ?? {});
    if (typeof result === 'string') return res.status(400).json({ ok: false, error: result });
    if (!INTERESTS.has(result.data.interest)) result.data.interest = 'other';
    const { ref } = await createLead(result.data);
    res.status(201).json({ ok: true, ref });
  } catch (err) { next(err); }
});

app.get('/api/articles', async (req, res, next) => {
  try {
    const data = await getArticles({
      category: clean(req.query.category, 60),
      search: clean(req.query.search, 80),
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

// ---- auth -------------------------------------------------------------------------
function bearerToken(req) {
  const header = req.get('authorization') || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
}

async function requireAuth(req, res, next) {
  try {
    const user = await getUserByToken(bearerToken(req));
    if (!user) return res.status(401).json({ ok: false, error: 'Please log in to continue.' });
    req.user = user;
    return next();
  } catch (err) { return next(err); }
}

app.post('/api/auth/register', async (req, res, next) => {
  try {
    const name = clean(req.body?.name, 80);
    const email = clean(req.body?.email, 120).toLowerCase();
    const password = String(req.body?.password ?? '');
    if (name.length < 2) return res.status(400).json({ ok: false, error: 'Please enter your full name.' });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    if (password.length < 8) return res.status(400).json({ ok: false, error: 'Password must be at least 8 characters.' });
    if (await findUserByEmail(email)) {
      return res.status(409).json({ ok: false, error: 'An account with this email already exists. Please log in.' });
    }
    const user = await createUser({ name, email, passwordHash: hashPassword(password) });
    const token = await createSession(user.id);
    res.status(201).json({ ok: true, token, user });
  } catch (err) { next(err); }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const email = clean(req.body?.email, 120).toLowerCase();
    const password = String(req.body?.password ?? '');
    const found = await findUserByEmail(email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Invalid email or password.' });
    }
    const token = await createSession(found.id);
    res.json({ ok: true, token, user: { id: found.id, name: found.name, email: found.email, createdAt: found.createdAt } });
  } catch (err) { next(err); }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ ok: true, user: req.user });
});

app.post('/api/auth/logout', async (req, res, next) => {
  try {
    await deleteSession(bearerToken(req));
    res.json({ ok: true });
  } catch (err) { next(err); }
});

app.get('/api/me/enrollments', requireAuth, async (req, res, next) => {
  try {
    const data = await getEnrollmentsByEmail(req.user.email);
    res.json({ ok: true, count: data.length, data });
  } catch (err) { next(err); }
});

app.get('/api/stats', async (_req, res, next) => {
  try { res.json({ ok: true, data: await getStats() }); } catch (err) { next(err); }
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[api] error:', err.message);
  res.status(500).json({ ok: false, error: 'Something went wrong on the server. Please try again shortly.' });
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

// Only bind a port for local/long-lived runs. On Vercel the exported app is
// invoked per-request by the serverless runtime (see /api/index.js).
if (process.env.VERCEL !== '1') {
  start();
}

export default app;
