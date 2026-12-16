import { Router } from 'express';
import { query, withTransaction } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import { rethrowDbError } from '../utils/dbErrors.js';
import { generateMatricule } from '../utils/matricule.js';
import {
  oneOf,
  optionalDate,
  optionalEmail,
  optionalString,
  positiveInt,
  requiredString,
} from '../utils/validate.js';

const router = Router();
router.use(requireAuth);

const BASE_SELECT = `
  SELECT s.id, s.matricule, s.first_name AS firstName, s.last_name AS lastName, s.gender,
         s.role_title AS roleTitle, s.department, s.email, s.phone, s.hire_date AS hireDate,
         s.created_at AS createdAt,
         stats.rate AS attendanceRate
  FROM staff s
  LEFT JOIN (
    SELECT entity_id, ROUND(100 * SUM(status IN ('present', 'late')) / COUNT(*), 1) AS rate
    FROM attendance
    WHERE entity_type = 'staff' AND attendance_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
    GROUP BY entity_id
  ) stats ON stats.entity_id = s.id
`;

function serialize(row) {
  return {
    ...row,
    attendanceRate: row.attendanceRate === null ? null : Number(row.attendanceRate),
  };
}

async function getById(id) {
  const rows = await query(`${BASE_SELECT} WHERE s.id = ? LIMIT 1`, [id]);
  return rows[0] ? serialize(rows[0]) : null;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const where = [];
    const params = [];
    const search = optionalString(req.query.search, { max: 100 });
    if (search) {
      where.push(
        '(s.first_name LIKE ? OR s.last_name LIKE ? OR s.matricule LIKE ? OR s.role_title LIKE ? OR CONCAT(s.first_name, \' \', s.last_name) LIKE ?)'
      );
      const like = `%${search}%`;
      params.push(like, like, like, like, like);
    }
    const department = optionalString(req.query.department, { max: 100 });
    if (department) {
      where.push('s.department = ?');
      params.push(department);
    }
    const sql = `${BASE_SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
                 ORDER BY s.last_name ASC, s.first_name ASC`;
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
    const roleTitle = requiredString(req.body.roleTitle, 'La fonction', { max: 100 });
    const department = requiredString(req.body.department, 'Le département', { max: 100 });

    let matricule = optionalString(req.body.matricule, { max: 40 });
    if (!matricule) matricule = await generateMatricule('PRS', 'staff');
    matricule = matricule.toUpperCase();

    try {
      const result = await query(
        `INSERT INTO staff (matricule, first_name, last_name, gender, role_title, department, email, phone, hire_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          matricule,
          firstName,
          lastName,
          gender,
          roleTitle,
          department,
          optionalEmail(req.body.email),
          optionalString(req.body.phone, { max: 40 }),
          optionalDate(req.body.hireDate, 'La date d’embauche'),
        ]
      );
      res.status(201).json(await getById(result.insertId));
    } catch (err) {
      rethrowDbError(err, { duplicate: 'Ce matricule est déjà utilisé par un autre membre du personnel.' });
    }
  })
);

router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = positiveInt(req.params.id, 'Le membre du personnel');
    const existing = await getById(id);
    if (!existing) throw new HttpError(404, 'Membre du personnel introuvable.');

    const firstName = requiredString(req.body.firstName, 'Le prénom', { max: 80 });
    const lastName = requiredString(req.body.lastName, 'Le nom', { max: 80 });
    const gender = oneOf(req.body.gender, ['M', 'F'], 'Le sexe', 'M');
    const roleTitle = requiredString(req.body.roleTitle, 'La fonction', { max: 100 });
    const department = requiredString(req.body.department, 'Le département', { max: 100 });

    let matricule = optionalString(req.body.matricule, { max: 40 }) || existing.matricule;
    matricule = matricule.toUpperCase();

    try {
      await query(
        `UPDATE staff SET
           matricule = ?, first_name = ?, last_name = ?, gender = ?, role_title = ?,
           department = ?, email = ?, phone = ?, hire_date = ?
         WHERE id = ?`,
        [
          matricule,
          firstName,
          lastName,
          gender,
          roleTitle,
          department,
          optionalEmail(req.body.email),
          optionalString(req.body.phone, { max: 40 }),
          optionalDate(req.body.hireDate, 'La date d’embauche'),
          id,
        ]
      );
      res.json(await getById(id));
    } catch (err) {
      rethrowDbError(err, { duplicate: 'Ce matricule est déjà utilisé par un autre membre du personnel.' });
    }
  })
);

router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = positiveInt(req.params.id, 'Le membre du personnel');
    await withTransaction(async (conn) => {
      await conn.query(`DELETE FROM attendance WHERE entity_type = 'staff' AND entity_id = ?`, [id]);
      const [result] = await conn.query('DELETE FROM staff WHERE id = ?', [id]);
      if (!result.affectedRows) throw new HttpError(404, 'Membre du personnel introuvable.');
    });
    res.status(204).end();
  })
);

export default router;
