import { Router } from 'express';
import { query } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';
import { lastBusinessDays, shortDateLabel, toISODate, weekdayShort } from '../utils/dates.js';

const router = Router();
router.use(requireAuth);

const STATUSES = ['present', 'late', 'absent', 'excused'];

function emptyCounts() {
  return { present: 0, late: 0, absent: 0, excused: 0, marked: 0 };
}

function finalizeCounts(counts, total) {
  const marked = counts.marked;
  const unmarked = Math.max(total - marked, 0);
  const rate = marked ? Math.round(((counts.present + counts.late) / marked) * 1000) / 10 : 0;
  return { ...counts, total, unmarked, rate };
}

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const today = toISODate();
    const businessDays = lastBusinessDays(8);
    const previousDay = businessDays[0];
    const trendDays = businessDays.slice(1);
    const allDays = businessDays;
    const placeholders = allDays.map(() => '?').join(', ');

    const [totalsRows, statusRows, classRows, formationRows, recentRows, yearRows] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*) FROM students) AS students,
          (SELECT COUNT(*) FROM staff) AS staff,
          (SELECT COUNT(*) FROM trainees) AS trainees,
          (SELECT COUNT(*) FROM classes) AS classes,
          (SELECT COUNT(*) FROM formations) AS formations
      `),
      query(
        `SELECT attendance_date AS date, entity_type AS entityType, status, COUNT(*) AS count
         FROM attendance
         WHERE attendance_date IN (${placeholders})
         GROUP BY attendance_date, entity_type, status`,
        allDays
      ),
      query(
        `SELECT c.id, c.name, c.level,
                COUNT(s.id) AS total,
                COUNT(a.id) AS marked,
                COALESCE(SUM(a.status IN ('present', 'late')), 0) AS attended
         FROM classes c
         LEFT JOIN students s ON s.class_id = c.id
         LEFT JOIN attendance a
           ON a.entity_type = 'student' AND a.entity_id = s.id AND a.attendance_date = ?
         GROUP BY c.id
         ORDER BY c.level ASC, c.name ASC`,
        [today]
      ),
      query(
        `SELECT f.id, f.title, f.status, f.trainer,
                f.start_date AS startDate, f.end_date AS endDate,
                COUNT(t.id) AS total,
                COUNT(a.id) AS marked,
                COALESCE(SUM(a.status IN ('present', 'late')), 0) AS attended
         FROM formations f
         LEFT JOIN trainees t ON t.formation_id = f.id
         LEFT JOIN attendance a
           ON a.entity_type = 'trainee' AND a.entity_id = t.id AND a.attendance_date = ?
         GROUP BY f.id
         ORDER BY FIELD(f.status, 'en_cours', 'a_venir', 'terminee'), f.title ASC`,
        [today]
      ),
      query(
        `SELECT a.id, a.entity_type AS entityType, a.entity_id AS entityId, a.status,
                a.attendance_date AS date, a.updated_at AS updatedAt,
                CONCAT(s.first_name, ' ', s.last_name) AS entityName,
                s.matricule, c.name AS groupName
         FROM attendance a
         JOIN students s ON s.id = a.entity_id
         LEFT JOIN classes c ON c.id = s.class_id
         WHERE a.entity_type = 'student' AND a.attendance_date = ?
         UNION ALL
         SELECT a.id, 'staff', a.entity_id, a.status, a.attendance_date, a.updated_at,
                CONCAT(st.first_name, ' ', st.last_name), st.matricule, st.department
         FROM attendance a
         JOIN staff st ON st.id = a.entity_id
         WHERE a.entity_type = 'staff' AND a.attendance_date = ?
         UNION ALL
         SELECT a.id, 'trainee', a.entity_id, a.status, a.attendance_date, a.updated_at,
                CONCAT(t.first_name, ' ', t.last_name), t.matricule, f.title
         FROM attendance a
         JOIN trainees t ON t.id = a.entity_id
         LEFT JOIN formations f ON f.id = t.formation_id
         WHERE a.entity_type = 'trainee' AND a.attendance_date = ?
         ORDER BY updatedAt DESC
         LIMIT 8`,
        [today, today, today]
      ),
      query(`SELECT academic_year AS year FROM classes GROUP BY academic_year ORDER BY academic_year DESC LIMIT 1`),
    ]);

    const totalsRaw = totalsRows[0];
    const totals = {
      students: Number(totalsRaw.students),
      staff: Number(totalsRaw.staff),
      trainees: Number(totalsRaw.trainees),
      classes: Number(totalsRaw.classes),
      formations: Number(totalsRaw.formations),
    };
    totals.people = totals.students + totals.staff + totals.trainees;

    /* Regroupement des statuts par jour et par entité */
    const byDayEntity = new Map();
    for (const row of statusRows) {
      const key = `${row.date}|${row.entityType}`;
      if (!byDayEntity.has(key)) byDayEntity.set(key, emptyCounts());
      const counts = byDayEntity.get(key);
      if (STATUSES.includes(row.status)) {
        counts[row.status] += Number(row.count);
        counts.marked += Number(row.count);
      }
    }

    const entityTotals = {
      student: totals.students,
      staff: totals.staff,
      trainee: totals.trainees,
    };

    const todayByEntity = {};
    for (const type of Object.keys(entityTotals)) {
      const counts = byDayEntity.get(`${today}|${type}`) || emptyCounts();
      todayByEntity[type] = finalizeCounts(counts, entityTotals[type]);
    }

    const overallCounts = emptyCounts();
    for (const counts of Object.values(todayByEntity)) {
      for (const status of STATUSES) overallCounts[status] += counts[status];
      overallCounts.marked += counts.marked;
    }
    const todayOverall = finalizeCounts(overallCounts, totals.people);

    const trend = trendDays.map((date) => {
      const counts = emptyCounts();
      for (const type of Object.keys(entityTotals)) {
        const c = byDayEntity.get(`${date}|${type}`);
        if (!c) continue;
        for (const status of STATUSES) counts[status] += c[status];
        counts.marked += c.marked;
      }
      return {
        date,
        label: weekdayShort(date),
        fullLabel: shortDateLabel(date),
        ...finalizeCounts(counts, totals.people),
      };
    });

    const previousCounts = emptyCounts();
    for (const type of Object.keys(entityTotals)) {
      const c = byDayEntity.get(`${previousDay}|${type}`);
      if (!c) continue;
      for (const status of STATUSES) previousCounts[status] += c[status];
      previousCounts.marked += c.marked;
    }
    const previous = {
      date: previousDay,
      ...finalizeCounts(previousCounts, totals.people),
    };

    const classes = classRows.map((c) => {
      const marked = Number(c.marked);
      const attended = Number(c.attended);
      return {
        id: c.id,
        name: c.name,
        level: c.level,
        total: Number(c.total),
        marked,
        attended,
        rate: marked ? Math.round((attended / marked) * 1000) / 10 : 0,
      };
    });

    const formations = formationRows.map((f) => {
      const marked = Number(f.marked);
      const attended = Number(f.attended);
      return {
        id: f.id,
        title: f.title,
        status: f.status,
        trainer: f.trainer,
        startDate: f.startDate,
        endDate: f.endDate,
        total: Number(f.total),
        marked,
        attended,
        rate: marked ? Math.round((attended / marked) * 1000) / 10 : 0,
      };
    });

    res.json({
      date: today,
      previousDate: previousDay,
      academicYear: yearRows[0]?.year || null,
      totals,
      today: {
        byEntity: todayByEntity,
        overall: todayOverall,
      },
      previous,
      trend,
      classes,
      formations,
      recent: recentRows.map((r) => ({ ...r, entityId: Number(r.entityId) })),
    });
  })
);

export default router;
