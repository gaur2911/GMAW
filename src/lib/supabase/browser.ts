"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Supabase client for client components (login, sign-out, direct uploads). */
export function createBrowser() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
