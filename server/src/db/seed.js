/**
 * Initialisation complète de la base de données :
 *   npm run db:setup
 *
 * ATTENTION : ce script réinitialise les tables de l'application
 * (les données existantes dans la base nash_presence sont effacées).
 */
import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DB = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'nash_presence',
};

/* ----------------------------- Dates utilitaires ----------------------------- */
function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** Les 7 derniers jours ouvrés (lun.-ven.), du plus ancien à aujourd'hui. */
function lastBusinessDays(count) {
  const days = [];
  let cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  while (days.length < count) {
    const dow = cursor.getDay();
    if (dow !== 0 && dow !== 6) days.unshift(new Date(cursor));
    cursor = addDays(cursor, -1);
  }
  return days;
}

/* ----------------------------- Générateur pseudo-aléatoire ----------------------------- */
let rngState = 20261216;
function rand() {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return rngState / 4294967296;
}
function pick(arr) {
  return arr[Math.floor(rand() * arr.length)];
}

/* ----------------------------- Données de démonstration ----------------------------- */
const CLASSES = [
  { name: '6ème A', level: '6ème', year: '2026-2027' },
  { name: '6ème B', level: '6ème', year: '2026-2027' },
  { name: '5ème A', level: '5ème', year: '2026-2027' },
  { name: '4ème A', level: '4ème', year: '2026-2027' },
  { name: '3ème A', level: '3ème', year: '2026-2027' },
  { name: 'Terminale D', level: 'Terminale', year: '2026-2027' },
];

const STUDENT_NAMES = [
  // 6ème A
  ['Miora', 'Rakotomalala', 'F'], ['Toky', 'Andrianarisoa', 'M'], ['Fitia', 'Rasoanaivo', 'F'],
  ['Nantenaina', 'Raveloson', 'M'], ['Hery', 'Rakotonirina', 'M'],
  // 6ème B
  ['Aina', 'Raharisoa', 'F'], ['Faneva', 'Ranaivo', 'M'], ['Onja', 'Randriamalala', 'F'],
  ['Tiavina', 'Razafindrakoto', 'M'], ['Kanto', 'Andriamihaja', 'F'],
  // 5ème A
  ['Mihary', 'Ratovonirina', 'M'], ['Faniry', 'Ramanantsoa', 'F'], ['Rado', 'Rafanomezantsoa', 'M'],
  ['Antsa', 'Rakotondrabe', 'F'], ['Herinjaka', 'Razafimahatratra', 'M'],
  // 4ème A
  ['Nomena', 'Andrianjafy', 'F'], ['Fiderana', 'Ratsimba', 'M'], ['Soa', 'Raharimalala', 'F'],
  ['Tsiory', 'Ravelomanana', 'M'], ['Mamy', 'Rakotoarisoa', 'M'],
  // 3ème A
  ['Hasina', 'Razafiarison', 'F'], ['Mendrika', 'Rakotobe', 'M'], ['Ravaka', 'Andriantsitohaina', 'F'],
  ['Santatra', 'Rabe', 'M'], ['Fy', 'Randrianasolo', 'M'],
  // Terminale D
  ['Tokiniaina', 'Rasolofoniaina', 'M'], ['Rindraniaina', 'Rakotondrainibe', 'F'],
  ['Lova', 'Andriamalala', 'M'], ['Sarobidy', 'Rakotondrahaso', 'F'], ['Vatosoa', 'Razafindrazaka', 'F'],
];

