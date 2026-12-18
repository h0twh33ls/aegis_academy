import pg from 'pg';
import { services, courses, articles } from './seedData.js';
import { DEMO_USER, hashPassword, hashToken, newSessionToken, SESSION_TTL_MS } from './auth.js';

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
      ssl: isNeon ? { rejectUnauthorized: false } : false,
      max: 5,
    })
  : null;

export const dbMode = pool ? 'postgres' : 'memory';

// ---- in-memory fallback store -------------------------------------------------
const memoryEnrollments = [];
const memoryLeads = [];
const memoryUsers = []; // {id,name,email,passwordHash,createdAt}
const memorySessions = new Map(); // tokenHash -> {userId, expiresAt}
let memorySeq = 0;
let memoryUserSeq = 0;
const nextRef = (prefix) => `${prefix}-${Date.now().toString(36).toUpperCase()}-${(++memorySeq).toString().padStart(3, '0')}`;

// ---- schema + seed (Postgres) --------------------------------------------------
export async function initDb() {
  if (!pool) {
    await seedDemoUser();
    console.warn('[db] DATABASE_URL not set — using in-memory store (demo only, data resets on restart).');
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
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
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
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id SERIAL PRIMARY KEY,
      token_hash TEXT UNIQUE NOT NULL,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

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
  await seedDemoUser();
  console.log('[db] PostgreSQL connected'+(isNeon ? ' (Neon)' : ' (local)')+' — schema ready & seeded.');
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
  if (!pool) return services;
  const { rows } = await pool.query('SELECT * FROM services ORDER BY slug');
  // Preserve catalogue order regardless of slug ordering.
  const bySlug = new Map(rows.map((r) => [r.slug, mapService(r)]));
  return services.map((s) => bySlug.get(s.slug) ?? s).filter(Boolean);
}

export async function createEnrollment(data) {
  const ref = nextRef('AEG-ENR');
  if (!pool) {
    memoryEnrollments.push({ ...data, ref, createdAt: new Date().toISOString() });
    return { ref };
  }
  await pool.query(
    'INSERT INTO enrollments (ref, course_slug, name, email, phone, cohort) VALUES ($1,$2,$3,$4,$5,$6)',
    [ref, data.courseSlug, data.name, data.email, data.phone ?? '', data.cohort ?? ''],
  );
  return { ref };
}

export async function createLead(data) {
  const ref = nextRef('AEG-LEAD');
  if (!pool) {
    memoryLeads.push({ ref, ...data });
    return { ref };
  }
  await pool.query(
    'INSERT INTO leads (ref, name, email, company, interest, message) VALUES ($1,$2,$3,$4,$5,$6)',
    [ref, data.name, data.email, data.company ?? '', data.interest, data.message ?? ''],
  );
  return { ref };
}

export async function getStats() {
  if (!pool) {
    return {
      courses: courses.length, services: services.length,
      enrollments: memoryEnrollments.length, leads: memoryLeads.length,
    };
  }
  const [{ rows: e }, { rows: l }] = await Promise.all([
    pool.query('SELECT COUNT(*)::int AS n FROM enrollments'),
    pool.query('SELECT COUNT(*)::int AS n FROM leads'),
  ]);
  return { courses: courses.length, services: services.length, enrollments: e[0].n, leads: l[0].n };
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
const publicUser = (u) => (u ? { id: u.id, name: u.name, email: u.email, createdAt: u.createdAt ?? u.created_at ?? null } : null);
const internalUser = (r) => (r ? { id: r.id, name: r.name, email: r.email, passwordHash: r.password_hash, createdAt: r.created_at } : null);

export async function findUserByEmail(email) {
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!pool) return memoryUsers.find((u) => u.email === cleanEmail) ?? null;
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [cleanEmail]);
  return rows[0] ? internalUser(rows[0]) : null;
}

export async function createUser({ name, email, passwordHash }) {
  const cleanEmail = String(email).toLowerCase().trim();
  if (!pool) {
    const user = { id: ++memoryUserSeq, name, email: cleanEmail, passwordHash, createdAt: new Date().toISOString() };
    memoryUsers.push(user);
    return publicUser(user);
  }
  const { rows } = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1,$2,$3) RETURNING *',
    [name, cleanEmail, passwordHash],
  );
  return publicUser(internalUser(rows[0]));
}

export async function seedDemoUser() {
  const existing = await findUserByEmail(DEMO_USER.email);
  if (existing) return existing;
  return createUser({ name: DEMO_USER.name, email: DEMO_USER.email, passwordHash: hashPassword(DEMO_USER.password) });
}

export async function createSession(userId) {
  const token = newSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  if (!pool) {
    memorySessions.set(hashToken(token), { userId, expiresAt: expiresAt.getTime() });
    return token;
  }
  await pool.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1,$2,$3)', [hashToken(token), userId, expiresAt]);
  return token;
}

export async function getUserByToken(token) {
  if (!token) return null;
  const tokenHash = hashToken(token);
  if (!pool) {
    const session = memorySessions.get(tokenHash);
    if (!session || session.expiresAt < Date.now()) return null;
    return publicUser(memoryUsers.find((u) => u.id === session.userId) ?? null);
  }
  const { rows } = await pool.query(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [tokenHash],
  );
  return rows[0] ? publicUser(internalUser(rows[0])) : null;
}

export async function deleteSession(token) {
  if (!token) return;
  if (!pool) { memorySessions.delete(hashToken(token)); return; }
  await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
}

export async function getEnrollmentsByEmail(email) {
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!pool) {
    return memoryEnrollments
      .filter((e) => e.email.toLowerCase() === cleanEmail)
      .map((e) => ({ ...e, courseTitle: courses.find((c) => c.slug === e.courseSlug)?.title ?? e.courseSlug }));
  }
  const { rows } = await pool.query(
    `SELECT e.ref, e.course_slug, e.name, e.email, e.phone, e.cohort, e.created_at, c.title AS course_title
     FROM enrollments e JOIN courses c ON c.slug = e.course_slug
     WHERE lower(e.email) = $1 ORDER BY e.created_at DESC`,
    [cleanEmail],
  );
  return rows.map((r) => ({
    ref: r.ref, courseSlug: r.course_slug, courseTitle: r.course_title,
    name: r.name, email: r.email, phone: r.phone, cohort: r.cohort, createdAt: r.created_at,
  }));
}
