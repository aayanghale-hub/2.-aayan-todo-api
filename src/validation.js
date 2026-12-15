import { HttpError } from './errors.js';
const bad = message => { throw new HttpError(400, message); };
export function validateTask(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) bad('Expected a JSON object');
  const allowed = ['title', 'description', 'isCompleted', 'dueDate'];
  for (const key of Object.keys(body)) if (!allowed.includes(key)) bad(`Unknown field: ${key}`);
  if (partial && !Object.keys(body).length) bad('Provide at least one field');
  const value = {};
  if (!partial || Object.hasOwn(body, 'title')) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 100)
      bad('Title is required and must contain 1–100 characters');
    value.title = body.title.trim();
  }
  if (Object.hasOwn(body, 'description')) {
    if (typeof body.description !== 'string' || body.description.length > 5000) bad('Description must be a string of at most 5000 characters');
    value.description = body.description;
  }
  if (Object.hasOwn(body, 'isCompleted')) {
    if (typeof body.isCompleted !== 'boolean') bad('isCompleted must be a boolean');
    value.isCompleted = body.isCompleted;
  }
  if (Object.hasOwn(body, 'dueDate')) {
    const d = body.dueDate;
    if (d === null) value.dueDate = null;
    else {
      if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(d) || !Number.isFinite(Date.parse(d))) bad('dueDate must be an ISO 8601 timestamp or null');
      const day = d.slice(0,10);
      const calendar = new Date(day + 'T00:00:00Z');
      if (!Number.isFinite(calendar.getTime()) || calendar.toISOString().slice(0,10) !== day) bad('Invalid dueDate calendar date');
      value.dueDate = new Date(d).toISOString();
    }
  }
  return value;
}
export function completedFilter(values) {
  if (values.length === 0) return undefined;
  if (values.length !== 1 || !['true','false'].includes(values[0])) bad('completed must be true or false');
  return values[0] === 'true';
}