const STAFF = [
  ['Jean-Marc', 'Rakotoarisoa', 'M', 'Directeur', 'Administration', '2015-09-01'],
  ['Hanitra', 'Rasoanaivo', 'F', 'Enseignante', 'Pédagogie', '2018-09-03'],
  ['Solofo', 'Andrianarivo', 'M', 'Enseignant', 'Pédagogie', '2017-09-04'],
  ['Lalaina', 'Rakotondrabe', 'F', 'Enseignante', 'Pédagogie', '2019-09-02'],
  ['Patrick', 'Raveloson', 'M', 'Surveillant général', 'Vie scolaire', '2016-09-05'],
  ['Voahangy', 'Razafimahatratra', 'F', 'Comptable', 'Comptabilité', '2020-01-06'],
  ['Tojo', 'Ranaivo', 'M', 'Responsable informatique', 'Informatique', '2021-03-01'],
  ['Christiane', 'Raharisoa', 'F', 'Secrétaire', 'Administration', '2019-01-07'],
  ['Bruno', 'Ratovonirina', 'M', "Agent d'entretien", 'Logistique', '2022-06-01'],
  ['Fanja', 'Andriamihaja', 'F', 'Documentaliste', 'Pédagogie', '2021-09-06'],
];

const FORMATIONS = [
  {
    title: 'Développement Web Full-Stack',
    trainer: 'M. Tojo Ranaivo',
    description: 'HTML, CSS, JavaScript, React, Node.js et bases de données MySQL.',
    start: '2026-09-07', end: '2027-02-27', status: 'en_cours',
  },
  {
    title: 'Bureautique avancée',
    trainer: 'Mme Lalaina Rakotondrabe',
    description: 'Word, Excel avancé, PowerPoint et outils collaboratifs.',
    start: '2026-11-02', end: '2026-12-18', status: 'en_cours',
  },
  {
    title: 'Comptabilité informatisée',
    trainer: 'Mme Voahangy Razafimahatratra',
    description: 'Saisie comptable, états financiers et logiciels de gestion.',
    start: '2027-01-11', end: '2027-04-30', status: 'a_venir',
  },
  {
    title: 'Anglais professionnel',
    trainer: 'M. Solofo Andrianarivo',
    description: 'Communication écrite et orale en contexte professionnel.',
    start: '2026-10-05', end: '2027-01-30', status: 'en_cours',
  },
  {
    title: 'Maintenance informatique',
    trainer: 'M. Tojo Ranaivo',
    description: 'Diagnostic matériel, installation et maintenance préventive.',
    start: '2026-03-02', end: '2026-06-26', status: 'terminee',
  },
];

// [prénom, nom, sexe, index formation (0-based), entreprise]
const TRAINEES = [
  ['Mialy', 'Rakotondrafara', 'F', 0, 'Telma'],
  ['Toky', 'Ravelonarivo', 'M', 0, 'Orange Madagascar'],
  ['Sarobidy', 'Andrianina', 'F', 0, 'BNI Madagascar'],
  ['Haja', 'Rakotoarisoa', 'M', 0, 'Airtel Madagascar'],
  ['Volana', 'Razafindrakoto', 'F', 1, "Ministère de l'Éducation Nationale"],
  ['Rija', 'Randrianarisoa', 'M', 1, 'LPTIC'],
  ['Fanja', 'Rasoanaivo', 'F', 1, 'CNaPS'],
  ['Tiana', 'Andriamahefa', 'M', 2, 'BNI Madagascar'],
  ['Niry', 'Rakotomalala', 'F', 2, 'Telma'],
  ['Andry', 'Razafimahatratra', 'M', 2, 'Socolait'],
  ['Fara', 'Raharisoa', 'F', 3, 'Alliance Française'],
  ['Mamy', 'Randriamihaja', 'M', 3, 'Orange Madagascar'],
  ['Onja', 'Raveloson', 'F', 3, 'Airtel Madagascar'],
  ['Herizo', 'Rakotondrabe', 'M', 4, 'LPTIC'],
  ['Tahiry', 'Andrianarivo', 'F', 4, 'Telma'],
  ['Solofo', 'Ranaivo', 'M', 4, 'BNI Madagascar'],
];

const STATUSES = [
  ['present', 0.84],
  ['late', 0.06],
  ['absent', 0.07],
  ['excused', 0.03],
];

