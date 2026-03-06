import { getSupabaseClient } from "@/lib/supabase-client-cached";

const TOKEN_CACHE_MS = 30_000; // 30s
let cachedToken: string | null = null;
let cacheExpiry = 0;

/** Call after logout so the next authedFetch does not use a stale token. */
export function clearAuthedFetchTokenCache(): void {
  cachedToken = null;
  cacheExpiry = 0;
}

async function getToken(): Promise<string | null> {
  const now = Date.now();
  if (cachedToken !== null && now < cacheExpiry) return cachedToken;
  const client = await getSupabaseClient();
  if (!client) return null;
  const {
    data: { session },
  } = await client.auth.getSession();
  const token = session?.access_token ?? null;
  cachedToken = token;
  cacheExpiry = now + TOKEN_CACHE_MS;
  return token;
}

/**
 * Fetch with Supabase JWT in Authorization header when the user has a session.
 * Token is cached briefly to avoid calling getSession() on every request.
 */
export async function authedFetch(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const token = await getToken();
  const headers = new Headers(init?.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  return fetch(path, {
    ...init,
    credentials: "include",
    headers,
  });
}
