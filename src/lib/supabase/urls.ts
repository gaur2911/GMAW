/**
 * Supabase address handling for setups where the server and the browser reach Supabase by
 * different names (for example Docker: the app container uses http://host.docker.internal:54321
 * while the browser uses http://localhost:54321).
 *
 *   NEXT_PUBLIC_SUPABASE_URL : address the BROWSER uses (always set)
 *   SUPABASE_INTERNAL_URL    : optional address the SERVER uses; falls back to the public one
 */
export function serverSupabaseUrl(): string {
  return process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!;
}

/** Signed links made on the server must be rewritten so the browser can open them. */
export function toPublicUrl(url: string): string {
  const internal = process.env.SUPABASE_INTERNAL_URL;
  const pub = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!internal || !pub || !url.startsWith(internal)) return url;
  return pub + url.slice(internal.length);
}
