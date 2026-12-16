import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import { requiredString } from '../utils/validate.js';

const router = Router();

/* Petite protection contre les attaques par force brute (en mémoire). */
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 20;

function loginLimiter(req, res, next) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.start > WINDOW_MS) {
    attempts.set(key, { start: now, count: 1 });
    return next();
  }
  entry.count += 1;
  if (entry.count > MAX_ATTEMPTS) {
    return next(new HttpError(429, 'Trop de tentatives. Réessayez dans quelques minutes.'));
  }
  next();
}

router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const email = requiredString(req.body?.email, 'L’adresse e-mail', { max: 160 }).toLowerCase();
    const password = requiredString(req.body?.password, 'Le mot de passe', { max: 200 });

    const rows = await query(
      `SELECT id, full_name, email, password_hash, role, is_active
       FROM users WHERE email = ? LIMIT 1`,
      [email]
    );
    const user = rows[0];
    if (!user) throw new HttpError(401, 'E-mail ou mot de passe incorrect.');
    if (!user.is_active) throw new HttpError(403, 'Ce compte est désactivé. Contactez un administrateur.');

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) throw new HttpError(401, 'E-mail ou mot de passe incorrect.');

    attempts.delete(req.ip || 'unknown');
    const token = signToken(user);
    res.json({
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
      },
    });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  })
);

export default router;
