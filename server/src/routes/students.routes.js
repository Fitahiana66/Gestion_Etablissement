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
         s.birth_date AS birthDate, s.class_id AS classId, c.name AS className, c.level AS classLevel,
         s.guardian_name AS guardianName, s.guardian_phone AS guardianPhone, s.email,
         s.created_at AS createdAt,
         stats.rate AS attendanceRate
  FROM students s
  JOIN classes c ON c.id = s.class_id
  LEFT JOIN (
    SELECT entity_id, ROUND(100 * SUM(status IN ('present', 'late')) / COUNT(*), 1) AS rate
    FROM attendance
    WHERE entity_type = 'student' AND attendance_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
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

async function ensureClass(classId) {
  const rows = await query('SELECT id FROM classes WHERE id = ? LIMIT 1', [classId]);
  if (!rows[0]) throw new HttpError(400, 'La classe sélectionnée est introuvable.');
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const where = [];
    const params = [];
    const search = optionalString(req.query.search, { max: 100 });
    if (search) {
      where.push(
        '(s.first_name LIKE ? OR s.last_name LIKE ? OR s.matricule LIKE ? OR CONCAT(s.first_name, \' \', s.last_name) LIKE ?)'
      );
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    if (req.query.classId) {
      where.push('s.class_id = ?');
      params.push(positiveInt(req.query.classId, 'La classe'));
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
    const classId = positiveInt(req.body.classId, 'La classe');
    await ensureClass(classId);

    let matricule = optionalString(req.body.matricule, { max: 40 });
    if (!matricule) matricule = await generateMatricule('ELV', 'students');
    matricule = matricule.toUpperCase();

    try {
      const result = await query(
        `INSERT INTO students
           (matricule, first_name, last_name, gender, birth_date, class_id, guardian_name, guardian_phone, email)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          matricule,
          firstName,
          lastName,
          gender,
          optionalDate(req.body.birthDate, 'La date de naissance'),
          classId,
          optionalString(req.body.guardianName, { max: 120 }),
          optionalString(req.body.guardianPhone, { max: 40 }),
          optionalEmail(req.body.email),
        ]
      );
      res.status(201).json(await getById(result.insertId));
    } catch (err) {
      rethrowDbError(err, { duplicate: 'Ce matricule est déjà utilisé par un autre élève.' });
    }
  })
);

router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = positiveInt(req.params.id, 'L’élève');
    const existing = await getById(id);
    if (!existing) throw new HttpError(404, 'Élève introuvable.');

    const firstName = requiredString(req.body.firstName, 'Le prénom', { max: 80 });
    const lastName = requiredString(req.body.lastName, 'Le nom', { max: 80 });
    const gender = oneOf(req.body.gender, ['M', 'F'], 'Le sexe', 'M');
    const classId = positiveInt(req.body.classId, 'La classe');
    await ensureClass(classId);

    let matricule = optionalString(req.body.matricule, { max: 40 }) || existing.matricule;
    matricule = matricule.toUpperCase();

    try {
      await query(
        `UPDATE students SET
           matricule = ?, first_name = ?, last_name = ?, gender = ?, birth_date = ?,
           class_id = ?, guardian_name = ?, guardian_phone = ?, email = ?
         WHERE id = ?`,
        [
          matricule,
          firstName,
          lastName,
          gender,
          optionalDate(req.body.birthDate, 'La date de naissance'),
          classId,
          optionalString(req.body.guardianName, { max: 120 }),
          optionalString(req.body.guardianPhone, { max: 40 }),
          optionalEmail(req.body.email),
          id,
        ]
      );
      res.json(await getById(id));
    } catch (err) {
      rethrowDbError(err, { duplicate: 'Ce matricule est déjà utilisé par un autre élève.' });
    }
  })
);

router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = positiveInt(req.params.id, 'L’élève');
    await withTransaction(async (conn) => {
      await conn.query(`DELETE FROM attendance WHERE entity_type = 'student' AND entity_id = ?`, [id]);
      const [result] = await conn.query('DELETE FROM students WHERE id = ?', [id]);
      if (!result.affectedRows) throw new HttpError(404, 'Élève introuvable.');
    });
    res.status(204).end();
  })
);

export default router;
