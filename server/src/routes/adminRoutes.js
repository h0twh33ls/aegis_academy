import { Router } from 'express';
import {
  getOverview, getSettings, upsertSettings, listUsers, findUserByEmail, createUser,
  updateUserRole, deleteUser, getCourses, getCourseBySlug, createCourse, updateCourse, deleteCourse,
  getServices, createService, updateService, deleteService, getArticles, getArticleBySlug, createArticle,
  updateArticle, deleteArticle, listEnrollmentsAdmin, updateEnrollment, deleteEnrollment,
  listLeadsAdmin, updateLead, deleteLead,
} from '../db.js';
import { hashPassword } from '../auth.js';
import * as schemas from '../schemas.js';

export default function createAdminRoutes({ requireAdmin, requireCsrf }) {
  const router = Router();
  router.param('slug', (req, _res, next, value) => {
    try {
      schemas.slugParamsSchema.parse({ slug: value });
      next();
    } catch (err) { next(err); }
  });
  router.param('id', (req, _res, next, value) => {
    try {
      schemas.idParamsSchema.parse({ id: value });
      next();
    } catch (err) { next(err); }
  });
  router.param('ref', (req, _res, next, value) => {
    try {
      schemas.enrollmentRefParamsSchema.parse({ ref: value });
      next();
    } catch (err) { next(err); }
  });

  router.get('/overview', requireAdmin, async (_req, res, next) => {
    try { res.json({ ok: true, data: await getOverview() }); } catch (err) { next(err); }
  });

  router.get('/settings', requireAdmin, async (_req, res, next) => {
    try { res.json({ ok: true, data: await getSettings() }); } catch (err) { next(err); }
  });

  router.patch('/settings', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const body = schemas.settingsSchema.parse(req.body);
      const merged = { ...(await getSettings()), ...body };
      res.json({ ok: true, data: await upsertSettings(merged) });
    } catch (err) { next(err); }
  });

  router.get('/users', requireAdmin, async (_req, res, next) => {
    try { res.json({ ok: true, data: await listUsers() }); } catch (err) { next(err); }
  });

  router.post('/users', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const body = schemas.userCreateSchema.parse(req.body);
      if (await findUserByEmail(body.email)) {
        return res.status(409).json({ ok: false, error: 'A user with this email already exists.' });
      }
      const user = await createUser({
        name: body.name,
        email: body.email,
        passwordHash: hashPassword(body.password),
        role: body.role || 'user',
      });
      if (!user) return res.status(409).json({ ok: false, error: 'A user with this email already exists.' });
      res.status(201).json({ ok: true, data: user });
    } catch (err) { next(err); }
  });

  router.patch('/users/:id', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const body = schemas.userRoleSchema.parse(req.body);
      const updated = await updateUserRole(req.params.id, body.role);
      if (!updated) return res.status(404).json({ ok: false, error: 'User not found.' });
      res.json({ ok: true, data: updated });
    } catch (err) {
      if (err.code === 'LAST_ADMIN') return res.status(400).json({ ok: false, error: err.message });
      next(err);
    }
  });

  router.delete('/users/:id', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      if (!await deleteUser(req.params.id)) return res.status(404).json({ ok: false, error: 'User not found.' });
      res.json({ ok: true });
    } catch (err) {
      if (err.code === 'LAST_ADMIN') return res.status(400).json({ ok: false, error: err.message });
      next(err);
    }
  });

  router.get('/courses', requireAdmin, async (req, res, next) => {
    try { res.json({ ok: true, data: await getCourses(req.validatedQuery) }); } catch (err) { next(err); }
  });

  router.post('/courses', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const body = schemas.courseCreateSchema.parse(req.body);
      res.status(201).json({ ok: true, data: await createCourse(body) });
    } catch (err) { next(err); }
  });

  router.patch('/courses/:slug', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const body = schemas.courseUpdateSchema.parse(req.body);
      const current = await getCourseBySlug(req.params.slug);
      if (!current) return res.status(404).json({ ok: false, error: 'Course not found.' });
      const updated = await updateCourse(req.params.slug, { ...current, ...body });
      res.json({ ok: true, data: updated });
    } catch (err) { next(err); }
  });

  router.delete('/courses/:slug', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      if (!await deleteCourse(req.params.slug)) return res.status(404).json({ ok: false, error: 'Course not found.' });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  router.get('/services', requireAdmin, async (_req, res, next) => {
    try { res.json({ ok: true, data: await getServices() }); } catch (err) { next(err); }
  });

  router.post('/services', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const body = schemas.serviceCreateSchema.parse(req.body);
      res.status(201).json({ ok: true, data: await createService(body) });
    } catch (err) { next(err); }
  });

  router.patch('/services/:slug', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const body = schemas.serviceUpdateSchema.parse(req.body);
      const current = (await getServices()).find((item) => item.slug === req.params.slug);
      if (!current) return res.status(404).json({ ok: false, error: 'Service not found.' });
      res.json({ ok: true, data: await updateService(req.params.slug, { ...current, ...body }) });
    } catch (err) { next(err); }
  });

  router.delete('/services/:slug', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      if (!await deleteService(req.params.slug)) return res.status(404).json({ ok: false, error: 'Service not found.' });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  router.get('/articles', requireAdmin, async (req, res, next) => {
    try { res.json({ ok: true, data: await getArticles(req.validatedQuery) }); } catch (err) { next(err); }
  });

  router.post('/articles', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const body = schemas.articleCreateSchema.parse(req.body);
      res.status(201).json({ ok: true, data: await createArticle(body) });
    } catch (err) { next(err); }
  });

  router.patch('/articles/:slug', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const body = schemas.articleUpdateSchema.parse(req.body);
      const current = await getArticleBySlug(req.params.slug);
      if (!current) return res.status(404).json({ ok: false, error: 'Article not found.' });
      res.json({ ok: true, data: await updateArticle(req.params.slug, { ...current, ...body }) });
    } catch (err) { next(err); }
  });

  router.delete('/articles/:slug', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      if (!await deleteArticle(req.params.slug)) return res.status(404).json({ ok: false, error: 'Article not found.' });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  router.get('/enrollments', requireAdmin, async (_req, res, next) => {
    try { res.json({ ok: true, data: await listEnrollmentsAdmin() }); } catch (err) { next(err); }
  });

  router.patch('/enrollments/:ref', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const body = schemas.enrollmentUpdateSchema.parse(req.body);
      const updated = await updateEnrollment(req.params.ref, body);
      if (!updated) return res.status(404).json({ ok: false, error: 'Enrollment not found.' });
      res.json({ ok: true, data: updated });
    } catch (err) { next(err); }
  });

  router.delete('/enrollments/:ref', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      if (!await deleteEnrollment(req.params.ref)) return res.status(404).json({ ok: false, error: 'Enrollment not found.' });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  router.get('/leads', requireAdmin, async (_req, res, next) => {
    try { res.json({ ok: true, data: await listLeadsAdmin() }); } catch (err) { next(err); }
  });

  router.patch('/leads/:id', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      const body = schemas.leadUpdateSchema.parse(req.body);
      const updated = await updateLead(req.params.id, body);
      if (!updated) return res.status(404).json({ ok: false, error: 'Lead not found.' });
      res.json({ ok: true, data: updated });
    } catch (err) { next(err); }
  });

  router.delete('/leads/:id', requireAdmin, requireCsrf, async (req, res, next) => {
    try {
      if (!await deleteLead(req.params.id)) return res.status(404).json({ ok: false, error: 'Lead not found.' });
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  return router;
}
