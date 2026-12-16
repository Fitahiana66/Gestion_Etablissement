import { Router } from 'express';
import { query } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

const DEFAULT_STAFF_ROLES = [
  'Enseignant',
  'Enseignante',
  'Enseignant principal',
  'Directeur',
  'Surveillant général',
  'Secrétaire',
  'Comptable',
  'Responsable informatique',
  'Documentaliste',
  "Agent d'entretien",
  'Autre',
];

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [classes, formations, departments, staffRoles, years] = await Promise.all([
      query(
        `SELECT c.id, c.name, c.level, c.academic_year AS academicYear,
                COUNT(s.id) AS studentCount
         FROM classes c
         LEFT JOIN students s ON s.class_id = c.id
         GROUP BY c.id
         ORDER BY c.level, c.name`
      ),
      query(
        `SELECT f.id, f.title, f.trainer, f.status, f.start_date AS startDate, f.end_date AS endDate,
                COUNT(t.id) AS traineeCount
         FROM formations f
         LEFT JOIN trainees t ON t.formation_id = f.id
         GROUP BY f.id
         ORDER BY FIELD(f.status, 'en_cours', 'a_venir', 'terminee'), f.title`
      ),
      query(`SELECT DISTINCT department FROM staff WHERE department <> '' ORDER BY department`),
      query(`SELECT DISTINCT role_title AS role FROM staff WHERE role_title <> '' ORDER BY role_title`),
      query(`SELECT DISTINCT academic_year AS year FROM classes ORDER BY year DESC`),
    ]);

    res.json({
      classes: classes.map((c) => ({ ...c, studentCount: Number(c.studentCount) })),
      formations: formations.map((f) => ({ ...f, traineeCount: Number(f.traineeCount) })),
      departments: departments.map((d) => d.department),
      staffRoles: [...new Set([...DEFAULT_STAFF_ROLES, ...staffRoles.map((r) => r.role)])],
      academicYears: years.map((y) => y.year),
      currentAcademicYear: years[0]?.year || '2026-2027',
    });
  })
);

export default router;
