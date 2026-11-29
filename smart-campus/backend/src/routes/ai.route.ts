import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { AiController } from '../controllers/ai.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
export const aiRoute = new Hono();
aiRoute.use('*', async (c, next) =>
  process.env.CAMPUS_AI_ENABLED === 'true' ? next() : c.json({ error: 'The campus assistant is disabled on this server.' }, 404),
);
const admin = authMiddleware(['admin'], 'ai');
aiRoute.post('/chat', authMiddleware(undefined, 'ai'), AiController.chat);
aiRoute.post('/index', admin, AiController.indexDocument);
aiRoute.get('/documents', admin, AiController.documents);
aiRoute.post(
  '/documents',
  admin,
  bodyLimit({
    maxSize: 11 * 1024 * 1024,
    onError: (c) => c.json({ error: 'PDF upload request exceeds 11 MB' }, 413),
  }),
  AiController.uploadPdf,
);
aiRoute.delete('/documents/:id', admin, AiController.deletePdf);
aiRoute.post('/documents/:id/reindex', admin, AiController.reindex);
