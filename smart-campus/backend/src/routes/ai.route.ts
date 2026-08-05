import { Hono } from 'hono';
import { AiController } from '../controllers/ai.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

export const aiRoute = new Hono();

aiRoute.post('/chat', authMiddleware(), AiController.chat);
aiRoute.post('/index', authMiddleware(['admin']), AiController.indexDocument);
