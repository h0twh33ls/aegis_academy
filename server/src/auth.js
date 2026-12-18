import crypto from 'node:crypto';

/** Password hashing (scrypt) and session-token helpers. No external deps. */

// Scrypt cost parameters (N=16384, r=8, p=1 is OWASP-recommended as of 2024)
const SCRYPT_COST = { N: 16384, r: 8, p: 1 };
const SCRYPT_KEYLEN = 32; // 256 bits, sufficient for bcrypt/scrypt compatibility

// Session timeouts
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days absolute
export const SESSION_IDLE_MS = 30 * 60 * 1000; // 30 minutes idle max

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_COST).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const [salt, hash, ...extra] = stored.split(':');
  if (extra.length || !/^[a-f0-9]{32}$/i.test(salt || '') || !/^(?:[a-f0-9]{64}|[a-f0-9]{128})$/i.test(hash || '')) return false;
  const expected = Buffer.from(hash, 'hex');
  const candidate = crypto.scryptSync(password, salt, expected.length, SCRYPT_COST);
  return crypto.timingSafeEqual(candidate, expected);
}

export function passwordHashNeedsRehash(stored) {
  const [, hash] = typeof stored === 'string' ? stored.split(':') : [];
  return hash?.length === 128;
}

export function newSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function newCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function safeEqualHex(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length) return false;
  if (!/^(?:[a-f0-9]{2})+$/i.test(left) || !/^(?:[a-f0-9]{2})+$/i.test(right)) return false;
  return crypto.timingSafeEqual(Buffer.from(left, 'hex'), Buffer.from(right, 'hex'));
}
