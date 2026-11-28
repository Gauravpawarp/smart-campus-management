import type { Context } from 'hono';
import { AiService } from '../services/ai.service.js';
import { aiChatSchema, indexDocumentSchema, id } from '../lib/validators.js';
import { actor } from '../middleware/authMiddleware.js';
export class AiController {
  static async chat(c: Context) {
    const q = aiChatSchema.parse(await c.req.json());
    return c.json(await AiService.chat(q.message, q.contextModule, actor(c).institutionId));
  }
  static async indexDocument(c: Context) {
    return c.json(
      {
        document: await AiService.indexDocument(
          indexDocumentSchema.parse(await c.req.json()),
          actor(c).institutionId,
        ),
      },
      201,
    );
  }
  static async documents(c: Context) {
    return c.json({ documents: await AiService.documents(actor(c).institutionId) });
  }
  static async reindex(c: Context) {
    return c.json({ document: await AiService.reindex(actor(c).institutionId, id.parse(c.req.param('id'))) });
  }
}
