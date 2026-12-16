import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import { rethrowDbError } from '../utils/dbErrors.js';
import {
  oneOf,
  optionalEmail,
  optionalString,
  positiveInt,
  requiredString,
} from '../utils/validate.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const SELECT = `SELECT id, full_name AS fullName, email, role, is_active AS isActive, created_at AS createdAt
                FROM users`;

function serialize(row) {
  return { ...row, isActive: Boolean(row.isActive) };
}

async function countActiveAdmins(excludeId = null) {
  const params = [];
  let clause = "role = 'admin' AND is_active = 1";
  if (excludeId) {
    clause += ' AND id <> ?';
    params.push(excludeId);
  }
  const rows = await query(`SELECT COUNT(*) AS c FROM users WHERE ${clause}`, params);
  return Number(rows[0].c);
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const rows = await query(`${SELECT} ORDER BY role ASC, full_name ASC`);
    res.json(rows.map(serialize));
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const fullName = requiredString(req.body.fullName, 'Le nom complet', { max: 120 });
    const email = optionalEmail(req.body.email);
    if (!email) throw new HttpError(400, 'L’adresse e-mail est obligatoire.');
    const password = requiredString(req.body.password, 'Le mot de passe', { min: 8, max: 200 });
    const role = oneOf(req.body.role, ['admin', 'user'], 'Le rôle', 'user');
    const isActive = req.body.isActive === undefined ? true : Boolean(req.body.isActive);
    const hash = await bcrypt.hash(password, 10);

    try {
      const result = await query(
        `INSERT INTO users (full_name, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?)`,
        [fullName, email, hash, role, isActive ? 1 : 0]
      );
      const rows = await query(`${SELECT} WHERE id = ?`, [result.insertId]);
      res.status(201).json(serialize(rows[0]));
    } catch (err) {
      rethrowDbError(err, { duplicate: 'Un compte utilise déjà cette adresse e-mail.' });
    }
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = positiveInt(req.params.id, 'L’utilisateur');
    const rows = await query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
    const existing = rows[0];
    if (!existing) throw new HttpError(404, 'Utilisateur introuvable.');

    const fullName = requiredString(req.body.fullName, 'Le nom complet', { max: 120 });
    const email = optionalEmail(req.body.email);
    if (!email) throw new HttpError(400, 'L’adresse e-mail est obligatoire.');
    const role = oneOf(req.body.role, ['admin', 'user'], 'Le rôle', 'user');
    const isActive = req.body.isActive === undefined ? Boolean(existing.is_active) : Boolean(req.body.isActive);

    if (id === req.user.id) {
      if (role !== 'admin') throw new HttpError(400, 'Vous ne pouvez pas retirer vos propres droits d’administrateur.');
      if (!isActive) throw new HttpError(400, 'Vous ne pouvez pas désactiver votre propre compte.');
    }
    if (existing.role === 'admin' && (role !== 'admin' || !isActive)) {
      const remaining = await countActiveAdmins(id);
      if (remaining === 0) {
        throw new HttpError(400, 'Au moins un administrateur actif doit rester dans l’application.');
      }
    }

    const password = optionalString(req.body.password, { max: 200 });
    if (password && password.length < 8) {
      throw new HttpError(400, 'Le mot de passe doit contenir au moins 8 caractères.');
    }

    try {
      const params = [fullName, email, role, isActive ? 1 : 0];
      let sql = `UPDATE users SET full_name = ?, email = ?, role = ?, is_active = ?`;
      if (password) {
        sql += ', password_hash = ?';
        params.push(await bcrypt.hash(password, 10));
      }
      sql += ' WHERE id = ?';
      params.push(id);
      await query(sql, params);
      const updated = await query(`${SELECT} WHERE id = ?`, [id]);
      res.json(serialize(updated[0]));
    } catch (err) {
      rethrowDbError(err, { duplicate: 'Un compte utilise déjà cette adresse e-mail.' });
    }
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = positiveInt(req.params.id, 'L’utilisateur');
    if (id === req.user.id) throw new HttpError(400, 'Vous ne pouvez pas supprimer votre propre compte.');
    const rows = await query('SELECT role, is_active FROM users WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) throw new HttpError(404, 'Utilisateur introuvable.');
    if (rows[0].role === 'admin' && rows[0].is_active) {
      const remaining = await countActiveAdmins(id);
      if (remaining === 0) throw new HttpError(400, 'Au moins un administrateur actif doit rester dans l’application.');
    }
    await query('DELETE FROM users WHERE id = ?', [id]);
    res.status(204).end();
  })
);

export default router;
