import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createBrowserClient,
  createBrowserClientFromConfig,
} from "@/lib/supabase-browser";

let clientPromise: Promise<SupabaseClient | null> | null = null;

/**
 * Get a Supabase browser client, from env or from /api/config/supabase.
 * Result is cached to avoid repeated /api/config/supabase fetches.
 * Use this from both authedFetch and auth page so config is fetched at most once.
 */
export function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (clientPromise !== null) return clientPromise;
  clientPromise = (async () => {
    let client = createBrowserClient();
    if (!client) {
      const configRes = await fetch("/api/config/supabase", {
        credentials: "include",
      });
      if (configRes.ok) {
        const data = (await configRes.json()) as {
          url?: string;
          anonKey?: string;
        };
        if (data?.url && data?.anonKey) {
          client = createBrowserClientFromConfig({
            url: data.url,
            anonKey: data.anonKey,
          });
        }
      }
    }
    return client;
  })();
  return clientPromise;
}
