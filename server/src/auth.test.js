import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { hashPassword, passwordHashNeedsRehash, safeEqualHex, verifyPassword } from './auth.js';

test('new scrypt hashes verify with a per-password salt', () => {
  const first = hashPassword('correct horse battery staple');
  const second = hashPassword('correct horse battery staple');

  assert.notEqual(first.split(':')[0], second.split(':')[0]);
  assert.equal(verifyPassword('correct horse battery staple', first), true);
  assert.equal(verifyPassword('incorrect password', first), false);
  assert.equal(passwordHashNeedsRehash(first), false);
});

test('legacy 64-byte scrypt hashes verify and are marked for upgrade', () => {
  const salt = crypto.randomBytes(16).toString('hex');
  const legacyHash = crypto.scryptSync(
    'legacy account password',
    salt,
    64,
    { N: 16384, r: 8, p: 1 },
  ).toString('hex');
  const stored = `${salt}:${legacyHash}`;

  assert.equal(verifyPassword('legacy account password', stored), true);
  assert.equal(passwordHashNeedsRehash(stored), true);
  assert.equal(verifyPassword('wrong password', stored), false);
});

test('hex secret comparison rejects malformed and different-length inputs', () => {
  assert.equal(safeEqualHex('aabb', 'AABB'), true);
  assert.equal(safeEqualHex('aabb', 'aabc'), false);
  assert.equal(safeEqualHex('aa', 'aabb'), false);
  assert.equal(safeEqualHex('zz', 'zz'), false);
});
