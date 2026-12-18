import { Router } from 'express';
import {
  getServices, getCourses, getCourseBySlug, getArticles, getArticleBySlug,
  getSettings, createEnrollment, createLead,
} from '../db.js';
import * as schemas from '../schemas.js';

export default function createPublicRoutes(writeLimiter, requireEnrollmentCsrf) {
  const router = Router();
  router.param('slug', (req, _res, next, value) => {
    try {
      schemas.slugParamsSchema.parse({ slug: value });
      next();
    } catch (err) { next(err); }
  });

  router.get('/services', async (_req, res, next) => {
    try { res.json({ ok: true, data: await getServices() }); } catch (err) { next(err); }
  });

  router.get('/services/:slug', async (req, res, next) => {
    try {
      const service = (await getServices()).find((item) => item.slug === req.params.slug);
      if (!service) return res.status(404).json({ ok: false, error: 'Service not found.' });
      res.json({ ok: true, data: service });
    } catch (err) { next(err); }
  });

  router.get('/courses', async (req, res, next) => {
    try {
      const data = await getCourses(req.validatedQuery);
      res.json({ ok: true, count: data.length, data });
    } catch (err) { next(err); }
  });

  router.get('/courses/:slug', async (req, res, next) => {
    try {
      const course = await getCourseBySlug(req.params.slug);
      if (!course) return res.status(404).json({ ok: false, error: 'Course not found.' });
      res.json({ ok: true, data: course });
    } catch (err) { next(err); }
  });

  router.get('/articles', async (req, res, next) => {
    try {
      const data = await getArticles(req.validatedQuery);
      res.json({ ok: true, count: data.length, data });
    } catch (err) { next(err); }
  });

  router.get('/articles/:slug', async (req, res, next) => {
    try {
      const article = await getArticleBySlug(req.params.slug);
      if (!article) return res.status(404).json({ ok: false, error: 'Article not found.' });
      res.json({ ok: true, data: article });
    } catch (err) { next(err); }
  });

  router.get('/settings', async (_req, res, next) => {
    try { res.json({ ok: true, data: await getSettings() }); } catch (err) { next(err); }
  });

  router.post('/enrollments', writeLimiter, requireEnrollmentCsrf, async (req, res, next) => {
    try {
      const body = schemas.enrollmentSchema.parse(req.body);
      const course = await getCourseBySlug(body.courseSlug);
      if (!course) return res.status(400).json({ ok: false, error: 'Invalid course.' });
      const session = req.session;
      const userId = session?.user.email === body.email ? session.user.id : null;
      const { ref } = await createEnrollment({
        courseSlug: body.courseSlug,
        name: body.name,
        email: body.email,
        phone: body.phone || '',
        cohort: body.cohort || '',
        userId,
      });
      res.status(201).json({ ok: true, ref, course: body.courseSlug });
    } catch (err) { next(err); }
  });

  router.post('/leads', writeLimiter, async (req, res, next) => {
    try {
      const body = schemas.leadSchema.parse(req.body);
      const { ref } = await createLead({
        name: body.name,
        email: body.email,
        company: body.company || '',
        interest: body.interest,
        message: body.message || '',
      });
      res.status(201).json({ ok: true, ref });
    } catch (err) { next(err); }
  });

  return router;
}
