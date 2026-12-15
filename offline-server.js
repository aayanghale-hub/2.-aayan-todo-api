import { createOfflineServer } from './src/offline.js';
import { openDatabase } from './src/database.js';
const store = openDatabase(process.env.DB_PATH);
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const server = createOfflineServer(store).listen(port, host, () => {
  console.log(`Offline HTTP API: http://${host}:${port}/api/tasks`);
  console.log(`SQLite database: ${store.path}`);
});
for (const signal of ['SIGINT','SIGTERM']) process.on(signal, () => server.close(() => { store.close(); process.exit(0); }));
