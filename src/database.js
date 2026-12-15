import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
export function openDatabase(file = './data/tasks.sqlite') {
  const path = file === ':memory:' ? file : resolve(file);
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 100),
      description TEXT NOT NULL DEFAULT '',
      isCompleted INTEGER NOT NULL DEFAULT 0 CHECK(isCompleted IN (0,1)),
      dueDate TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    ); CREATE INDEX IF NOT EXISTS tasks_completed ON tasks(isCompleted);`);
  const row = r => r ? { ...r, isCompleted: Boolean(r.isCompleted) } : null;
  const get = id => row(db.prepare('SELECT * FROM tasks WHERE id = ?').get(id));
  return {
    path, close: () => db.close(),
    create(value) {
      const id = randomUUID(), now = new Date().toISOString();
      db.prepare('INSERT INTO tasks VALUES (?, ?, ?, ?, ?, ?, ?)').run(
        id, value.title, value.description ?? '', Number(value.isCompleted ?? false), value.dueDate ?? null, now, now);
      return get(id);
    },
    list(completed) {
      const rows = completed === undefined
        ? db.prepare('SELECT * FROM tasks ORDER BY createdAt, id').all()
        : db.prepare('SELECT * FROM tasks WHERE isCompleted = ? ORDER BY createdAt, id').all(Number(completed));
      return rows.map(row);
    }, get,
    update(id, value) {
      const keys = Object.keys(value);
      // All column names come from the validation allowlist.
      const allowed = new Set(['title','description','isCompleted','dueDate']);
      if (!keys.length || keys.some(k => !allowed.has(k))) throw new Error('Invalid update columns');
      const args = keys.map(k => k === 'isCompleted' ? Number(value[k]) : value[k]);
      return row(db.prepare(`UPDATE tasks SET ${keys.map(k => `${k} = ?`).join(', ')}, updatedAt = ? WHERE id = ? RETURNING *`)
        .get(...args, new Date().toISOString(), id));
    },
    remove(id) { return db.prepare('DELETE FROM tasks WHERE id = ?').run(id).changes > 0; }
  };
}
