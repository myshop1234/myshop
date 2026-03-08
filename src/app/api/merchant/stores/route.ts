import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

export async function GET(request: Request) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) {
      return jsonError("Unauthorized", 401);
    }

    const token = getAccessTokenFromRequest(request);
    if (!token) {
      return jsonError("Unauthorized", 401);
    }

    const supabase = createSupabaseServerClient(token);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return jsonError("Forbidden", 403, profileError ? normalizeSupabaseError(profileError) : undefined);
    }

    const role = profile.role as string;
    if (role !== "merchant" && role !== "admin") {
      return jsonError("Forbidden", 403);
    }

    const { data: stores, error: storesError } = await supabase
      .from("stores")
      .select("id, name, slug, description, status, verification_status, is_verified, verification_requested_at, admin_note, reviewed_at, logo_url, store_terms")
      .eq("owner_id", user.id);

    if (storesError) {
      return jsonError("Failed to fetch stores", 500, normalizeSupabaseError(storesError));
    }

    // status = store approval (stores.status): approved | pending | rejected
    // verification_status / is_verified = verification state for display
    const list = (stores ?? []).map((s) => {
      const rawVerification = s.verification_status ?? "none";
      const verification_status =
        rawVerification === "approved" ? "verified" : rawVerification === "none" ? "unverified" : rawVerification;
      return {
        id: s.id,
        name: s.name,
        slug: s.slug,
        description: (s as { description?: string | null }).description ?? null,
        status: (s as { status?: string }).status ?? "pending",
        verification_status,
        is_verified: Boolean(s.is_verified),
        verification_requested_at: s.verification_requested_at ?? null,
        admin_note: (s as { admin_note?: string | null }).admin_note ?? null,
        reviewed_at: (s as { reviewed_at?: string | null }).reviewed_at ?? null,
        logo_url: (s as { logo_url?: string | null }).logo_url ?? null,
        store_terms: (s as { store_terms?: string | null }).store_terms ?? null,
      };
    });

    return NextResponse.json({ stores: list });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch stores", 500, debug);
  }
}
