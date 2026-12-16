import { query } from '../config/db.js';

/**
 * Génère un matricule unique du type PREFIX-ANNÉE-001.
 * `table` provient exclusivement du code serveur (jamais d'une entrée utilisateur).
 */
export async function generateMatricule(prefix, table) {
  const year = new Date().getFullYear();
  const rows = await query(
    `SELECT matricule FROM \`${table}\` WHERE matricule LIKE ?`,
    [`${prefix}-${year}-%`]
  );
  const used = new Set(
    rows
      .map((r) => Number(String(r.matricule).split('-').pop()))
      .filter((n) => Number.isInteger(n))
  );
  let next = 1;
  while (used.has(next)) next += 1;
  return `${prefix}-${year}-${String(next).padStart(3, '0')}`;
}
