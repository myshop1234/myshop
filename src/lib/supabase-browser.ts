import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase client for browser / client components.
 * Prefers NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
 * If missing, you can get url/anonKey from GET /api/config/supabase (server env) and pass to createBrowserClientFromConfig.
 * Do not use on the server; use supabase-server for API routes.
 */
export function createBrowserClient(): SupabaseClient | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  return createClient(supabaseUrl, supabaseAnonKey);
}

/** Create a browser client from url + anonKey (e.g. from GET /api/config/supabase). */
export function createBrowserClientFromConfig(config: {
  url: string;
  anonKey: string;
}): SupabaseClient {
  return createClient(config.url, config.anonKey);
}
