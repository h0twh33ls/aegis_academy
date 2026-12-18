import { Router } from 'express';
import { deleteSession } from '../db.js';
import { authenticateAccount, changeAccountPassword, registerAccount } from '../services/authService.js';
import * as schemas from '../schemas.js';

export default function createAuthRoutes({
  authLimiter,
  requireAuth,
  requireCsrf,
  setAuthCookies,
  clearAuthCookies,
  getCsrfToken,
}) {
  const router = Router();

  router.post('/register', authLimiter, async (req, res, next) => {
    try {
      const body = schemas.registerSchema.parse(req.body);
      const account = await registerAccount(body);
      if (!account) {
        return res.status(409).json({ ok: false, error: 'An account with this email already exists. Please log in.' });
      }
      setAuthCookies(res, account.token, account.csrfToken);
      res.status(201).json({ ok: true, user: account.user, csrfToken: account.csrfToken });
    } catch (err) { next(err); }
  });

  router.post('/login', authLimiter, async (req, res, next) => {
    try {
      const body = schemas.loginSchema.parse(req.body);
      const account = await authenticateAccount(body);
      if (!account) return res.status(401).json({ ok: false, error: 'Invalid email or password.' });
      setAuthCookies(res, account.token, account.csrfToken);
      res.json({ ok: true, user: account.user, csrfToken: account.csrfToken });
    } catch (err) { next(err); }
  });

  router.post('/logout', requireCsrf, async (req, res, next) => {
    try {
      await deleteSession(req.cookies?.aegis_session);
      clearAuthCookies(res);
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  router.get('/me', async (req, res) => {
    if (!req.session?.user) return res.status(401).json({ ok: false, error: 'Not authenticated.' });
    res.json({ ok: true, user: req.session.user, csrfToken: getCsrfToken(req) });
  });

  router.post('/change-password', requireAuth, requireCsrf, async (req, res, next) => {
    try {
      const body = schemas.changePasswordSchema.parse(req.body);
      const account = await changeAccountPassword({
        email: req.session.user.email,
        currentPassword: body.current,
        nextPassword: body.next,
      });
      if (!account) return res.status(400).json({ ok: false, error: 'Current password is incorrect.' });
      setAuthCookies(res, account.token, account.csrfToken);
      res.json({ ok: true, csrfToken: account.csrfToken });
    } catch (err) { next(err); }
  });

  return router;
}
