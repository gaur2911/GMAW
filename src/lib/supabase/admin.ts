import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serverSupabaseUrl } from "@/lib/supabase/urls";

/**
 * Service-role Supabase client. BYPASSES Row Level Security.
 * SERVER ONLY: import it from route handlers, server actions and scripts, never from client code.
 * Always work out WHO the caller is (and what they may do) before using it.
 *
 * The client is untyped (rows are plain objects) to keep the code simple to read.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = SupabaseClient<any, "public", any>;

let cached: Db | null = null;

export function admin(): Db {
  if (!cached) {
    const url = serverSupabaseUrl();
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("Supabase environment variables are not set. See .env.example.");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    cached = createClient<any, "public", any>(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  }
  return cached;
}
