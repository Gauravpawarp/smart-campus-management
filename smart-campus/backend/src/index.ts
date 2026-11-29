import { serve } from '@hono/node-server';
import { app } from './app.js';
import { closeDatabase } from './db/client.js';
const server = serve(
  {
    fetch: app.fetch,
    port: Number(process.env.PORT) || 3000,
    hostname: process.env.HOST,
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
