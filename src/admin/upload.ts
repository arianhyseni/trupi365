import { databaseUrl, publishableKey } from '../account/database';
import { supabase } from '../account/supabase';

export class Cancelled extends Error {}

interface Options {
  /** How many of the file's bytes have left this computer. */
  onProgress?: (sent: number) => void;
  signal?: AbortSignal;
}

/** Saves a private file of "Njohuritë". The same request as Supabase's own upload, which can't tell how far it is. */
export async function sendFile(path: string, file: Blob, { onProgress, signal }: Options = {}): Promise<void> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (signal?.aborted) throw new Cancelled();
  const form = new FormData();
  form.append('cacheControl', '3600');
  form.append('', file);
  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', `${databaseUrl}/storage/v1/object/knowledge/${path}`);
    request.setRequestHeader('apikey', publishableKey);
    request.setRequestHeader('Authorization', `Bearer ${data.session?.access_token ?? publishableKey}`);
    request.setRequestHeader('x-upsert', 'false');
    // What is sent is slightly larger than the file itself.
    request.upload.onprogress = (event) => onProgress?.(Math.min(event.loaded, file.size));
    request.onload = () => (request.status < 300 ? resolve() : reject(new Error(`Upload ${request.status}: ${request.responseText}`)));
    request.onerror = () => reject(new Error('Upload failed'));
    request.onabort = () => reject(new Cancelled());
    signal?.addEventListener('abort', () => request.abort());
    request.send(form);
  });
}
