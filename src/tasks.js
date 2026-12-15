import { HttpError } from './errors.js';
import { validateTask, completedFilter } from './validation.js';
const found = task => { if (!task) throw new HttpError(404, 'Task not found'); return task; };
export function taskRoutes(store) {
  return [
    { method: 'POST', path: '/', run: ({ body }) => {
      const task = store.create(validateTask(body));
      return [201, task, { Location: `/api/tasks/${task.id}` }];
    } },
    { method: 'GET', path: '/', run: ({ query }) => [200, store.list(completedFilter(query.getAll('completed')))] },
    { method: 'GET', path: '/:id', run: ({ id }) => [200, found(store.get(id))] },
    { method: 'PATCH', path: '/:id', run: ({ id, body }) => [200, found(store.update(id, validateTask(body, true)))] },
    { method: 'DELETE', path: '/:id', run: ({ id }) => {
      if (!store.remove(id)) throw new HttpError(404, 'Task not found');
      return [204];
    } }
  ];
}
