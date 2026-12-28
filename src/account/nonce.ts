/** Google signs the hashed value into its answer and Supabase compares it, so a stolen answer can't be reused. */
export async function newNonce() {
  const nonce = crypto.randomUUID();
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce));
  return { nonce, hashed: Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('') };
}
