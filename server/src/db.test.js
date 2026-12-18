import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCourse, createEnrollment, createUser, deleteCourse, deleteUser, getEnrollmentsByUserId,
  updateUserRole,
} from './db.js';

test('enrolment reads are scoped to the owning account id', async () => {
  const owner = await createUser({ name: 'Owner', email: 'owner@example.test', passwordHash: 'not-used' });
  const other = await createUser({ name: 'Other', email: 'other@example.test', passwordHash: 'not-used' });
  const courseSlug = 'ownership-test-course';
  await createCourse({
    slug: courseSlug,
    title: 'Ownership test',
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
  await createEnrollment({
    courseSlug,
    name: owner.name,
    email: owner.email,
    phone: '',
    cohort: '',
    userId: owner.id,
  });

  try {
    assert.equal((await getEnrollmentsByUserId(owner.id)).length, 1);
    assert.deepEqual(await getEnrollmentsByUserId(other.id), []);
  } finally {
    await deleteCourse(courseSlug);
    await deleteUser(owner.id);
    await deleteUser(other.id);
  }
});

test('user creation rejects duplicate email and last-admin removal', async () => {
  const admin = await createUser({
    name: 'Sole Admin',
    email: 'sole-admin@example.test',
    passwordHash: 'not-used',
    role: 'admin',
  });

  assert.ok(admin);
  assert.equal(await createUser({
    name: 'Duplicate Admin',
    email: admin.email,
    passwordHash: 'not-used',
    role: 'admin',
  }), null);
  await assert.rejects(updateUserRole(admin.id, 'user'), { code: 'LAST_ADMIN' });
  await assert.rejects(deleteUser(admin.id), { code: 'LAST_ADMIN' });
});
