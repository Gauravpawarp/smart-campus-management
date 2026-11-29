import type { Context } from 'hono';
import { AiService } from '../services/ai.service.js';
import { PdfService } from '../services/pdf.service.js';
import { aiChatSchema, indexDocumentSchema, pdfDocumentSchema, id } from '../lib/validators.js';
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
  static async uploadPdf(c: Context) {
    const body = await c.req.parseBody();
    const metadata = pdfDocumentSchema.parse({
      sourceModule: body.sourceModule,
      title: body.title,
    });
    const file = body.file;
    if (!(file instanceof File)) return c.json({ error: 'Select a PDF file to upload' }, 400);
    return c.json(
      {
        document: await PdfService.upload(
          metadata,
          file.name,
          Buffer.from(await file.arrayBuffer()),
          actor(c).institutionId,
          actor(c).userId,
        ),
      },
      201,
    );
  }
  static async deletePdf(c: Context) {
    return c.json({ deleted: await PdfService.remove(actor(c).institutionId, id.parse(c.req.param('id'))) });
  }
  static async reindex(c: Context) {
    return c.json({ document: await AiService.reindex(actor(c).institutionId, id.parse(c.req.param('id'))) });
  }
}
