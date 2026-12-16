import { Router } from 'express';
import { query, withTransaction } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import { rethrowDbError } from '../utils/dbErrors.js';
import { generateMatricule } from '../utils/matricule.js';
import {
  oneOf,
  optionalEmail,
  optionalString,
  positiveInt,
  requiredString,
} from '../utils/validate.js';

const router = Router();
router.use(requireAuth);

const BASE_SELECT = `
  SELECT t.id, t.matricule, t.first_name AS firstName, t.last_name AS lastName, t.gender,
         t.formation_id AS formationId, f.title AS formationTitle, f.status AS formationStatus,
         t.company, t.email, t.phone, t.created_at AS createdAt,
         stats.rate AS attendanceRate
  FROM trainees t
  JOIN formations f ON f.id = t.formation_id
  LEFT JOIN (
    SELECT entity_id, ROUND(100 * SUM(status IN ('present', 'late')) / COUNT(*), 1) AS rate
    FROM attendance
    WHERE entity_type = 'trainee' AND attendance_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
    GROUP BY entity_id
  ) stats ON stats.entity_id = t.id
`;

function serialize(row) {
  return {
    ...row,
    attendanceRate: row.attendanceRate === null ? null : Number(row.attendanceRate),
  };
}

async function getById(id) {
  const rows = await query(`${BASE_SELECT} WHERE t.id = ? LIMIT 1`, [id]);
  return rows[0] ? serialize(rows[0]) : null;
}

async function ensureFormation(formationId) {
  const rows = await query('SELECT id FROM formations WHERE id = ? LIMIT 1', [formationId]);
  if (!rows[0]) throw new HttpError(400, 'La formation sélectionnée est introuvable.');
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const where = [];
    const params = [];
    const search = optionalString(req.query.search, { max: 100 });
    if (search) {
      where.push(
        '(t.first_name LIKE ? OR t.last_name LIKE ? OR t.matricule LIKE ? OR t.company LIKE ? OR CONCAT(t.first_name, \' \', t.last_name) LIKE ?)'
      );
      const like = `%${search}%`;
      params.push(like, like, like, like, like);
    }
    if (req.query.formationId) {
      where.push('t.formation_id = ?');
      params.push(positiveInt(req.query.formationId, 'La formation'));
    }
    const sql = `${BASE_SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
                 ORDER BY t.last_name ASC, t.first_name ASC`;
    const rows = await query(sql, params);
    res.json(rows.map(serialize));
  })
);

router.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const firstName = requiredString(req.body.firstName, 'Le prénom', { max: 80 });
    const lastName = requiredString(req.body.lastName, 'Le nom', { max: 80 });
    const gender = oneOf(req.body.gender, ['M', 'F'], 'Le sexe', 'M');
    const formationId = positiveInt(req.body.formationId, 'La formation');
    await ensureFormation(formationId);

    let matricule = optionalString(req.body.matricule, { max: 40 });
    if (!matricule) matricule = await generateMatricule('PAR', 'trainees');
    matricule = matricule.toUpperCase();

    try {
      const result = await query(
        `INSERT INTO trainees (matricule, first_name, last_name, gender, formation_id, company, email, phone)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          matricule,
          firstName,
          lastName,
          gender,
          formationId,
          optionalString(req.body.company, { max: 140 }),
          optionalEmail(req.body.email),
          optionalString(req.body.phone, { max: 40 }),
        ]
      );
      res.status(201).json(await getById(result.insertId));
    } catch (err) {
      rethrowDbError(err, { duplicate: 'Ce matricule est déjà utilisé par un autre participant.' });
    }
  })
);

router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = positiveInt(req.params.id, 'Le participant');
    const existing = await getById(id);
    if (!existing) throw new HttpError(404, 'Participant introuvable.');

    const firstName = requiredString(req.body.firstName, 'Le prénom', { max: 80 });
    const lastName = requiredString(req.body.lastName, 'Le nom', { max: 80 });
    const gender = oneOf(req.body.gender, ['M', 'F'], 'Le sexe', 'M');
    const formationId = positiveInt(req.body.formationId, 'La formation');
    await ensureFormation(formationId);

    let matricule = optionalString(req.body.matricule, { max: 40 }) || existing.matricule;
    matricule = matricule.toUpperCase();

    try {
      await query(
        `UPDATE trainees SET
           matricule = ?, first_name = ?, last_name = ?, gender = ?, formation_id = ?,
           company = ?, email = ?, phone = ?
         WHERE id = ?`,
        [
          matricule,
          firstName,
          lastName,
          gender,
          formationId,
          optionalString(req.body.company, { max: 140 }),
          optionalEmail(req.body.email),
          optionalString(req.body.phone, { max: 40 }),
          id,
        ]
      );
      res.json(await getById(id));
    } catch (err) {
      rethrowDbError(err, { duplicate: 'Ce matricule est déjà utilisé par un autre participant.' });
    }
  })
);

router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = positiveInt(req.params.id, 'Le participant');
    await withTransaction(async (conn) => {
      await conn.query(`DELETE FROM attendance WHERE entity_type = 'trainee' AND entity_id = ?`, [id]);
      const [result] = await conn.query('DELETE FROM trainees WHERE id = ?', [id]);
      if (!result.affectedRows) throw new HttpError(404, 'Participant introuvable.');
    });
    res.status(204).end();
  })
);

export default router;
