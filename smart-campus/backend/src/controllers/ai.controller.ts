import { Context } from 'hono';
import { AiService } from '../services/ai.service.js';
import { aiChatSchema, indexDocumentSchema } from '../lib/validators.js';

export class AiController {
  static async chat(c: Context) {
    const body = await c.req.json();
    const validated = aiChatSchema.parse(body);
    const result = await AiService.chat(validated.message, validated.contextModule);
    return c.json(result, 200);
  }

  static async indexDocument(c: Context) {
    const body = await c.req.json();
    const validated = indexDocumentSchema.parse(body);
    const result = await AiService.indexDocument(validated);
    return c.json({ message: 'Document indexed into RAG pgvector store successfully', document: result }, 201);
  }
}
