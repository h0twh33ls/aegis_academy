import 'dotenv/config';
import cookieParser from 'cookie-parser';
import crypto from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { ZodError } from 'zod';
import { dbMode, getEnrollmentsByUserId, getSession, getStats, initDb } from './db.js';
import { hashToken, safeEqualHex, SESSION_TTL_MS } from './auth.js';
import * as schemas from './schemas.js';
import createAdminRoutes from './routes/adminRoutes.js';
import createAuthRoutes from './routes/authRoutes.js';
import createPublicRoutes from './routes/publicRoutes.js';

const app = express();
const PORT = process.env.PORT || 4000;
const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.set('trust proxy', process.env.VERCEL === '1' ? 1 : false);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
      connectSrc: ["'self'", 'https:'],
      workerSrc: ["'self'", 'blob:', 'data:'],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  frameguard: { action: 'deny' },
  hsts: isProd ? { maxAge: 63072000, includeSubDomains: true } : false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
].filter(Boolean).map((host) => (host.startsWith('http') ? host : `https://${host}`));
const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...vercelOrigins,
  ...(process.env.CORS_ORIGIN || '').split(',').map((origin) => origin.trim()).filter(Boolean),
]);

app.use(cors({
  credentials: true,
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
}));
app.use(cookieParser());
app.use(express.json({ limit: '64kb' }));

app.use((req, _res, next) => {
  const querySchema = {
    '/api/courses': schemas.courseQuerySchema,
    '/api/articles': schemas.articleQuerySchema,
    '/api/admin/courses': schemas.courseQuerySchema,
    '/api/admin/articles': schemas.articleQuerySchema,
  }[req.path.replace(/\/+$/, '')] || schemas.emptyQuerySchema;
  try {
    req.validatedQuery = querySchema.parse(req.query);
    next();
  } catch (err) { next(err); }
});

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

const rateMsg = { ok: false, error: 'Too many requests. Please wait a few minutes and try again.' };
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateMsg,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many authentication attempts. Please try again in 15 minutes.' },
});
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateMsg,
});
app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'aegis-api', database: dbMode, uptimeSeconds: Math.round(process.uptime()) });
});
app.use('/api', createPublicRoutes(writeLimiter, requireEnrollmentCsrf));

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: isProd,
  path: '/',
  maxAge: SESSION_TTL_MS,
};

function setAuthCookies(res, token, csrfToken) {
  res.cookie('aegis_session', token, COOKIE_OPTS);
  res.cookie('aegis_csrf', csrfToken, { ...COOKIE_OPTS, httpOnly: false });
}

function clearAuthCookies(res) {
  res.clearCookie('aegis_session', { ...COOKIE_OPTS, maxAge: 0 });
  res.clearCookie('aegis_csrf', { ...COOKIE_OPTS, maxAge: 0 });
}

function getCsrfFromReq(req) {
  return req.get('x-csrf-token') || req.cookies?.aegis_csrf || '';
}

function requireCsrf(req, res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const session = req.session;
  const requestPath = req.originalUrl.split('?')[0];
  if (!session && requestPath === '/api/auth/logout') return next();
  if (!session) return res.status(401).json({ ok: false, error: 'Session required for CSRF.' });
  const sent = getCsrfFromReq(req);
  const expected = session.csrfHash || '';
  if (!sent || !expected || !safeEqualHex(hashToken(sent), expected)) {
    return res.status(403).json({ ok: false, error: 'Invalid CSRF token.' });
  }
  next();
}

async function requireEnrollmentCsrf(req, res, next) {
  try {
    const session = await getSession(req.cookies?.aegis_session);
    req.session = session;
    if (!session) return next();

    const sent = req.get('x-csrf-token') || '';
    const expected = session.csrfHash || '';
    if (!sent || !expected || !safeEqualHex(hashToken(sent), expected)) {
      return res.status(403).json({ ok: false, error: 'Invalid CSRF token.' });
    }
    next();
  } catch (err) { next(err); }
}

app.use(async (req, _res, next) => {
  try {
    const cookieToken = req.cookies?.aegis_session;
    const bearer = req.get('authorization')?.startsWith('Bearer ')
      ? req.get('authorization').slice(7)
      : null;
    const session = await getSession(cookieToken || bearer);
    req.session = session;
    req.user = session?.user ?? null;
    next();
  } catch (err) { next(err); }
});

function requireAuth(req, res, next) {
  if (!req.session?.user) return res.status(401).json({ ok: false, error: 'Not authenticated.' });
  next();
}

function requireRole(role) {
  return (req, res, next) => requireAuth(req, res, () => {
    if (req.session.user.role !== role) {
      return res.status(403).json({ ok: false, error: `${role[0].toUpperCase()}${role.slice(1)} access required.` });
    }
    next();
  });
}

app.use('/api/auth', createAuthRoutes({
  authLimiter,
  requireAuth,
  requireCsrf,
  setAuthCookies,
  clearAuthCookies,
  getCsrfToken: getCsrfFromReq,
}));

app.get('/api/me/enrollments', requireAuth, async (req, res, next) => {
  try {
    const data = await getEnrollmentsByUserId(req.session.user.id);
    res.json({ ok: true, count: data.length, data });
  } catch (err) { next(err); }
});
app.use('/api/admin', createAdminRoutes({ requireAdmin: requireRole('admin'), requireCsrf }));

app.get('/api/stats', requireRole('admin'), async (_req, res, next) => {
  try { res.json({ ok: true, data: await getStats() }); } catch (err) { next(err); }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, error: 'API route not found.' });
});

app.use((err, _req, res, next) => {
  if (!(err instanceof ZodError)) return next(err);
  const fields = {};
  for (const issue of err.issues) {
    const field = issue.path.join('.');
    if (field && !fields[field]) fields[field] = issue.message;
  }
  const message = err.issues.map((issue) => issue.message).join('; ');
  res.status(400).json({ ok: false, error: message || 'Invalid request data.', fields });
});

app.use((err, _req, res, _next) => {
  const status = Number(err.status || err.statusCode);
  if (status >= 400 && status < 500) {
    const message = status === 413 ? 'Request body too large.' : 'Invalid request.';
    return res.status(status).json({ ok: false, error: message });
  }
  const requestId = crypto.randomUUID().slice(0, 8);
  console.error(`[api][${requestId}] error:`, err.message, err.stack);
  res.status(500).json({ ok: false, error: isProd ? 'Internal Server Error' : err.message });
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

if (process.env.VERCEL !== '1') start();

export default app;
