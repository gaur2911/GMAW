import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Db } from "@/lib/supabase/admin";
import { serverSupabaseUrl } from "@/lib/supabase/urls";

/**
 * Supabase client for server components and route handlers, acting AS THE LOGGED-IN USER.
 * Row Level Security applies to everything done with this client.
 */
export async function createClient(): Promise<Db> {
  const cookieStore = await cookies();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createServerClient<any, "public">(serverSupabaseUrl(), process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a server component: the middleware refreshes the session instead.
        }
      },
    },
  }) as unknown as Db;
}