function randomStatus() {
  const r = rand();
  let acc = 0;
  for (const [status, weight] of STATUSES) {
    acc += weight;
    if (r < acc) return status;
  }
  return 'present';
}

function randomNote(status) {
  if (status === 'late') return rand() < 0.4 ? 'Retard de transport' : null;
  if (status === 'absent') return rand() < 0.35 ? 'Absence non justifiée' : null;
  if (status === 'excused') return pick(['Certificat médical', 'Raison familiale', 'Convocation administrative']);
  return null;
}

function phone(prefix) {
  const a = String(Math.floor(rand() * 90 + 10));
  const b = String(Math.floor(rand() * 900 + 100));
  const c = String(Math.floor(rand() * 90 + 10));
  return `${prefix} ${a} ${b} ${c}`;
}

function slug(str) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
}

/* ----------------------------- Script principal ----------------------------- */
async function main() {
  console.log('→ Connexion au serveur MySQL...');
  const root = await mysql.createConnection({
    host: DB.host,
    port: DB.port,
    user: DB.user,
    password: DB.password,
    multipleStatements: true,
    charset: 'utf8mb4',
  });

  const schema = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
  console.log('→ Création de la base et des tables...');
  await root.query(schema);

  await root.query(`USE \`${DB.database}\`;`);
  await root.query('SET FOREIGN_KEY_CHECKS = 0;');
  for (const table of ['attendance', 'trainees', 'staff', 'students', 'formations', 'classes', 'users']) {
    await root.query(`TRUNCATE TABLE \`${table}\`;`);
  }
  await root.query('SET FOREIGN_KEY_CHECKS = 1;');

  const conn = await root;

  /* ---------- Utilisateurs ---------- */
  console.log('→ Création des comptes...');
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const userHash = await bcrypt.hash('Agent@123', 10);
  const [adminResult] = await conn.query(
    `INSERT INTO users (full_name, email, password_hash, role, is_active) VALUES (?, ?, ?, 'admin', 1)`,
    ['Administrateur EMIT', 'admin@emit.mg', adminHash]
  );
  const adminId = adminResult.insertId;
  await conn.query(
    `INSERT INTO users (full_name, email, password_hash, role, is_active) VALUES (?, ?, ?, 'user', 1)`,
    ['Mihary Rakoto', 'agent@emit.mg', userHash]
  );

  /* ---------- Classes ---------- */
  console.log('→ Insertion des classes...');
  const classIds = [];
  for (const c of CLASSES) {
    const [r] = await conn.query(
      `INSERT INTO classes (name, level, academic_year) VALUES (?, ?, ?)`,
      [c.name, c.level, c.year]
    );
    classIds.push(r.insertId);
  }

  /* ---------- Élèves ---------- */
  console.log('→ Insertion des élèves...');
  const year = new Date().getFullYear();
  const studentIds = [];
  for (let i = 0; i < STUDENT_NAMES.length; i++) {
    const [firstName, lastName, gender] = STUDENT_NAMES[i];
    const classIndex = Math.floor(i / 5);
    const classId = classIds[classIndex];
    const matricule = `ELV-${year}-${String(i + 1).padStart(3, '0')}`;
    // Âge approximatif selon le niveau (6ème ≈ 11 ans, Terminale ≈ 17 ans)
    const age = 11 + classIndex * 1.2 + Math.floor(rand() * 2);
    const birthYear = year - Math.round(age);
    const birthDate = `${birthYear}-${String(Math.floor(rand() * 12) + 1).padStart(2, '0')}-${String(
      Math.floor(rand() * 27) + 1
    ).padStart(2, '0')}`;
    const guardianName = `M. / Mme ${lastName}`;
    const [r] = await conn.query(
      `INSERT INTO students (matricule, first_name, last_name, gender, birth_date, class_id, guardian_name, guardian_phone, email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        matricule, firstName, lastName, gender, birthDate, classId, guardianName,
        phone(pick(['032', '033', '034', '038'])),
        `${slug(firstName)}.${slug(lastName)}@eleve.emit.mg`,
      ]
    );
    studentIds.push(r.insertId);
  }

  /* ---------- Personnel ---------- */
  console.log('→ Insertion du personnel...');
  const staffIds = [];
  for (let i = 0; i < STAFF.length; i++) {
    const [firstName, lastName, gender, roleTitle, department, hireDate] = STAFF[i];
    const [r] = await conn.query(
      `INSERT INTO staff (matricule, first_name, last_name, gender, role_title, department, email, phone, hire_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `PRS-${year}-${String(i + 1).padStart(3, '0')}`, firstName, lastName, gender, roleTitle, department,
        `${slug(firstName)}.${slug(lastName)}@emit.mg`,
        phone(pick(['032', '034', '038'])), hireDate,
      ]
    );
    staffIds.push(r.insertId);
  }

  /* ---------- Formations & participants ---------- */
  console.log('→ Insertion des formations et participants...');
  const formationIds = [];
  for (const f of FORMATIONS) {
    const [r] = await conn.query(
      `INSERT INTO formations (title, trainer, description, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [f.title, f.trainer, f.description, f.start, f.end, f.status]
    );
    formationIds.push(r.insertId);
  }

  const traineeIds = [];
  for (let i = 0; i < TRAINEES.length; i++) {
    const [firstName, lastName, gender, fIndex, company] = TRAINEES[i];
    const [r] = await conn.query(
      `INSERT INTO trainees (matricule, first_name, last_name, gender, formation_id, company, email, phone)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `PAR-${year}-${String(i + 1).padStart(3, '0')}`, firstName, lastName, gender, formationIds[fIndex], company,
        `${slug(firstName)}.${slug(lastName)}@participant.emit.mg`,
        phone(pick(['032', '033', '034', '038'])),
      ]
    );
    traineeIds.push(r.insertId);
  }

  /* ---------- Présences des 7 derniers jours ouvrés ---------- */
  console.log('→ Génération des présences (7 jours ouvrés)...');
  const days = lastBusinessDays(7);
  const todayISO = toISO(new Date());
  const rows = [];
  for (const day of days) {
    const dayISO = toISO(day);
    const isToday = dayISO === todayISO;

    const pushEntity = (type, ids) => {
      ids.forEach((id, index) => {
        // Aujourd'hui : quelques présences restent à saisir pour la démo.
        if (isToday && index % 9 === 0) return;
        const status = randomStatus();
        rows.push([type, id, dayISO, status, randomNote(status), adminId]);
      });
    };

    pushEntity('student', studentIds);
    pushEntity('staff', staffIds);
    pushEntity('trainee', traineeIds);
  }

  const CHUNK = 200;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    const placeholders = chunk.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
    await conn.query(
      `INSERT INTO attendance (entity_type, entity_id, attendance_date, status, note, recorded_by)
       VALUES ${placeholders}
       ON DUPLICATE KEY UPDATE status = VALUES(status), note = VALUES(note), recorded_by = VALUES(recorded_by)`,
      chunk.flat()
    );
  }

  console.log(`✔ Base \`${DB.database}\` prête : ${studentIds.length} élèves, ${staffIds.length} personnels, ${traineeIds.length} participants, ${rows.length} présences.`);
  console.log('  Comptes de démonstration :');
  console.log('   • Administrateur : admin@emit.mg / Admin@123');
  console.log('   • Utilisateur    : agent@emit.mg / Agent@123');
  await conn.end();
}

main().catch((err) => {
  console.error('✖ Échec de l’initialisation :', err.message);
  if (err.code === 'ECONNREFUSED') {
    console.error('  Vérifiez que le serveur MySQL/MariaDB est démarré et que les identifiants du fichier server/.env sont corrects.');
  }
  process.exit(1);
});
