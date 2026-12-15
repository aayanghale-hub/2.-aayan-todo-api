# Database setup — SQLite

Requires Node.js 22.13+ (Node 22 LTS recommended). SQLite is a persistent relational database, built into Node via node:sqlite. No separate database service is needed.

1. Open the project folder in VS Code. Run npm install.
2. Copy .env.example to .env (PowerShell: Copy-Item .env.example .env).
3. Set PORT=3000, HOST=127.0.0.1, DB_PATH=./data/tasks.sqlite.
4. Run npm start. The database folder, table and index are created automatically.
5. Import the Postman collection and send the saved requests in order.
6. To prove persistence, create a task, stop the server, restart and retrieve the same ID.
7. Run npm run test:express to test Express. npm test checks the shared logic through the offline adapter, including sanitized 500 responses.

The report's test screenshots were captured using the offline HTTP adapter because npm registry access was unavailable. Express requires local testing. Keep .env, SQLite files and node_modules out of Git. Add authentication, HTTPS, rate limits and monitoring before internet deployment.
