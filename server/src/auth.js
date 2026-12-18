import crypto from 'node:crypto';

/** Password hashing (scrypt) and session-token helpers. No external deps. */

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

export function newSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/** Seeded demo operator account (shown on the login page for quick testing). */
export const DEMO_USER = { name: 'Demo Operator', email: 'demo@aegis.lab', password: 'DemoPass123!' };
