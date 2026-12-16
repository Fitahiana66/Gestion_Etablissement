import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import { pool } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import metaRoutes from './routes/meta.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import attendanceRoutes from './routes/attendance.routes.js';
import studentsRoutes from './routes/students.routes.js';
import staffRoutes from './routes/staff.routes.js';
import traineesRoutes from './routes/trainees.routes.js';
import classesRoutes from './routes/classes.routes.js';
import formationsRoutes from './routes/formations.routes.js';
import usersRoutes from './routes/users.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 5000);

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'Nash Présence API', date: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/meta', metaRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/trainees', traineesRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/formations', formationsRoutes);
app.use('/api/users', usersRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Ressource API introuvable.' });
});

/* En production, le serveur peut servir le build Vite du client. */
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

/* Gestion centralisée des erreurs */
app.use((err, req, res, next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Le contenu de la requête est invalide.' });
  }
  const status = Number(err.status) || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status >= 500 ? 'Une erreur interne est survenue. Veuillez réessayer.' : err.message,
  });
});

async function start() {
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    console.error('✖ Impossible de se connecter à MySQL.');
    console.error('  Vérifiez que MySQL est démarré et que server/.env est correct.');
    console.error(`  Détail : ${err.message}`);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`✔ API Nash Présence démarrée sur http://localhost:${PORT}`);
  });
}

start();
