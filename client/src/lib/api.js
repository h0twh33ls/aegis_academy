import { fallbackCourses, fallbackServices, fallbackArticles } from '../data/fallback.js';

const BASE = import.meta.env.VITE_API_BASE || '';

async function getJson(path, token) {
  // One retry absorbs the common dev race where the API is still booting
  // when the page (and its Vite proxy) first asks for data.
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const headers = { Accept: 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${BASE}${path}`, { headers });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body.ok === false) throw new Error(body.error || `Request failed (${res.status})`);
      return body;
    } catch (err) {
      lastError = err;
      if (attempt === 0 && !token) await new Promise((r) => setTimeout(r, 800));
      else break;
    }
  }
  throw lastError;
}

async function postJson(path, payload, token) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.ok === false) throw new Error(body.error || `Request failed (${res.status})`);
  return body;
}

/** Catalogue reads fall back to bundled data so the page is never blank. */
export async function fetchCourses(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.track && filters.track !== 'All') params.set('track', filters.track);
    if (filters.level && filters.level !== 'All') params.set('level', filters.level);
    if (filters.search) params.set('search', filters.search);
    const qs = params.toString();
    const { data } = await getJson(`/api/courses${qs ? `?${qs}` : ''}`);
    return { courses: data, live: true };
  } catch {
    const q = (filters.search || '').toLowerCase();
    const courses = fallbackCourses.filter((c) =>
      (!filters.track || filters.track === 'All' || c.track === filters.track) &&
      (!filters.level || filters.level === 'All' || c.level === filters.level) &&
      (!q || `${c.title} ${c.track} ${c.description}`.toLowerCase().includes(q)),
    );
    return { courses, live: false };
  }
}

export async function fetchServices() {
  try {
    const { data } = await getJson('/api/services');
    return { services: data?.length ? data : fallbackServices, live: true };
  } catch {
    return { services: fallbackServices, live: false };
  }
}

/** Writes go to the API (Postgres). Errors are surfaced, never silently faked. */
export const submitLead = (payload) => postJson('/api/leads', payload);
export const submitEnrollment = (payload) => postJson('/api/enrollments', payload);

/** Single-course detail. Falls back to a synthesised outline from the bundled catalogue. */
export async function fetchCourse(slug) {
  try {
    const { data } = await getJson(`/api/courses/${encodeURIComponent(slug)}`);
    return { course: data, live: true };
  } catch {
    const base = fallbackCourses.find((c) => c.slug === slug);
    if (!base) return { course: null, live: false };
    const outcomes = base.outcomes || [];
    const course = {
      ...base,
      image: base.image || `/images/courses/${base.slug}.jpg`,
      modules: (base.syllabus || []).map((title, i) => ({
        title,
        duration: `Module ${i + 1}`,
        topics: [title, outcomes[i % Math.max(1, outcomes.length)] || title],
        lab: 'Guided lab in the Aegis cyber range — mentor reviewed',
      })),
      prerequisites: ['See the full course page on the live server for detailed prerequisites.'],
      whoFor: [],
      tools: [],
      projects: outcomes,
      careerRoles: [],
    };
    return { course, live: false };
  }
}

/** Articles & research — API first, bundled fallback for catalogue reads. */
export async function fetchArticles(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.category && filters.category !== 'All') params.set('category', filters.category);
    if (filters.search) params.set('search', filters.search);
    const qs = params.toString();
    const { data } = await getJson(`/api/articles${qs ? `?${qs}` : ''}`);
    return { articles: data, live: true };
  } catch {
    const q = (filters.search || '').toLowerCase();
    const list = fallbackArticles.filter((a) =>
      (!filters.category || filters.category === 'All' || a.category === filters.category) &&
      (!q || `${a.title} ${a.excerpt} ${(a.tags || []).join(' ')}`.toLowerCase().includes(q)),
    );
    return { articles: list, live: false };
  }
}

export async function fetchArticle(slug) {
  try {
    const { data } = await getJson(`/api/articles/${encodeURIComponent(slug)}`);
    return { article: data, live: true };
  } catch {
    return { article: fallbackArticles.find((a) => a.slug === slug) ?? null, live: false };
  }
}

/** Auth — always against the API; errors are surfaced to the user. */
export const registerUser = (payload) => postJson('/api/auth/register', payload);
export const loginUser = (payload) => postJson('/api/auth/login', payload);
export const fetchMe = (token) => getJson('/api/auth/me', token);
export const logoutUser = (token) => postJson('/api/auth/logout', {}, token);
export const fetchMyEnrollments = (token) => getJson('/api/me/enrollments', token);

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
