import { Hono } from 'hono';
import { AiController } from '../controllers/ai.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
export const aiRoute = new Hono();
aiRoute.use('*', async (c, next) =>
  process.env.CAMPUS_AI_ENABLED === 'true' ? next() : c.json({ error: 'The campus assistant is deferred for this phase.' }, 404),
);
const admin = authMiddleware(['admin'], 'ai');
aiRoute.post('/chat', authMiddleware(undefined, 'ai'), AiController.chat);
aiRoute.post('/index', admin, AiController.indexDocument);
aiRoute.get('/documents', admin, AiController.documents);
aiRoute.post('/documents/:id/reindex', admin, AiController.reindex);
