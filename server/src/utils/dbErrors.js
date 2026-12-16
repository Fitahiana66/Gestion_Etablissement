import { HttpError } from './http.js';

/**
 * Traduit les erreurs MySQL les plus courantes en messages compréhensibles.
 */
export function rethrowDbError(err, { duplicate, foreignKey } = {}) {
  if (err?.code === 'ER_DUP_ENTRY') {
    throw new HttpError(409, duplicate || 'Cette valeur existe déjà.');
  }
  if (err?.errno === 1451) {
    throw new HttpError(409, foreignKey || 'Impossible de supprimer : cet élément est encore utilisé.');
  }
  throw err;
}
