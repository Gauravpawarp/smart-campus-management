import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { PDFParse } from 'pdf-parse';
import { z } from 'zod';
import { db } from '../db/client.js';
import { aiDocuments, aiEmbeddings } from '../db/schema.js';
import { fail, required } from '../lib/errors.js';
import { pdfDocumentSchema } from '../lib/validators.js';
import { AiService } from './ai.service.js';
import { downloadStoredPdf, removeStoredPdf, uploadStoredPdf } from './storage.service.js';

const maxPdfBytes = 10 * 1024 * 1024;
const maxTextLength = 120000;

async function extractText(bytes: Buffer) {
  if (bytes.length > maxPdfBytes) fail(413, 'PDF files must be 10 MB or smaller');
  if (!bytes.subarray(0, 1024).includes(Buffer.from('%PDF-'))) fail(400, 'The selected file is not a valid PDF');
  const parser = new PDFParse({ data: bytes });
  let text: string;
  try {
    text = (await parser.getText()).text.replace(/\0/g, '').trim();
  } catch {
    fail(422, 'Could not extract text from this PDF. Password-protected or damaged PDFs are not supported');
  } finally {
    await parser.destroy();
  }
  if (!text) fail(422, 'This PDF contains no extractable text; scanned PDFs need OCR before indexing');
  if (text.length > maxTextLength) fail(413, 'PDF text exceeds the 120,000-character indexing limit');
  return text;
}

export class PdfService {
  static async upload(
    input: z.infer<typeof pdfDocumentSchema>,
    originalName: string,
    bytes: Buffer,
    tenant: string,
    userId: string,
  ) {
    const text = await extractText(bytes);
    const fileName = originalName.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 255);
    if (!fileName) fail(400, 'The PDF needs a valid filename');
    const id = randomUUID();
    const storagePath = `${tenant}/${id}.pdf`;
    await uploadStoredPdf(storagePath, bytes);
    let indexed = false;
    try {
      const indexedDocument = await AiService.indexDocument(
        { ...input, sourceId: id, content: text },
        tenant,
      );
      indexed = true;
      await db.insert(aiDocuments).values({
        id,
        institutionId: tenant,
        sourceModule: input.sourceModule,
        title: input.title,
        originalFileName: fileName,
        storagePath,
        sizeBytes: bytes.length,
        createdBy: userId,
      });
      return {
        id,
        title: input.title,
        sourceModule: input.sourceModule,
        originalFileName: fileName,
        sizeBytes: bytes.length,
        chunks: indexedDocument.chunks,
      };
    } catch (error) {
      try {
        if (indexed)
          await db
            .delete(aiEmbeddings)
            .where(and(eq(aiEmbeddings.institutionId, tenant), eq(aiEmbeddings.sourceId, id)));
        await removeStoredPdf(storagePath);
      } catch (cleanupError) {
        console.error('Could not roll back a failed campus PDF upload', cleanupError);
        fail(502, 'PDF indexing failed and cleanup was incomplete; contact the campus administrator');
      }
      throw error;
    }
  }

  static async remove(tenant: string, id: string) {
    const [document] = await db
      .select()
      .from(aiDocuments)
      .where(and(eq(aiDocuments.id, id), eq(aiDocuments.institutionId, tenant)));
    required(document, 'Campus PDF not found');
    const bytes = await downloadStoredPdf(document.storagePath);
    await removeStoredPdf(document.storagePath);
    try {
      await db.transaction(async (tx) => {
        await tx
          .delete(aiEmbeddings)
          .where(and(eq(aiEmbeddings.institutionId, tenant), eq(aiEmbeddings.sourceId, id)));
        await tx
          .delete(aiDocuments)
          .where(and(eq(aiDocuments.id, id), eq(aiDocuments.institutionId, tenant)));
      });
    } catch (error) {
      try {
        await uploadStoredPdf(document.storagePath, bytes, true);
      } catch (restoreError) {
        console.error('Could not restore a campus PDF after a failed delete', restoreError);
        fail(502, 'PDF deletion failed and file restoration was incomplete; contact the campus administrator');
      }
      throw error;
    }
    return true;
  }
}
