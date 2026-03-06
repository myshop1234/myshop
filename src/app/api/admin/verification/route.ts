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

    if ((profile.role as string) !== "admin") {
      return jsonError("Forbidden", 403);
    }

    const { data: rows, error } = await supabase
      .from("stores")
      .select("id, name, slug, owner_id, verification_status, verification_requested_at")
      .eq("verification_status", "pending")
      .order("verification_requested_at", { ascending: false, nullsFirst: false })
      .limit(100);

    if (error) {
      return jsonError("Failed to fetch stores", 500, normalizeSupabaseError(error));
    }

    const stores = (rows ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      owner_id: s.owner_id,
      verification_status: s.verification_status,
      verification_requested_at: s.verification_requested_at,
    }));

    return NextResponse.json({ stores });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch", 500, debug);
  }
}
