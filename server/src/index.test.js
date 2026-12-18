import assert from 'node:assert/strict';
import { after, test } from 'node:test';

process.env.VERCEL = '1';
process.env.DATABASE_URL = '';

const { default: app } = await import('./index.js');
const {
  createCourse, createSession, createUser, deleteCourse, deleteUser, getEnrollmentsByUserId,
} = await import('./db.js');
const server = app.listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

after(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

test('malformed, oversized, and unknown API requests return structured client errors', async () => {
  const malformed = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"email":',
  });
  assert.equal(malformed.status, 400);
  assert.deepEqual(await malformed.json(), { ok: false, error: 'Invalid request.' });

  const oversized = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ value: 'x'.repeat(65 * 1024) }),
  });
  assert.equal(oversized.status, 413);
  assert.deepEqual(await oversized.json(), { ok: false, error: 'Request body too large.' });

  const missing = await fetch(`${baseUrl}/api/not-a-route`);
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { ok: false, error: 'API route not found.' });

  const stats = await fetch(`${baseUrl}/api/stats`);
  assert.equal(stats.status, 401);
  assert.deepEqual(await stats.json(), { ok: false, error: 'Not authenticated.' });
});

test('enrolments stay guest-accessible but require a CSRF header for signed-in users', async () => {
  const slug = 'csrf-enrollment-test';
  const user = await createUser({
    name: 'CSRF Test User',
    email: 'csrf-user@example.test',
    passwordHash: 'not-used',
  });
  const session = await createSession(user.id);
  await createCourse({
    slug,
    title: 'CSRF test course',
    track: 'Test',
    level: 'Beginner',
    durationWeeks: 1,
    lessons: 1,
    format: 'Test',
    priceInr: 0,
    rating: 0,
    students: 0,
    description: 'Test fixture',
    outcomes: [],
    syllabus: [],
    image: '',
    modules: [],
    prerequisites: [],
    whoFor: [],
    tools: [],
    projects: [],
    careerRoles: [],
  });

  const postEnrollment = (email, headers = {}) => fetch(`${baseUrl}/api/enrollments`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify({ courseSlug: slug, name: 'Test User', email }),
  });

  try {
    const guest = await postEnrollment('guest@example.test');
    assert.equal(guest.status, 201);

    const missingToken = await postEnrollment(user.email, {
      cookie: `aegis_session=${session.token}`,
    });
    assert.equal(missingToken.status, 403);

    const validToken = await postEnrollment(user.email, {
      cookie: `aegis_session=${session.token}`,
      'x-csrf-token': session.csrfToken,
    });
    assert.equal(validToken.status, 201);
    assert.equal((await getEnrollmentsByUserId(user.id)).length, 1);
  } finally {
    await deleteCourse(slug);
    await deleteUser(user.id);
  }
});
