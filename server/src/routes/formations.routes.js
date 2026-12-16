import { Router } from 'express';
import { query } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import { rethrowDbError } from '../utils/dbErrors.js';
import {
  oneOf,
  optionalDate,
  optionalString,
  positiveInt,
  requiredString,
} from '../utils/validate.js';

const router = Router();
router.use(requireAuth);

const STATUSES = ['a_venir', 'en_cours', 'terminee'];

const BASE_SELECT = `
  SELECT f.id, f.title, f.trainer, f.description, f.start_date AS startDate, f.end_date AS endDate,
         f.status, f.created_at AS createdAt, COUNT(t.id) AS traineeCount
  FROM formations f
  LEFT JOIN trainees t ON t.formation_id = f.id
`;

function serialize(row) {
  return { ...row, traineeCount: Number(row.traineeCount) };
}

function validateDates(startDate, endDate) {
  if (startDate && endDate && endDate < startDate) {
    throw new HttpError(400, 'La date de fin doit être postérieure à la date de début.');
  }
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const rows = await query(
      `${BASE_SELECT} GROUP BY f.id ORDER BY FIELD(f.status, 'en_cours', 'a_venir', 'terminee'), f.title ASC`
    );
    res.json(rows.map(serialize));
  })
);

router.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const title = requiredString(req.body.title, 'L’intitulé de la formation', { max: 160 });
    const trainer = optionalString(req.body.trainer, { max: 120 });
    const description = optionalString(req.body.description, { max: 2000 });
    const startDate = optionalDate(req.body.startDate, 'La date de début');
    const endDate = optionalDate(req.body.endDate, 'La date de fin');
    const status = oneOf(req.body.status, STATUSES, 'Le statut', 'en_cours');
    validateDates(startDate, endDate);

    const result = await query(
      `INSERT INTO formations (title, trainer, description, start_date, end_date, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title, trainer, description, startDate, endDate, status]
    );
    const rows = await query(`${BASE_SELECT} WHERE f.id = ? GROUP BY f.id`, [result.insertId]);
    res.status(201).json(serialize(rows[0]));
  })
);

router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = positiveInt(req.params.id, 'La formation');
    const title = requiredString(req.body.title, 'L’intitulé de la formation', { max: 160 });
    const trainer = optionalString(req.body.trainer, { max: 120 });
    const description = optionalString(req.body.description, { max: 2000 });
    const startDate = optionalDate(req.body.startDate, 'La date de début');
    const endDate = optionalDate(req.body.endDate, 'La date de fin');
    const status = oneOf(req.body.status, STATUSES, 'Le statut', 'en_cours');
    validateDates(startDate, endDate);

    const result = await query(
      `UPDATE formations SET title = ?, trainer = ?, description = ?, start_date = ?, end_date = ?, status = ?
       WHERE id = ?`,
      [title, trainer, description, startDate, endDate, status, id]
    );
    if (!result.affectedRows) throw new HttpError(404, 'Formation introuvable.');
    const rows = await query(`${BASE_SELECT} WHERE f.id = ? GROUP BY f.id`, [id]);
    res.json(serialize(rows[0]));
  })
);

router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = positiveInt(req.params.id, 'La formation');
    try {
      const result = await query('DELETE FROM formations WHERE id = ?', [id]);
      if (!result.affectedRows) throw new HttpError(404, 'Formation introuvable.');
      res.status(204).end();
    } catch (err) {
      rethrowDbError(err, {
        foreignKey: 'Impossible de supprimer cette formation : des participants y sont encore inscrits.',
      });
    }
  })
);

export default router;
