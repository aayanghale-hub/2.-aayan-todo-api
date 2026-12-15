// Dependency-free HTTP adapter for offline development and verification.
// Uses exactly the same database, route handlers, validation and error mapper.
import { createServer } from 'node:http';
import { taskRoutes } from './tasks.js';
import { HttpError, errorResponse } from './errors.js';
async function parseBody(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json')
    throw new HttpError(415, 'Content-Type must be application/json');
  let size = 0; const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= 32768) chunks.push(chunk);
  }
  if (size > 32768) throw new HttpError(413, 'Request body too large');
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new HttpError(400, 'Invalid JSON body'); }
}
export function createOfflineServer(store) {
  const routes = taskRoutes(store);
  return createServer(async (req, res) => {
    const send = (status, body, headers = {}) => {
      res.writeHead(status, { 'X-Content-Type-Options': 'nosniff', ...(status !== 204 ? {'Content-Type':'application/json; charset=utf-8'} : {}), ...headers });
      res.end(status === 204 ? undefined : JSON.stringify(body));
    };
    try {
      const url = new URL(req.url, 'http://localhost');
      const match = /^\/api\/tasks(?:\/([^/]+))?\/?$/.exec(url.pathname);
      const route = match && routes.find(r => r.method === req.method && r.path === (match[1] ? '/:id' : '/'));
      if (!route) throw new HttpError(404, 'Route not found');
      let id;
      try { id = match[1] && decodeURIComponent(match[1]); } catch { throw new HttpError(400, 'Invalid path identifier'); }
      const body = ['POST','PATCH'].includes(req.method) ? await parseBody(req) : undefined;
      send(...route.run({ id, body, query: url.searchParams }));
    } catch (err) { send(...errorResponse(err)); }
  });
}
