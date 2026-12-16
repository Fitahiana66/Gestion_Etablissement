import { Router } from 'express';
import { query } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import { rethrowDbError } from '../utils/dbErrors.js';
import { positiveInt, requiredString } from '../utils/validate.js';

const router = Router();
router.use(requireAuth);

const BASE_SELECT = `
  SELECT c.id, c.name, c.level, c.academic_year AS academicYear, c.created_at AS createdAt,
         COUNT(s.id) AS studentCount
  FROM classes c
  LEFT JOIN students s ON s.class_id = c.id
`;

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const rows = await query(
      `${BASE_SELECT} GROUP BY c.id ORDER BY c.level ASC, c.name ASC`
    );
    res.json(rows.map((r) => ({ ...r, studentCount: Number(r.studentCount) })));
  })
);

router.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const name = requiredString(req.body.name, 'Le nom de la classe', { max: 80 });
    const level = requiredString(req.body.level, 'Le niveau', { max: 50 });
    const academicYear = requiredString(req.body.academicYear, 'L’année scolaire', { max: 20 });
    try {
      const result = await query(
        `INSERT INTO classes (name, level, academic_year) VALUES (?, ?, ?)`,
        [name, level, academicYear]
      );
      const rows = await query(`${BASE_SELECT} WHERE c.id = ? GROUP BY c.id`, [result.insertId]);
      res.status(201).json({ ...rows[0], studentCount: 0 });
    } catch (err) {
      rethrowDbError(err, { duplicate: 'Une classe porte déjà ce nom.' });
    }
  })
);

router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = positiveInt(req.params.id, 'La classe');
    const name = requiredString(req.body.name, 'Le nom de la classe', { max: 80 });
    const level = requiredString(req.body.level, 'Le niveau', { max: 50 });
    const academicYear = requiredString(req.body.academicYear, 'L’année scolaire', { max: 20 });
    try {
      const result = await query(
        `UPDATE classes SET name = ?, level = ?, academic_year = ? WHERE id = ?`,
        [name, level, academicYear, id]
      );
      if (!result.affectedRows) throw new HttpError(404, 'Classe introuvable.');
      const rows = await query(`${BASE_SELECT} WHERE c.id = ? GROUP BY c.id`, [id]);
      res.json({ ...rows[0], studentCount: Number(rows[0].studentCount) });
    } catch (err) {
      rethrowDbError(err, { duplicate: 'Une classe porte déjà ce nom.' });
    }
  })
);

router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = positiveInt(req.params.id, 'La classe');
    try {
      const result = await query('DELETE FROM classes WHERE id = ?', [id]);
      if (!result.affectedRows) throw new HttpError(404, 'Classe introuvable.');
      res.status(204).end();
    } catch (err) {
      rethrowDbError(err, {
        foreignKey: 'Impossible de supprimer cette classe : des élèves y sont encore rattachés.',
      });
    }
  })
);

export default router;
