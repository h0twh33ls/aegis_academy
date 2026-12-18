/**
 * Shared input validation for every write endpoint.
 * All helpers return either a cleaned value or throw an Error with a
 * client-safe message (the route handlers turn these into 400s).
 */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const cleanStr = (v, max = 500) =>
  String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);

export function reqString(body, field, max = 500) {
  const v = cleanStr(body?.[field], max);
  if (!v) throw new Error(`"${field}" is required.`);
  return v;
}

export function optString(body, field, max = 500, fallback = '') {
  const v = cleanStr(body?.[field], max);
  return v || fallback;
}

export function reqEnum(body, field, allowed) {
  const v = cleanStr(body?.[field], 60);
  if (!allowed.includes(v)) throw new Error(`"${field}" must be one of: ${allowed.join(', ')}.`);
  return v;
}

export function reqInt(body, field, min, max) {
  const n = Number(body?.[field]);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new Error(`"${field}" must be a whole number between ${min} and ${max}.`);
  }
  return n;
}

export function optFloat(body, field, min, max, fallback) {
  if (body?.[field] === undefined || body?.[field] === null || body?.[field] === '') return fallback;
  const n = Number(body[field]);
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`"${field}" must be between ${min} and ${max}.`);
  return n;
}

/** Accepts an array of strings, or a newline-separated string (admin textareas). */
export function stringList(value, { field = 'list', maxItems = 40, maxLen = 300 } = {}) {
  const raw = Array.isArray(value)
    ? value
    : String(value ?? '').split(/\r?\n/);
  const out = raw.map((v) => cleanStr(v, maxLen)).filter(Boolean);
  if (out.length > maxItems) throw new Error(`"${field}" has too many items (max ${maxItems}).`);
  return out;
}

/** Paragraphs split on blank lines (admin textareas) or an array. */
export function paragraphs(value, { field = 'content', maxItems = 30, maxLen = 4000 } = {}) {
  const raw = Array.isArray(value) ? value : String(value ?? '').split(/\n\s*\n/);
  const out = raw.map((v) => cleanStr(v, maxLen)).filter(Boolean);
  if (out.length > maxItems) throw new Error(`"${field}" has too many paragraphs (max ${maxItems}).`);
  return out;
}

export function reqSlug(body, field = 'slug') {
  const v = cleanStr(body?.[field], 80);
  if (!SLUG_RE.test(v)) throw new Error(`"${field}" must be lowercase words separated by hyphens.`);
  return v;
}

/** Course cover image: local upload path or https URL only. */
export function imageRef(value) {
  const v = cleanStr(value, 300);
  if (!v) return '';
  if (v.startsWith('/images/') && !v.includes('..')) return v;
  try {
    const u = new URL(v);
    if (u.protocol === 'https:') return v;
  } catch { /* fall through */ }
  throw new Error('"image" must be a site-relative /images/ path or an https:// URL.');
}

export function validModules(value) {
  const list = Array.isArray(value) ? value : (() => {
    try { return JSON.parse(String(value ?? '[]')); } catch { throw new Error('"modules" must be valid JSON.'); }
  })();
  if (!Array.isArray(list) || list.length > 12) {
    throw new Error('"modules" must contain at most 12 modules.');
  }
  return list.map((m, i) => {
    const title = cleanStr(m?.title, 160);
    if (!title) throw new Error(`Module ${i + 1} needs a title.`);
    return {
      title,
      duration: cleanStr(m?.duration, 60),
      topics: stringList(m?.topics, { field: `module ${i + 1} topics`, maxItems: 20, maxLen: 300 }),
      lab: cleanStr(m?.lab, 400),
    };
  });
}

export function validHeroStats(value) {
  const list = Array.isArray(value) ? value : (() => {
    try { return JSON.parse(String(value ?? '[]')); } catch { throw new Error('"heroStats" must be valid JSON.'); }
  })();
  if (!Array.isArray(list) || (list.length !== 0 && list.length !== 4)) {
    throw new Error('"heroStats" must be empty or contain exactly 4 stats.');
  }
  return list.map((s, i) => {
    const num = Number(s?.value);
    if (!Number.isInteger(num) || num < 0 || num > 999999) throw new Error(`Stat ${i + 1}: value must be a whole number.`);
    return { value: num, suffix: cleanStr(s?.suffix, 6), label: cleanStr(s?.label, 80) || `Stat ${i + 1}` };
  });
}

export function validPairs(value, kind) {
  const list = Array.isArray(value) ? value : (() => {
    try { return JSON.parse(String(value ?? '[]')); } catch { throw new Error(`"${kind}" must be valid JSON.`); }
  })();
  if (!Array.isArray(list) || list.length > 12) throw new Error(`"${kind}" must be an array of at most 12 items.`);
  if (kind === 'testimonials') {
    return list.map((t) => ({ quote: cleanStr(t?.quote, 500), author: cleanStr(t?.author, 120) })).filter((t) => t.quote);
  }
  return list.map((f) => ({ question: cleanStr(f?.question, 240), answer: cleanStr(f?.answer, 1200) })).filter((f) => f.question && f.answer);
}
