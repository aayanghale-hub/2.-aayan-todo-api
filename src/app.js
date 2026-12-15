import express from 'express';
import { taskRoutes } from './tasks.js';
import { HttpError, errorResponse } from './errors.js';
export function createApp(store) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); next(); });
  app.use(express.json({ limit: '32kb', strict: true }));
  const router = express.Router();
  for (const route of taskRoutes(store)) {
    router[route.method.toLowerCase()](route.path, (req, res) => {
      if (['POST','PATCH'].includes(req.method) && !req.is('application/json'))
        throw new HttpError(415, 'Content-Type must be application/json');
      const [status, body, headers] = route.run({
        id: req.params.id, body: req.body,
        query: new URL(req.originalUrl, 'http://localhost').searchParams
      });
      if (headers) res.set(headers);
      if (status === 204) return res.status(status).end();
      res.status(status).json(body);
    });
  }
  app.use('/api/tasks', router);
  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const [status, body] = errorResponse(err);
    res.status(status).json(body);
  });
  return app;
}
