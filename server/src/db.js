import pg from 'pg';
import { services, courses, articles, defaultSettings } from './seedData.js';
import {
  hashPassword, hashToken, newSessionToken, newCsrfToken, SESSION_TTL_MS, SESSION_IDLE_MS,
} from './auth.js';

/**
 * Data layer.
 * - If DATABASE_URL is set  -> PostgreSQL (Neon in production, local Docker for testing).
 * - Otherwise               -> in-memory fallback so the site runs with zero setup.
 * Tables are created + seeded automatically on start-up (idempotent).
 */

const connectionString = process.env.DATABASE_URL?.trim();
const isNeon = connectionString && /neon\.tech/.test(connectionString);

export const pool = connectionString
  ? new pg.Pool({
      connectionString,
      ssl: isNeon ? { rejectUnauthorized: true } : false,
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 5000,
    })
  : null;

export const dbMode = pool ? 'postgres' : 'memory';

const COUNT_QUERIES = [
  'SELECT COUNT(*)::int AS n FROM courses',
  'SELECT COUNT(*)::int AS n FROM services',
  'SELECT COUNT(*)::int AS n FROM articles',
  'SELECT COUNT(*)::int AS n FROM users',
  'SELECT COUNT(*)::int AS n FROM enrollments',
  'SELECT COUNT(*)::int AS n FROM leads',
];

async function inTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('[db] transaction rollback failed:', rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}

const ADMIN_MUTATION_LOCK = 684219731;

function lastAdminError() {
  const error = new Error('Cannot remove or demote the last admin.');
  error.code = 'LAST_ADMIN';
  return error;
}

async function lockAdminMutations(client) {
  await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [ADMIN_MUTATION_LOCK]);
}

// ---- in-memory fallback store -------------------------------------------------
const memoryEnrollments = [];
const memoryLeads = [];
const memoryUsers = []; // {id,name,email,passwordHash,role,mustChangePassword,createdAt}
const memorySessions = new Map(); // tokenHash -> {userId, expiresAt, csrfHash}
const memorySettings = structuredClone(defaultSettings);
let memorySeq = 0;
let memoryUserSeq = 0;
let memoryLeadSeq = 0;
const nextRef = (prefix) => `${prefix}-${Date.now().toString(36).toUpperCase()}-${(++memorySeq).toString().padStart(3, '0')}`;

