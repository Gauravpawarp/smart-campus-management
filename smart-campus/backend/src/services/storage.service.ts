import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { fail } from '../lib/errors.js';

let storageClient: SupabaseClient | undefined;
function bucket() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) fail(503, 'Configure Supabase Storage on the backend before managing campus PDFs');
  storageClient ??= createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return storageClient.storage.from(process.env.SUPABASE_STORAGE_BUCKET || 'campus-pdfs');
}

export async function uploadStoredPdf(path: string, bytes: Buffer, upsert = false) {
  const storage = bucket();
  try {
    const { error } = await storage.upload(path, bytes, {
      contentType: 'application/pdf',
      upsert,
    });
    if (error) fail(502, 'Supabase Storage could not save the campus PDF');
  } catch {
    fail(502, 'Supabase Storage could not save the campus PDF');
  }
}

export async function downloadStoredPdf(path: string) {
  const storage = bucket();
  try {
    const { data, error } = await storage.download(path);
    if (error || !data) fail(502, 'Supabase Storage could not read the campus PDF');
    return Buffer.from(await data.arrayBuffer());
  } catch {
    fail(502, 'Supabase Storage could not read the campus PDF');
  }
}

export async function removeStoredPdf(path: string) {
  const storage = bucket();
  try {
    const { error } = await storage.remove([path]);
    if (error) fail(502, 'Supabase Storage could not remove the campus PDF');
  } catch {
    fail(502, 'Supabase Storage could not remove the campus PDF');
  }
}
