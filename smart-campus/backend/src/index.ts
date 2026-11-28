import { serve } from '@hono/node-server';
import { app } from './app.js';
import { closeDatabase } from './db/client.js';
const isolated = process.env.CAMPUS_ISOLATED === '1';
if (isolated)
  console.log('Disposable PostgreSQL with pgvector is ready. Records last until this process exits.');
const server = serve(
  {
    fetch: app.fetch,
    port: Number(process.env.PORT) || 3000,
    hostname: isolated ? '127.0.0.1' : process.env.HOST,
  },
  (info) => {
    console.log('Campus API listening on port ' + info.port);
  },
);
function stop() {
  server.close(() => {
    void closeDatabase();
  });
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
