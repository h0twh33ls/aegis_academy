const BASE = import.meta.env.VITE_API_BASE || '';
const CSRF_KEY = 'aegis_csrf';
const REQUEST_TIMEOUT_MS = 15000;
let sessionExpiredHandler = null;

export class ApiError extends Error {
  constructor(message, { status = 0, fields = {} } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = handler;
  return () => {
    if (sessionExpiredHandler === handler) sessionExpiredHandler = null;
  };
}

/** Store the CSRF token issued at login/register; sent on every mutation. */
export function setCsrfToken(token) {
  if (token) localStorage.setItem(CSRF_KEY, token);
  else localStorage.removeItem(CSRF_KEY);
}

function csrfHeaders() {
  const token = localStorage.getItem(CSRF_KEY);
  return token ? { 'x-csrf-token': token } : {};
}

async function request(path, options, handleResponse) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${BASE}${path}`, {
      ...options,
      credentials: 'include',
      signal: controller.signal,
    });
    return handleResponse ? await handleResponse(response) : response;
  } catch (error) {
    if (error.name === 'AbortError') throw new ApiError('Request timed out. Please try again.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function isSessionRoute(path) {
  return path.startsWith('/api/admin/')
    || path.startsWith('/api/me/')
    || path === '/api/auth/change-password';
}

async function readResponse(path, res) {
  let body;
  try {
    body = await res.json();
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Invalid response from server.', { status: res.status });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError('Invalid response from server.', { status: res.status });
  }
  if (body.csrfToken) setCsrfToken(body.csrfToken);
  if (!res.ok || body.ok === false) {
    if (res.status === 401 && isSessionRoute(path)) sessionExpiredHandler?.();
    throw new ApiError(body.error || `Request failed (${res.status})`, {
      status: res.status,
      fields: body.fields || {},
    });
  }
  return body;
}

async function getJson(path) {
  // One retry absorbs the common dev race where the API is still booting
  // when the page (and its Vite proxy) first asks for data.
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await request(path, {
        headers: { Accept: 'application/json' },
      }, (res) => readResponse(path, res));
    } catch (err) {
      lastError = err;
      if (err instanceof ApiError) break;
      if (attempt === 0) await new Promise((r) => setTimeout(r, 800));
      else break;
    }
  }
  throw lastError;
}

async function sendJson(path, method, payload) {
  return request(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...csrfHeaders(),
    },
    body: JSON.stringify(payload ?? {}),
  }, (res) => readResponse(path, res));
}

const postJson = (path, payload) => sendJson(path, 'POST', payload);
const patchJson = (path, payload) => sendJson(path, 'PATCH', payload);
const deleteJson = (path) => sendJson(path, 'DELETE');

/** Catalogue reads — live API data only, no bundled mock content. */
export async function fetchCourses(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.track && filters.track !== 'All') params.set('track', filters.track);
    if (filters.level && filters.level !== 'All') params.set('level', filters.level);
    if (filters.search) params.set('search', filters.search);
    const qs = params.toString();
    const { data } = await getJson(`/api/courses${qs ? `?${qs}` : ''}`);
    return { courses: data ?? [], live: true };
  } catch {
    return { courses: [], live: false };
  }
}

export async function fetchServices() {
  try {
    const { data } = await getJson('/api/services');
    return { services: data ?? [], live: true };
  } catch {
    return { services: [], live: false };
  }
}

/** Public site settings — cached for the session; admin edits apply on reload. */
let settingsPromise = null;
export function fetchSettings() {
  if (!settingsPromise) {
    settingsPromise = getJson('/api/settings')
      .then((b) => b.data ?? {})
      .catch(() => ({}));
  }
  return settingsPromise;
}

/** Writes go to the API. Errors are surfaced, never silently faked. */
export const submitLead = (payload) => postJson('/api/leads', payload);
export const submitEnrollment = (payload) => postJson('/api/enrollments', payload);

export async function fetchCourse(slug) {
  try {
    const { data } = await getJson(`/api/courses/${encodeURIComponent(slug)}`);
    return { course: data, live: true };
  } catch {
    return { course: null, live: false };
  }
}

export async function fetchArticles(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.category && filters.category !== 'All') params.set('category', filters.category);
    if (filters.search) params.set('search', filters.search);
    const qs = params.toString();
    const { data } = await getJson(`/api/articles${qs ? `?${qs}` : ''}`);
    return { articles: data ?? [], live: true };
  } catch {
    return { articles: [], live: false };
  }
}

export async function fetchArticle(slug) {
  try {
    const { data } = await getJson(`/api/articles/${encodeURIComponent(slug)}`);
    return { article: data, live: true };
  } catch {
    return { article: null, live: false };
  }
}

/** Auth — cookie session + CSRF token, always against the API. */
export const registerUser = (payload) => postJson('/api/auth/register', payload);
export const loginUser = (payload) => postJson('/api/auth/login', payload);
export const fetchMe = () => getJson('/api/auth/me');
export const logoutUser = () => postJson('/api/auth/logout');
export const fetchMyEnrollments = () => getJson('/api/me/enrollments');

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

// ---------------------------------------------------------------------------
// Admin API — every call requires an admin session + CSRF token (handled above)
// ---------------------------------------------------------------------------

export const adminOverview = () => getJson('/api/admin/overview').then((b) => b.data);
export const adminSettings = () => getJson('/api/admin/settings').then((b) => b.data);
export const saveAdminSettings = (payload) => patchJson('/api/admin/settings', payload).then((b) => b.data);

export const adminUsers = () => getJson('/api/admin/users').then((b) => b.data ?? []);
export const createAdminUser = (payload) => postJson('/api/admin/users', payload).then((b) => b.data);
export const updateAdminUserRole = (id, role) => patchJson(`/api/admin/users/${id}`, { role }).then((b) => b.data);
export const deleteAdminUser = (id) => deleteJson(`/api/admin/users/${id}`);

const adminItem = (path) => ({
  list: () => getJson(`/api/admin/${path}`).then((b) => b.data ?? []),
  create: (payload) => postJson(`/api/admin/${path}`, payload).then((b) => b.data),
  update: (id, payload) => patchJson(`/api/admin/${path}/${encodeURIComponent(id)}`, payload).then((b) => b.data),
  remove: (id) => deleteJson(`/api/admin/${path}/${encodeURIComponent(id)}`),
});

export const adminCourses = adminItem('courses');
export const adminServices = adminItem('services');
export const adminArticles = adminItem('articles');
export const adminEnrollments = adminItem('enrollments');
export const adminLeads = adminItem('leads');
