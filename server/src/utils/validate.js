import { HttpError } from './http.js';

export function requiredString(value, label, { max = 160, min = 1 } = {}) {
  const str = typeof value === 'string' ? value.trim() : '';
  if (str.length < min) throw new HttpError(400, `${label} est obligatoire.`);
  if (str.length > max) throw new HttpError(400, `${label} ne doit pas dépasser ${max} caractères.`);
  return str;
}

export function optionalString(value, { max = 255 } = {}) {
  if (value === undefined || value === null) return null;
  const str = String(value).trim();
  if (!str) return null;
  if (str.length > max) throw new HttpError(400, `Le texte ne doit pas dépasser ${max} caractères.`);
  return str;
}

export function optionalEmail(value) {
  const email = optionalString(value, { max: 160 });
  if (!email) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, "L'adresse e-mail n'est pas valide.");
  }
  return email.toLowerCase();
}

export function optionalDate(value, label = 'La date') {
  if (value === undefined || value === null || value === '') return null;
  const str = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str) || Number.isNaN(new Date(`${str}T00:00:00`).getTime())) {
    throw new HttpError(400, `${label} n'est pas valide.`);
  }
  return str;
}

export function requiredDate(value, label = 'La date') {
  const date = optionalDate(value, label);
  if (!date) throw new HttpError(400, `${label} est obligatoire.`);
  return date;
}

export function positiveInt(value, label = 'La valeur') {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, `${label} est invalide.`);
  return n;
}

export function oneOf(value, allowed, label, fallback) {
  if ((value === undefined || value === null || value === '') && fallback !== undefined) return fallback;
  if (!allowed.includes(value)) throw new HttpError(400, `${label} est invalide.`);
  return value;
}

export function paginationParams(query, defaultLimit = 100) {
  const limit = Math.min(Math.max(Number(query.limit) || defaultLimit, 1), 500);
  const offset = Math.max(Number(query.offset) || 0, 0);
  return { limit, offset };
}
