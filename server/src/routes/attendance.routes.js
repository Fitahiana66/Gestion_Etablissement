import { Router } from 'express';
import { query, withTransaction } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../utils/http.js';
import {
  oneOf,
  optionalString,
  positiveInt,
  requiredDate,
} from '../utils/validate.js';

const router = Router();
router.use(requireAuth);

const ENTITY_TYPES = ['student', 'staff', 'trainee'];
const STATUSES = ['present', 'late', 'absent', 'excused'];
const TABLES = { student: 'students', staff: 'staff', trainee: 'trainees' };

function emptySummary() {
  return { present: 0, late: 0, absent: 0, excused: 0, marked: 0, unmarked: 0, total: 0, rate: 0 };
}

function buildSummary(rows) {
  const summary = emptySummary();
  summary.total = rows.length;
  for (const row of rows) {
    if (row.status && STATUSES.includes(row.status)) {
      summary[row.status] += 1;
      summary.marked += 1;
    }
  }
  summary.unmarked = summary.total - summary.marked;
  summary.rate = summary.marked
    ? Math.round(((summary.present + summary.late) / summary.marked) * 1000) / 10
    : 0;
  return summary;
}

router.get(
  '/roster',
  asyncHandler(async (req, res) => {
    const entityType = oneOf(req.query.entityType, ENTITY_TYPES, 'Le type d’entité');
    const date = requiredDate(req.query.date, 'La date');
    const group = optionalString(req.query.group, { max: 100 });

    let sql;
    let params = [date];

    if (entityType === 'student') {
      let groupClause = '';
      if (group) {
        groupClause = 'AND s.class_id = ?';
        params.push(positiveInt(group, 'La classe'));
      }
      sql = `
        SELECT s.id AS entityId, s.matricule, s.first_name AS firstName, s.last_name AS lastName,
               s.gender, c.name AS groupName, c.id AS groupId, a.status, a.note
        FROM students s
        JOIN classes c ON c.id = s.class_id
        LEFT JOIN attendance a
          ON a.entity_type = 'student' AND a.entity_id = s.id AND a.attendance_date = ?
        WHERE 1 = 1 ${groupClause}
        ORDER BY s.last_name ASC, s.first_name ASC`;
    } else if (entityType === 'staff') {
      let groupClause = '';
      if (group) {
        groupClause = 'AND s.department = ?';
        params.push(group);
      }
      sql = `
        SELECT s.id AS entityId, s.matricule, s.first_name AS firstName, s.last_name AS lastName,
               s.gender, s.department AS groupName, s.role_title AS roleTitle, a.status, a.note
        FROM staff s
        LEFT JOIN attendance a
          ON a.entity_type = 'staff' AND a.entity_id = s.id AND a.attendance_date = ?
        WHERE 1 = 1 ${groupClause}
        ORDER BY s.last_name ASC, s.first_name ASC`;
    } else {
      let groupClause = '';
      if (group) {
        groupClause = 'AND t.formation_id = ?';
        params.push(positiveInt(group, 'La formation'));
      }
      sql = `
        SELECT t.id AS entityId, t.matricule, t.first_name AS firstName, t.last_name AS lastName,
               t.gender, f.title AS groupName, f.id AS groupId, a.status, a.note
        FROM trainees t
        JOIN formations f ON f.id = t.formation_id
        LEFT JOIN attendance a
          ON a.entity_type = 'trainee' AND a.entity_id = t.id AND a.attendance_date = ?
        WHERE 1 = 1 ${groupClause}
        ORDER BY t.last_name ASC, t.first_name ASC`;
    }

    const rows = await query(sql, params);
    res.json({
      entityType,
      date,
      group: group || null,
      summary: buildSummary(rows),
      records: rows.map((r) => ({
        ...r,
        entityId: Number(r.entityId),
        groupId: r.groupId === null || r.groupId === undefined ? null : Number(r.groupId),
        status: r.status || null,
        note: r.note || '',
      })),
    });
  })
);

router.post(
  '/bulk',
  asyncHandler(async (req, res) => {
    const entityType = oneOf(req.body.entityType, ENTITY_TYPES, 'Le type d’entité');
    const date = requiredDate(req.body.date, 'La date');
    const records = req.body.records;

    if (!Array.isArray(records) || records.length === 0) {
      throw new HttpError(400, 'Aucune présence à enregistrer.');
    }
    if (records.length > 500) {
      throw new HttpError(400, 'Trop d’enregistrements en une seule fois (500 maximum).');
    }

    const normalized = records.map((r) => ({
      entityId: positiveInt(r.entityId, 'L’identifiant de la personne'),
      status: oneOf(r.status, STATUSES, 'Le statut de présence'),
      note: optionalString(r.note, { max: 255 }),
    }));

    const uniqueIds = [...new Set(normalized.map((r) => r.entityId))];
    const placeholders = uniqueIds.map(() => '?').join(', ');
    const existing = await query(
      `SELECT id FROM \`${TABLES[entityType]}\` WHERE id IN (${placeholders})`,
      uniqueIds
    );
    if (existing.length !== uniqueIds.length) {
      throw new HttpError(400, 'Certaines personnes sélectionnées sont introuvables.');
    }

    await withTransaction(async (conn) => {
      const values = normalized.flatMap((r) => [entityType, r.entityId, date, r.status, r.note, req.user.id]);
      const tuples = normalized.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
      await conn.query(
        `INSERT INTO attendance (entity_type, entity_id, attendance_date, status, note, recorded_by)
         VALUES ${tuples}
         ON DUPLICATE KEY UPDATE
           status = VALUES(status),
           note = VALUES(note),
           recorded_by = VALUES(recorded_by),
           updated_at = CURRENT_TIMESTAMP`,
        values
      );
    });

    res.json({ saved: normalized.length, date, entityType });
  })
);

router.get(
  '/history',
  asyncHandler(async (req, res) => {
    const entityType = oneOf(req.query.entityType, ENTITY_TYPES, 'Le type d’entité');
    const entityId = positiveInt(req.query.entityId, 'L’identifiant');
    const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 180);
    const rows = await query(
      `SELECT attendance_date AS date, status, note
       FROM attendance
       WHERE entity_type = ? AND entity_id = ?
       ORDER BY attendance_date DESC
       LIMIT ?`,
      [entityType, entityId, limit]
    );
    res.json(rows);
  })
);

export default router;
