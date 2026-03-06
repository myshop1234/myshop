import { createClient } from "@supabase/supabase-js";

/**
 * Supabase Admin client (service role) - server-only.
 * Never expose this client or SUPABASE_SERVICE_ROLE_KEY to the client.
 * Uses untyped client; route handlers apply explicit types where needed.
 */
export function createSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. " +
        "Admin client is server-only and must not be used in client components."
    );
  }

  if (anonKey && serviceRoleKey === anonKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY must be the service_role secret from Supabase Dashboard > Settings > API, not the anon key. " +
        "Replace it with the 'service_role' secret (under Project API keys)."
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