// ---- schema + seed (Postgres) --------------------------------------------------
export async function initDb() {
  if (!pool) {
    await ensureAdminUser();
    console.warn('[db] DATABASE_URL not set — using in-memory store (data resets on restart).');
    return;
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS services (
      slug TEXT PRIMARY KEY,
      icon TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      description TEXT NOT NULL,
      points JSONB NOT NULL DEFAULT '[]',
      tag TEXT DEFAULT '',
      details JSONB NOT NULL DEFAULT '[]',
      deliverables JSONB NOT NULL DEFAULT '[]',
      timeline TEXT DEFAULT '',
      engagement_format TEXT DEFAULT '',
      standards JSONB NOT NULL DEFAULT '[]',
      who_for TEXT DEFAULT '',
      sample_outcome TEXT DEFAULT ''
    );
    ALTER TABLE services ADD COLUMN IF NOT EXISTS details JSONB NOT NULL DEFAULT '[]';
    ALTER TABLE services ADD COLUMN IF NOT EXISTS deliverables JSONB NOT NULL DEFAULT '[]';
    ALTER TABLE services ADD COLUMN IF NOT EXISTS timeline TEXT DEFAULT '';
    ALTER TABLE services ADD COLUMN IF NOT EXISTS engagement_format TEXT DEFAULT '';
    ALTER TABLE services ADD COLUMN IF NOT EXISTS standards JSONB NOT NULL DEFAULT '[]';
    ALTER TABLE services ADD COLUMN IF NOT EXISTS who_for TEXT DEFAULT '';
    ALTER TABLE services ADD COLUMN IF NOT EXISTS sample_outcome TEXT DEFAULT '';
    CREATE TABLE IF NOT EXISTS courses (
      slug TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      track TEXT NOT NULL,
      level TEXT NOT NULL,
      duration_weeks INT NOT NULL,
      lessons INT NOT NULL,
      format TEXT NOT NULL,
      price_inr INT NOT NULL,
      rating NUMERIC(2,1) NOT NULL,
      students INT NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      outcomes JSONB NOT NULL DEFAULT '[]',
      syllabus JSONB NOT NULL DEFAULT '[]',
      image TEXT DEFAULT '',
      modules JSONB NOT NULL DEFAULT '[]',
      prerequisites JSONB NOT NULL DEFAULT '[]',
      who_for JSONB NOT NULL DEFAULT '[]',
      tools JSONB NOT NULL DEFAULT '[]',
      projects JSONB NOT NULL DEFAULT '[]',
      career_roles JSONB NOT NULL DEFAULT '[]'
    );
    ALTER TABLE courses ADD COLUMN IF NOT EXISTS image TEXT DEFAULT '';
    ALTER TABLE courses ADD COLUMN IF NOT EXISTS modules JSONB NOT NULL DEFAULT '[]';
    ALTER TABLE courses ADD COLUMN IF NOT EXISTS prerequisites JSONB NOT NULL DEFAULT '[]';
    ALTER TABLE courses ADD COLUMN IF NOT EXISTS who_for JSONB NOT NULL DEFAULT '[]';
    ALTER TABLE courses ADD COLUMN IF NOT EXISTS tools JSONB NOT NULL DEFAULT '[]';
    ALTER TABLE courses ADD COLUMN IF NOT EXISTS projects JSONB NOT NULL DEFAULT '[]';
    ALTER TABLE courses ADD COLUMN IF NOT EXISTS career_roles JSONB NOT NULL DEFAULT '[]';
    CREATE TABLE IF NOT EXISTS enrollments (
      id SERIAL PRIMARY KEY,
      ref TEXT UNIQUE NOT NULL,
      course_slug TEXT NOT NULL REFERENCES courses(slug),
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      cohort TEXT DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS leads (
      id SERIAL PRIMARY KEY,
      ref TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      company TEXT DEFAULT '',
      interest TEXT NOT NULL,
      message TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE leads ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'new';
    CREATE TABLE IF NOT EXISTS articles (
      slug TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT 'Aegis Research',
      published_on TEXT NOT NULL DEFAULT '',
      read_minutes INT NOT NULL DEFAULT 5,
      tags JSONB NOT NULL DEFAULT '[]',
      featured BOOLEAN NOT NULL DEFAULT false,
      content JSONB NOT NULL DEFAULT '[]'
    );
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      must_change_password BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS user_id INT REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT false;
    CREATE TABLE IF NOT EXISTS sessions (
      id SERIAL PRIMARY KEY,
      token_hash TEXT UNIQUE NOT NULL,
      csrf_hash TEXT NOT NULL DEFAULT '',
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      last_activity_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE sessions ADD COLUMN IF NOT EXISTS csrf_hash TEXT NOT NULL DEFAULT '';
    ALTER TABLE sessions ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMPTZ NOT NULL DEFAULT now();
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value JSONB NOT NULL DEFAULT '{}',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  // Performance indexes on frequently queried columns
  await pool.query('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_enrollments_email ON enrollments(email)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_enrollments_course_slug ON enrollments(course_slug)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_enrollments_user_id ON enrollments(user_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_enrollments_created_at ON enrollments(created_at DESC)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at DESC)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_articles_published_on ON articles(published_on DESC)');

  for (const s of services) {
    await pool.query(
      `INSERT INTO services (slug, icon, title, subtitle, description, points, tag, details, deliverables, timeline, engagement_format, standards, who_for, sample_outcome)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       ON CONFLICT (slug) DO UPDATE SET icon=EXCLUDED.icon, title=EXCLUDED.title,
         subtitle=EXCLUDED.subtitle, description=EXCLUDED.description,
         points=EXCLUDED.points, tag=EXCLUDED.tag, details=EXCLUDED.details,
         deliverables=EXCLUDED.deliverables, timeline=EXCLUDED.timeline,
         engagement_format=EXCLUDED.engagement_format, standards=EXCLUDED.standards,
         who_for=EXCLUDED.who_for, sample_outcome=EXCLUDED.sample_outcome`,
      [s.slug, s.icon, s.title, s.subtitle, s.description, JSON.stringify(s.points), s.tag,
       JSON.stringify(s.details || []), JSON.stringify(s.deliverables || []), s.timeline || '',
       s.format || '', JSON.stringify(s.standards || []), s.whoFor || '', s.sampleOutcome || ''],
    );
  }
  for (const c of courses) {
    await pool.query(
      `INSERT INTO courses (slug,title,track,level,duration_weeks,lessons,format,price_inr,rating,students,description,outcomes,syllabus,image,modules,prerequisites,who_for,tools,projects,career_roles)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
       ON CONFLICT (slug) DO UPDATE SET title=EXCLUDED.title, track=EXCLUDED.track, level=EXCLUDED.level,
         duration_weeks=EXCLUDED.duration_weeks, lessons=EXCLUDED.lessons, format=EXCLUDED.format,
         price_inr=EXCLUDED.price_inr, rating=EXCLUDED.rating, students=EXCLUDED.students,
         description=EXCLUDED.description, outcomes=EXCLUDED.outcomes, syllabus=EXCLUDED.syllabus,
         image=EXCLUDED.image, modules=EXCLUDED.modules, prerequisites=EXCLUDED.prerequisites,
         who_for=EXCLUDED.who_for, tools=EXCLUDED.tools, projects=EXCLUDED.projects,
         career_roles=EXCLUDED.career_roles`,
      [c.slug, c.title, c.track, c.level, c.durationWeeks, c.lessons, c.format, c.priceInr,
       c.rating, c.students, c.description, JSON.stringify(c.outcomes), JSON.stringify(c.syllabus),
       c.image || '', JSON.stringify(c.modules || []), JSON.stringify(c.prerequisites || []),
       JSON.stringify(c.whoFor || []), JSON.stringify(c.tools || []),
       JSON.stringify(c.projects || []), JSON.stringify(c.careerRoles || [])],
    );
  }
  for (const a of articles) {
    await pool.query(
      `INSERT INTO articles (slug,title,category,excerpt,author,published_on,read_minutes,tags,featured,content)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (slug) DO UPDATE SET title=EXCLUDED.title, category=EXCLUDED.category,
         excerpt=EXCLUDED.excerpt, author=EXCLUDED.author, published_on=EXCLUDED.published_on,
         read_minutes=EXCLUDED.read_minutes, tags=EXCLUDED.tags, featured=EXCLUDED.featured,
         content=EXCLUDED.content`,
      [a.slug, a.title, a.category, a.excerpt, a.author, a.date, a.readMinutes,
       JSON.stringify(a.tags), a.featured, JSON.stringify(a.content)],
    );
  }
  await ensureAdminUser();
  await pool.query(
    'INSERT INTO settings (key, value) VALUES ($1,$2) ON CONFLICT (key) DO NOTHING',
    ['site', JSON.stringify(defaultSettings)],
  );
  console.log('[db] PostgreSQL connected'+(isNeon ? ' (Neon)' : ' (local)')+' — schema ready.');
}

// ---- row normalisation ----------------------------------------------------------
const mapCourse = (r) => ({
  slug: r.slug, title: r.title, track: r.track, level: r.level,
  durationWeeks: r.duration_weeks, lessons: r.lessons, format: r.format,
  priceInr: Number(r.price_inr), rating: Number(r.rating), students: r.students,
  description: r.description, outcomes: r.outcomes ?? [], syllabus: r.syllabus ?? [],
  image: r.image || `/images/courses/${r.slug}.jpg`,
  modules: r.modules ?? [], prerequisites: r.prerequisites ?? [],
  whoFor: r.who_for ?? [], tools: r.tools ?? [], projects: r.projects ?? [],
  careerRoles: r.career_roles ?? [],
});

// ---- queries --------------------------------------------------------------------
export async function getCourses({ track, level, search } = {}) {
  const all = pool
    ? (await pool.query('SELECT * FROM courses ORDER BY rating DESC, students DESC')).rows.map(mapCourse)
    : [...courses];
  return all.filter((c) =>
    (!track || track === 'All' || c.track === track) &&
    (!level || level === 'All' || c.level === level) &&
    (!search || `${c.title} ${c.track} ${c.description}`.toLowerCase().includes(search.toLowerCase())),
  );
}

export async function getCourseBySlug(slug) {
  if (!pool) return courses.find((c) => c.slug === slug) ?? null;
  const { rows } = await pool.query('SELECT * FROM courses WHERE slug = $1', [slug]);
  return rows[0] ? mapCourse(rows[0]) : null;
}

const mapService = (r) => ({
  slug: r.slug, icon: r.icon, title: r.title, subtitle: r.subtitle,
  description: r.description, points: r.points ?? [], tag: r.tag || '',
  details: r.details ?? [], deliverables: r.deliverables ?? [],
  timeline: r.timeline || '', format: r.engagement_format || r.format || '',
  standards: r.standards ?? [], whoFor: r.whoFor || r.who_for || '',
  sampleOutcome: r.sampleOutcome || r.sample_outcome || '',
});

export async function getServices() {
  if (!pool) return [...services];
  const { rows } = await pool.query('SELECT * FROM services ORDER BY title');
  return rows.map(mapService);
}

export async function createEnrollment(data) {
  const ref = nextRef('AEG-ENR');
  if (!pool) {
    memoryEnrollments.push({ ...data, userId: data.userId ?? null, ref, createdAt: new Date().toISOString() });
    return { ref };
  }
  await pool.query(
    'INSERT INTO enrollments (ref, course_slug, name, email, phone, cohort, user_id) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [ref, data.courseSlug, data.name, data.email, data.phone ?? '', data.cohort ?? '', data.userId ?? null],
  );
  return { ref };
}

export async function createLead(data) {
  const ref = nextRef('AEG-LEAD');
  if (!pool) {
    memoryLeads.push({ id: ++memoryLeadSeq, ref, ...data, status: 'new', createdAt: new Date().toISOString() });
    return { ref };
  }
  await pool.query(
    'INSERT INTO leads (ref, name, email, company, interest, message) VALUES ($1,$2,$3,$4,$5,$6)',
    [ref, data.name, data.email, data.company ?? '', data.interest, data.message ?? ''],
  );
  return { ref };
  // (memory branch above is patched below via createLead wrapper)
}

export async function getStats() {
  if (!pool) {
    return {
      courses: courses.length, services: services.length, articles: articles.length,
      users: memoryUsers.length,
      enrollments: memoryEnrollments.length, leads: memoryLeads.length,
    };
  }
  const [c, s, a, u, e, l] = await Promise.all(
    COUNT_QUERIES.map(async (query) => (await pool.query(query)).rows[0].n),
  );
  return { courses: c, services: s, articles: a, users: u, enrollments: e, leads: l };
}

// ---- articles -------------------------------------------------------------------
const mapArticle = (r) => ({
  slug: r.slug, title: r.title, category: r.category, excerpt: r.excerpt,
  author: r.author, date: r.published_on, readMinutes: r.read_minutes,
  tags: r.tags ?? [], featured: r.featured, content: r.content ?? [],
});

export async function getArticles({ category, search } = {}) {
  const all = pool
    ? (await pool.query('SELECT * FROM articles ORDER BY published_on DESC')).rows.map(mapArticle)
    : [...articles].sort((a, b) => b.date.localeCompare(a.date));
  return all.filter((a) =>
    (!category || category === 'All' || a.category === category) &&
    (!search || `${a.title} ${a.excerpt} ${(a.tags || []).join(' ')}`.toLowerCase().includes(search.toLowerCase())),
  );
}

export async function getArticleBySlug(slug) {
  if (!pool) return articles.find((a) => a.slug === slug) ?? null;
  const { rows } = await pool.query('SELECT * FROM articles WHERE slug = $1', [slug]);
  return rows[0] ? mapArticle(rows[0]) : null;
}

// ---- users & sessions -------------------------------------------------------------
const publicUser = (u) => (u ? {
  id: u.id, name: u.name, email: u.email,
  role: u.role || 'user',
  mustChangePassword: Boolean(u.mustChangePassword ?? u.must_change_password),
  createdAt: u.createdAt ?? u.created_at ?? null,
} : null);
const internalUser = (r) => (r ? {
  id: r.id, name: r.name, email: r.email, passwordHash: r.password_hash,
  role: r.role || 'user', mustChangePassword: Boolean(r.must_change_password), createdAt: r.created_at,
} : null);

export async function findUserByEmail(email) {
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!pool) return memoryUsers.find((u) => u.email === cleanEmail) ?? null;
  const { rows } = await pool.query(
    'SELECT id, name, email, password_hash, role, must_change_password, created_at FROM users WHERE email = $1',
    [cleanEmail],
  );
  return rows[0] ? internalUser(rows[0]) : null;
}

export async function createUser({ name, email, passwordHash, role = 'user', mustChangePassword = false }) {
  const cleanEmail = String(email).toLowerCase().trim();
  if (!pool) {
    if (memoryUsers.some((user) => user.email === cleanEmail)) return null;
    const user = {
      id: ++memoryUserSeq, name, email: cleanEmail, passwordHash,
      role, mustChangePassword, createdAt: new Date().toISOString(),
    };
    memoryUsers.push(user);
    return publicUser(user);
  }
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, must_change_password)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, name, email, role, must_change_password, created_at`,
    [name, cleanEmail, passwordHash, role, mustChangePassword],
  );
  return rows[0] ? publicUser(internalUser(rows[0])) : null;
}

/**
 * Bootstrap the admin account ONLY when ADMIN_EMAIL and ADMIN_PASSWORD are set
 * in the environment. No default credentials are ever created — without these
 * env vars no admin exists and the dashboard stays inaccessible.
 */
export async function ensureAdminUser() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) return null;
  const existing = await findUserByEmail(email);
  if (existing) {
    if (existing.role !== 'admin') {
      await updateUserRole(existing.id, 'admin');
      existing.role = 'admin';
    }
    return existing;
  }
  return createUser({
    name: process.env.ADMIN_NAME || 'Administrator',
    email,
    passwordHash: hashPassword(password),
    role: 'admin',
    mustChangePassword: false,
  });
}

export async function createSession(userId) {
  const token = newSessionToken();
  const csrfToken = newCsrfToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const now = new Date();
  if (!pool) {
    memorySessions.set(hashToken(token), { userId, expiresAt: expiresAt.getTime(), lastActivityAt: now.getTime(), csrfHash: hashToken(csrfToken) });
    return { token, csrfToken };
  }
  await pool.query(
    'INSERT INTO sessions (token_hash, csrf_hash, user_id, expires_at, last_activity_at) VALUES ($1,$2,$3,$4,$5)',
    [hashToken(token), hashToken(csrfToken), userId, expiresAt, now],
  );
  return { token, csrfToken };
}

/** Returns { user, csrfHash } for a session token, or null when invalid/expired/idle. */
export async function getSession(token) {
  if (!token) return null;
  const tokenHash = hashToken(token);
  const now = new Date();
  if (!pool) {
    const session = memorySessions.get(tokenHash);
    if (!session || session.expiresAt < now.getTime()) return null;
    if (session.lastActivityAt < now.getTime() - SESSION_IDLE_MS) return null;
    // Update last activity on each access
    session.lastActivityAt = now.getTime();
    const user = publicUser(memoryUsers.find((u) => u.id === session.userId) ?? null);
    return user ? { user, csrfHash: session.csrfHash || '' } : null;
  }
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.must_change_password, u.created_at, s.csrf_hash
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()
       AND s.last_activity_at > now() - ($2::bigint * INTERVAL '1 millisecond')`,
    [tokenHash, SESSION_IDLE_MS],
  );
  if (!rows[0]) return null;
  // Update last_activity_at on each access
  await pool.query('UPDATE sessions SET last_activity_at = now() WHERE token_hash = $1', [tokenHash]);
  return { user: publicUser(internalUser(rows[0])), csrfHash: rows[0].csrf_hash || '' };
}

export async function getUserByToken(token) {
  const session = await getSession(token);
  return session?.user ?? null;
}

export async function updateUserPassword(userId, passwordHash) {
  if (!pool) {
    const u = memoryUsers.find((x) => x.id === userId);
    if (u) { u.passwordHash = passwordHash; u.mustChangePassword = false; }
    return;
  }
  await pool.query('UPDATE users SET password_hash = $1, must_change_password = false WHERE id = $2', [passwordHash, userId]);
}

export async function changePasswordAndRotateSessions(userId, passwordHash) {
  const token = newSessionToken();
  const csrfToken = newCsrfToken();
  const tokenHash = hashToken(token);
  const csrfHash = hashToken(csrfToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  if (!pool) {
    const user = memoryUsers.find((item) => String(item.id) === String(userId));
    if (!user) return null;
    user.passwordHash = passwordHash;
    user.mustChangePassword = false;
    for (const [key, session] of memorySessions.entries()) {
      if (String(session.userId) === String(userId)) memorySessions.delete(key);
    }
    const now = Date.now();
    memorySessions.set(tokenHash, {
      userId: user.id,
      expiresAt: expiresAt.getTime(),
      lastActivityAt: now,
      csrfHash,
    });
    return { token, csrfToken };
  }

  return inTransaction(async (client) => {
    const { rowCount } = await client.query(
      'UPDATE users SET password_hash = $1, must_change_password = false WHERE id = $2',
      [passwordHash, userId],
    );
    if (!rowCount) return null;
    await client.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
    await client.query(
      'INSERT INTO sessions (token_hash, csrf_hash, user_id, expires_at, last_activity_at) VALUES ($1,$2,$3,$4,now())',
      [tokenHash, csrfHash, userId, expiresAt],
    );
    return { token, csrfToken };
  });
}

export async function listUsers() {
  if (!pool) return memoryUsers.map(publicUser);
  const { rows } = await pool.query('SELECT id, name, email, role, must_change_password, created_at FROM users ORDER BY created_at ASC');
  return rows.map((r) => publicUser(internalUser(r)));
}

export async function updateUserRole(userId, role) {
  if (!pool) {
    const u = memoryUsers.find((x) => String(x.id) === String(userId));
    if (u) {
      if (u.role === 'admin' && role !== 'admin'
        && memoryUsers.filter((user) => user.role === 'admin').length <= 1) {
        throw lastAdminError();
      }
      u.role = role;
      for (const [key, session] of memorySessions.entries()) {
        if (String(session.userId) === String(userId)) memorySessions.delete(key);
      }
    }
    return publicUser(u ?? null);
  }
  return inTransaction(async (client) => {
    await lockAdminMutations(client);
    const { rows: targetRows } = await client.query(
      'SELECT role FROM users WHERE id = $1 FOR UPDATE',
      [userId],
    );
    if (!targetRows[0]) return null;
    if (targetRows[0].role === 'admin' && role !== 'admin') {
      const { rows: adminRows } = await client.query(
        'SELECT COUNT(*)::int AS count FROM users WHERE role = $1',
        ['admin'],
      );
      if (adminRows[0].count <= 1) throw lastAdminError();
    }
    const { rows } = await client.query(
      'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role, must_change_password, created_at',
      [role, userId],
    );
    if (!rows[0]) return null;
    await client.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
    return publicUser(internalUser(rows[0]));
  });
}

export async function deleteUser(userId) {
  if (!pool) {
    const idx = memoryUsers.findIndex((x) => String(x.id) === String(userId));
    if (idx < 0) return false;
    if (memoryUsers[idx].role === 'admin'
      && memoryUsers.filter((user) => user.role === 'admin').length <= 1) {
      throw lastAdminError();
    }
    memoryUsers.splice(idx, 1);
    for (const [key, s] of memorySessions) if (String(s.userId) === String(userId)) memorySessions.delete(key);
    return true;
  }
  return inTransaction(async (client) => {
    await lockAdminMutations(client);
    const { rows: targetRows } = await client.query(
      'SELECT role FROM users WHERE id = $1 FOR UPDATE',
      [userId],
    );
    if (!targetRows[0]) return false;
    if (targetRows[0].role === 'admin') {
      const { rows: adminRows } = await client.query(
        'SELECT COUNT(*)::int AS count FROM users WHERE role = $1',
        ['admin'],
      );
      if (adminRows[0].count <= 1) throw lastAdminError();
    }
    const { rowCount } = await client.query('DELETE FROM users WHERE id = $1', [userId]);
    return rowCount > 0;
  });
}

export async function countAdmins() {
  const users = await listUsers();
  return users.filter((u) => u.role === 'admin').length;
}

export async function deleteSession(token) {
  if (!token) return;
  if (!pool) { memorySessions.delete(hashToken(token)); return; }
  await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
}

export async function deleteAllSessionsForUser(userId) {
  if (!pool) {
    for (const [key, s] of memorySessions.entries()) if (String(s.userId) === String(userId)) memorySessions.delete(key);
    return;
  }
  await pool.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
}

export async function getEnrollmentsByUserId(userId) {
  if (!pool) {
    return memoryEnrollments
      .filter((e) => String(e.userId) === String(userId))
      .map((e) => ({
        ref: e.ref,
        courseSlug: e.courseSlug,
        courseTitle: courses.find((c) => c.slug === e.courseSlug)?.title ?? e.courseSlug,
        name: e.name,
        email: e.email,
        phone: e.phone,
        cohort: e.cohort,
        createdAt: e.createdAt,
      }));
  }
  const { rows } = await pool.query(
    `SELECT e.ref, e.course_slug, e.name, e.email, e.phone, e.cohort, e.created_at, c.title AS course_title
     FROM enrollments e JOIN courses c ON c.slug = e.course_slug
     WHERE e.user_id = $1 ORDER BY e.created_at DESC`,
    [userId],
  );
  return rows.map((r) => ({
    ref: r.ref, courseSlug: r.course_slug, courseTitle: r.course_title,
    name: r.name, email: r.email, phone: r.phone, cohort: r.cohort, createdAt: r.created_at,
  }));
}

// ---- site settings ------------------------------------------------------------------
export async function getSettings() {
  if (!pool) return structuredClone(memorySettings);
  const { rows } = await pool.query('SELECT value FROM settings WHERE key = $1', ['site']);
  const stored = rows[0]?.value && typeof rows[0].value === 'object' ? rows[0].value : {};
  return { ...structuredClone(defaultSettings), ...stored };
}

export async function upsertSettings(value) {
  if (!pool) {
    for (const k of Object.keys(memorySettings)) delete memorySettings[k];
    Object.assign(memorySettings, structuredClone(value));
    return structuredClone(memorySettings);
  }
  await pool.query(
    `INSERT INTO settings (key, value, updated_at) VALUES ('site', $1, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [JSON.stringify(value)],
  );
  return value;
}

// ---- admin CRUD: courses ---------------------------------------------------------------
const COURSE_COLS = 'slug,title,track,level,duration_weeks,lessons,format,price_inr,rating,students,description,outcomes,syllabus,image,modules,prerequisites,who_for,tools,projects,career_roles';
const courseParams = (c) => [
  c.slug, c.title, c.track, c.level, c.durationWeeks, c.lessons, c.format, c.priceInr,
  c.rating, c.students, c.description, JSON.stringify(c.outcomes || []), JSON.stringify(c.syllabus || []),
  c.image || '', JSON.stringify(c.modules || []), JSON.stringify(c.prerequisites || []),
  JSON.stringify(c.whoFor || []), JSON.stringify(c.tools || []), JSON.stringify(c.projects || []),
  JSON.stringify(c.careerRoles || []),
];

export async function createCourse(c) {
  if (!pool) { courses.push({ ...c }); return { ...c }; }
  const { rows } = await pool.query(
    `INSERT INTO courses (${COURSE_COLS}) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) RETURNING *`,
    courseParams(c),
  );
  return mapCourse(rows[0]);
}

export async function updateCourse(slug, c) {
  if (!pool) {
    const found = courses.find((x) => x.slug === slug);
    if (!found) return null;
    Object.assign(found, c, { slug });
    return { ...found };
  }
  const { rows } = await pool.query(
    `UPDATE courses SET title=$2,track=$3,level=$4,duration_weeks=$5,lessons=$6,format=$7,price_inr=$8,
     rating=$9,students=$10,description=$11,outcomes=$12,syllabus=$13,image=$14,modules=$15,
     prerequisites=$16,who_for=$17,tools=$18,projects=$19,career_roles=$20 WHERE slug=$1 RETURNING *`,
    [slug, ...courseParams({ ...c, slug }).slice(1)],
  );
  return rows[0] ? mapCourse(rows[0]) : null;
}

export async function deleteCourse(slug) {
  if (!pool) {
    const idx = courses.findIndex((x) => x.slug === slug);
    if (idx >= 0) courses.splice(idx, 1);
    for (let i = memoryEnrollments.length - 1; i >= 0; i -= 1) {
      if (memoryEnrollments[i].courseSlug === slug) memoryEnrollments.splice(i, 1);
    }
    return idx >= 0;
  }
  return inTransaction(async (client) => {
    await client.query('DELETE FROM enrollments WHERE course_slug = $1', [slug]);
    const { rowCount } = await client.query('DELETE FROM courses WHERE slug = $1', [slug]);
    return rowCount > 0;
  });
}

// ---- admin CRUD: services ---------------------------------------------------------------
const SERVICE_COLS = 'slug,icon,title,subtitle,description,points,tag,details,deliverables,timeline,engagement_format,standards,who_for,sample_outcome';
const serviceParams = (s) => [
  s.slug, s.icon, s.title, s.subtitle, s.description, JSON.stringify(s.points || []), s.tag || '',
  JSON.stringify(s.details || []), JSON.stringify(s.deliverables || []), s.timeline || '',
  s.format || '', JSON.stringify(s.standards || []), s.whoFor || '', s.sampleOutcome || '',
];

export async function createService(s) {
  if (!pool) { services.push({ ...s }); return { ...s }; }
  const { rows } = await pool.query(
    `INSERT INTO services (${SERVICE_COLS}) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
    serviceParams(s),
  );
  return mapService(rows[0]);
}

export async function updateService(slug, s) {
  if (!pool) {
    const found = services.find((x) => x.slug === slug);
    if (!found) return null;
    Object.assign(found, s, { slug });
    return { ...found };
  }
  const { rows } = await pool.query(
    `UPDATE services SET icon=$2,title=$3,subtitle=$4,description=$5,points=$6,tag=$7,details=$8,
     deliverables=$9,timeline=$10,engagement_format=$11,standards=$12,who_for=$13,sample_outcome=$14
     WHERE slug=$1 RETURNING *`,
    [slug, ...serviceParams({ ...s, slug }).slice(1)],
  );
  return rows[0] ? mapService(rows[0]) : null;
}

export async function deleteService(slug) {
  if (!pool) {
    const idx = services.findIndex((x) => x.slug === slug);
    if (idx >= 0) services.splice(idx, 1);
    return idx >= 0;
  }
  const { rowCount } = await pool.query('DELETE FROM services WHERE slug = $1', [slug]);
  return rowCount > 0;
}

// ---- admin CRUD: articles ---------------------------------------------------------------
const ARTICLE_COLS = 'slug,title,category,excerpt,author,published_on,read_minutes,tags,featured,content';
const articleParams = (a) => [
  a.slug, a.title, a.category, a.excerpt, a.author, a.date, a.readMinutes,
  JSON.stringify(a.tags || []), Boolean(a.featured), JSON.stringify(a.content || []),
];

export async function createArticle(a) {
  if (!pool) { articles.push({ ...a }); return { ...a }; }
  const { rows } = await pool.query(
    `INSERT INTO articles (${ARTICLE_COLS}) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    articleParams(a),
  );
  return mapArticle(rows[0]);
}

export async function updateArticle(slug, a) {
  if (!pool) {
    const found = articles.find((x) => x.slug === slug);
    if (!found) return null;
    Object.assign(found, a, { slug });
    return { ...found };
  }
  const { rows } = await pool.query(
    `UPDATE articles SET title=$2,category=$3,excerpt=$4,author=$5,published_on=$6,read_minutes=$7,
     tags=$8,featured=$9,content=$10 WHERE slug=$1 RETURNING *`,
    [slug, ...articleParams({ ...a, slug }).slice(1)],
  );
  return rows[0] ? mapArticle(rows[0]) : null;
}

export async function deleteArticle(slug) {
  if (!pool) {
    const idx = articles.findIndex((x) => x.slug === slug);
    if (idx >= 0) articles.splice(idx, 1);
    return idx >= 0;
  }
  const { rowCount } = await pool.query('DELETE FROM articles WHERE slug = $1', [slug]);
  return rowCount > 0;
}

// ---- admin: enrolments & leads -----------------------------------------------------------
const mapLead = (r) => ({
  id: r.id, ref: r.ref, name: r.name, email: r.email, company: r.company || '',
  interest: r.interest, message: r.message || '', status: r.status || 'new',
  createdAt: r.createdAt ?? r.created_at ?? null,
});

export async function listEnrollmentsAdmin() {
  if (!pool) {
    return [...memoryEnrollments].reverse().map((e) => ({
      ref: e.ref,
      courseSlug: e.courseSlug,
      courseTitle: courses.find((c) => c.slug === e.courseSlug)?.title ?? e.courseSlug,
      name: e.name,
      email: e.email,
      phone: e.phone,
      cohort: e.cohort,
      createdAt: e.createdAt,
    }));
  }
  const { rows } = await pool.query(
    `SELECT e.ref, e.course_slug, e.name, e.email, e.phone, e.cohort, e.created_at, c.title AS course_title
     FROM enrollments e LEFT JOIN courses c ON c.slug = e.course_slug ORDER BY e.created_at DESC`,
  );
  return rows.map((r) => ({
    ref: r.ref, courseSlug: r.course_slug, courseTitle: r.course_title || r.course_slug,
    name: r.name, email: r.email, phone: r.phone, cohort: r.cohort, createdAt: r.created_at,
  }));
}

export async function updateEnrollment(ref, data) {
  const fields = {};
  for (const k of ['name', 'email', 'phone', 'cohort']) {
    if (data[k] !== undefined) fields[k] = data[k];
  }
  if (!Object.keys(fields).length) return listEnrollmentsAdmin().then((l) => l.find((e) => e.ref === ref) ?? null);
  if (!pool) {
    const e = memoryEnrollments.find((x) => x.ref === ref);
    if (!e) return null;
    Object.assign(e, fields);
    return { ...e, courseTitle: courses.find((c) => c.slug === e.courseSlug)?.title ?? e.courseSlug };
  }
  const sets = [];
  const vals = [ref];
  const colMap = { name: 'name', email: 'email', phone: 'phone', cohort: 'cohort' };
  let i = 2;
  for (const [k, col] of Object.entries(colMap)) {
    if (fields[k] !== undefined) { sets.push(`${col} = $${i}`); vals.push(fields[k]); i += 1; }
  }
  const { rows } = await pool.query(
    `UPDATE enrollments SET ${sets.join(', ')} WHERE ref = $1
     RETURNING ref, course_slug, name, email, phone, cohort, created_at`,
    vals,
  );
  if (!rows[0]) return null;
  const r = rows[0];
  const { rows: c } = await pool.query('SELECT title FROM courses WHERE slug = $1', [r.course_slug]);
  return {
    ref: r.ref, courseSlug: r.course_slug, courseTitle: c[0]?.title || r.course_slug,
    name: r.name, email: r.email, phone: r.phone, cohort: r.cohort, createdAt: r.created_at,
  };
}

export async function deleteEnrollment(ref) {
  if (!pool) {
    const idx = memoryEnrollments.findIndex((e) => e.ref === ref);
    if (idx >= 0) memoryEnrollments.splice(idx, 1);
    return idx >= 0;
  }
  const { rowCount } = await pool.query('DELETE FROM enrollments WHERE ref = $1', [ref]);
  return rowCount > 0;
}

export async function listLeadsAdmin() {
  if (!pool) return [...memoryLeads].reverse().map((l) => mapLead(l));
  const { rows } = await pool.query('SELECT * FROM leads ORDER BY created_at DESC');
  return rows.map(mapLead);
}

export async function updateLead(id, fields = {}) {
  const allowed = ['name', 'email', 'company', 'interest', 'message', 'status'];
  const clean = {};
  for (const k of allowed) if (fields[k] !== undefined) clean[k] = fields[k];
  if (!Object.keys(clean).length) return null;
  if (!pool) {
    const lead = memoryLeads.find((l) => l.id === Number(id));
    if (!lead) return null;
    Object.assign(lead, clean);
    return mapLead(lead);
  }
  const sets = [];
  const vals = [id];
  let i = 2;
  for (const [k, v] of Object.entries(clean)) { sets.push(`${k} = $${i}`); vals.push(v); i += 1; }
  const { rows } = await pool.query(`UPDATE leads SET ${sets.join(', ')} WHERE id = $1 RETURNING *`, vals);
  return rows[0] ? mapLead(rows[0]) : null;
}

export async function deleteLead(id) {
  if (!pool) {
    const idx = memoryLeads.findIndex((l) => l.id === Number(id));
    if (idx >= 0) memoryLeads.splice(idx, 1);
    return idx >= 0;
  }
  const { rowCount } = await pool.query('DELETE FROM leads WHERE id = $1', [id]);
  return rowCount > 0;
}

const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'closed'];
const OVERVIEW_MONTHS = 12;
const DAY_MS = 24 * 60 * 60 * 1000;

function monthKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function recentMonthKeys(now = new Date()) {
  return Array.from({ length: OVERVIEW_MONTHS }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - OVERVIEW_MONTHS + index + 1, 1));
    return monthKey(date);
  });
}

function countRecentPeriods(items, now = Date.now()) {
  return items.reduce((counts, item) => {
    const createdAt = new Date(item.createdAt).getTime();
    if (!Number.isFinite(createdAt)) return counts;
    if (createdAt >= now - 30 * DAY_MS) counts.last30Days += 1;
    else if (createdAt >= now - 60 * DAY_MS) counts.previous30Days += 1;
    return counts;
  }, { last30Days: 0, previous30Days: 0 });
}

export async function getOverview() {
  if (!pool) {
    const months = recentMonthKeys();
    const countByMonth = (items, month) => items.filter((item) => monthKey(item.createdAt) === month).length;
    const enrollmentCounts = new Map();
    for (const enrollment of memoryEnrollments) {
      enrollmentCounts.set(enrollment.courseSlug, (enrollmentCounts.get(enrollment.courseSlug) || 0) + 1);
    }
    const trackCounts = new Map();
    for (const course of courses) {
      trackCounts.set(course.track, (trackCounts.get(course.track) || 0) + 1);
    }
    const interestCounts = new Map();
    for (const lead of memoryLeads) {
      interestCounts.set(lead.interest, (interestCounts.get(lead.interest) || 0) + 1);
    }

    return {
      courses: courses.length, services: services.length, articles: articles.length,
      users: memoryUsers.length, enrollments: memoryEnrollments.length, leads: memoryLeads.length,
      periods: {
        enrollments: countRecentPeriods(memoryEnrollments),
        leads: countRecentPeriods(memoryLeads),
        users: countRecentPeriods(memoryUsers),
      },
      monthlyActivity: months.map((month) => ({
        month,
        enrollments: countByMonth(memoryEnrollments, month),
        leads: countByMonth(memoryLeads, month),
        users: countByMonth(memoryUsers, month),
      })),
      leadPipeline: LEAD_STATUSES.map((status) => ({
        status,
        count: memoryLeads.filter((lead) => lead.status === status).length,
      })),
      leadInterests: [...interestCounts].map(([interest, count]) => ({ interest, count }))
        .sort((a, b) => b.count - a.count || a.interest.localeCompare(b.interest)).slice(0, 6),
      topCourses: [...enrollmentCounts].map(([slug, count]) => ({
        slug,
        title: courses.find((course) => course.slug === slug)?.title || slug,
        count,
      })).sort((a, b) => b.count - a.count || a.title.localeCompare(b.title)).slice(0, 6),
      courseTracks: [...trackCounts].map(([track, count]) => ({ track, count }))
        .sort((a, b) => b.count - a.count || a.track.localeCompare(b.track)).slice(0, 6),
      recentEnrollments: [...memoryEnrollments].reverse().slice(0, 5).map((e) => ({
        ref: e.ref,
        courseSlug: e.courseSlug,
        courseTitle: courses.find((c) => c.slug === e.courseSlug)?.title ?? e.courseSlug,
        name: e.name,
        email: e.email,
        cohort: e.cohort,
        createdAt: e.createdAt,
      })),
      recentLeads: [...memoryLeads].reverse().slice(0, 5).map(mapLead),
    };
  }

  const [
    totalsResult, monthlyResult, periodResult, pipelineResult, interestsResult,
    coursesResult, tracksResult, enrollmentsResult, leadsResult,
  ] = await Promise.all([
    pool.query(`SELECT
      (SELECT COUNT(*)::int FROM courses) AS courses,
      (SELECT COUNT(*)::int FROM services) AS services,
      (SELECT COUNT(*)::int FROM articles) AS articles,
      (SELECT COUNT(*)::int FROM users) AS users,
      (SELECT COUNT(*)::int FROM enrollments) AS enrollments,
      (SELECT COUNT(*)::int FROM leads) AS leads`),
    pool.query(`WITH months AS (
      SELECT generate_series(
        date_trunc('month', now()) - INTERVAL '11 months',
        date_trunc('month', now()),
        INTERVAL '1 month'
      ) AS month
    ), enrollment_activity AS (
      SELECT date_trunc('month', created_at) AS month, COUNT(*)::int AS count
      FROM enrollments
      WHERE created_at >= date_trunc('month', now()) - INTERVAL '11 months'
      GROUP BY 1
    ), lead_activity AS (
      SELECT date_trunc('month', created_at) AS month, COUNT(*)::int AS count
      FROM leads
      WHERE created_at >= date_trunc('month', now()) - INTERVAL '11 months'
      GROUP BY 1
    ), user_activity AS (
      SELECT date_trunc('month', created_at) AS month, COUNT(*)::int AS count
      FROM users
      WHERE created_at >= date_trunc('month', now()) - INTERVAL '11 months'
      GROUP BY 1
    )
    SELECT to_char(months.month, 'YYYY-MM') AS month,
      COALESCE(enrollment_activity.count, 0)::int AS enrollments,
      COALESCE(lead_activity.count, 0)::int AS leads,
      COALESCE(user_activity.count, 0)::int AS users
    FROM months
    LEFT JOIN enrollment_activity USING (month)
    LEFT JOIN lead_activity USING (month)
    LEFT JOIN user_activity USING (month)
    ORDER BY months.month`),
    pool.query(`SELECT
      (SELECT COUNT(*)::int FROM enrollments WHERE created_at >= now() - INTERVAL '30 days') AS enrollments_current,
      (SELECT COUNT(*)::int FROM enrollments WHERE created_at >= now() - INTERVAL '60 days' AND created_at < now() - INTERVAL '30 days') AS enrollments_previous,
      (SELECT COUNT(*)::int FROM leads WHERE created_at >= now() - INTERVAL '30 days') AS leads_current,
      (SELECT COUNT(*)::int FROM leads WHERE created_at >= now() - INTERVAL '60 days' AND created_at < now() - INTERVAL '30 days') AS leads_previous,
      (SELECT COUNT(*)::int FROM users WHERE created_at >= now() - INTERVAL '30 days') AS users_current,
      (SELECT COUNT(*)::int FROM users WHERE created_at >= now() - INTERVAL '60 days' AND created_at < now() - INTERVAL '30 days') AS users_previous`),
    pool.query('SELECT status, COUNT(*)::int AS count FROM leads GROUP BY status'),
    pool.query('SELECT interest, COUNT(*)::int AS count FROM leads GROUP BY interest ORDER BY count DESC, interest ASC LIMIT 6'),
    pool.query(`SELECT e.course_slug AS slug, COALESCE(c.title, e.course_slug) AS title,
      COUNT(*)::int AS count
      FROM enrollments e LEFT JOIN courses c ON c.slug = e.course_slug
      GROUP BY e.course_slug, c.title
      ORDER BY count DESC, title ASC LIMIT 6`),
    pool.query('SELECT track, COUNT(*)::int AS count FROM courses GROUP BY track ORDER BY count DESC, track ASC LIMIT 6'),
    pool.query(`SELECT e.ref, e.course_slug, e.name, e.email, e.cohort, e.created_at, c.title AS course_title
      FROM enrollments e LEFT JOIN courses c ON c.slug = e.course_slug
      ORDER BY e.created_at DESC LIMIT 5`),
    pool.query('SELECT * FROM leads ORDER BY created_at DESC LIMIT 5'),
  ]);
  const totals = totalsResult.rows[0];
  const periods = periodResult.rows[0];
  const leadPipeline = LEAD_STATUSES.map((status) => ({
    status,
    count: pipelineResult.rows.find((row) => row.status === status)?.count || 0,
  }));
  const recentEnrollments = enrollmentsResult.rows.map((r) => ({
    ref: r.ref, courseSlug: r.course_slug, courseTitle: r.course_title || r.course_slug,
    name: r.name, email: r.email, cohort: r.cohort, createdAt: r.created_at,
  }));
  const recentLeads = leadsResult.rows.map(mapLead);
  return {
    ...totals,
    periods: {
      enrollments: { last30Days: periods.enrollments_current, previous30Days: periods.enrollments_previous },
      leads: { last30Days: periods.leads_current, previous30Days: periods.leads_previous },
      users: { last30Days: periods.users_current, previous30Days: periods.users_previous },
    },
    monthlyActivity: monthlyResult.rows,
    leadPipeline,
    leadInterests: interestsResult.rows,
    topCourses: coursesResult.rows,
    courseTracks: tracksResult.rows,
    recentEnrollments,
    recentLeads,
  };
}
