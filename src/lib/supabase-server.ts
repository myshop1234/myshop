import { createClient } from "@supabase/supabase-js";
import type { User } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY!;

/**
 * Create a Supabase client that uses the user's JWT for RLS.
 * Use only on the server. Does NOT use the service role key.
 * Pass the access token from the request (e.g. Authorization: Bearer <token>).
 */
export function createSupabaseServerClient(accessToken: string) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_ANON_KEY for server client.");
  }
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Get the access token from a Request (Authorization: Bearer <token> or cookie).
 */
export function getAccessTokenFromRequest(request: Request): string | null {
  const authHeader = request.headers.get("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim() || null;
  }
  return null;
}

/**
 * Get the authenticated Supabase user from a request.
 * Returns the user if the JWT is valid; otherwise null.
 * Use this to require auth: if null, return 401.
 */
export async function getSupabaseUser(request: Request): Promise<User | null> {
  const token = getAccessTokenFromRequest(request);
  if (!token) return null;
  const client = createSupabaseServerClient(token);
  const { data: { user }, error } = await client.auth.getUser(token);
  if (error || !user) return null;
  return user;
}
