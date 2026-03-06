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
    if (!user) return jsonError("Unauthorized", 401);

    const token = getAccessTokenFromRequest(request);
    if (!token) return jsonError("Unauthorized", 401);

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
      .select("id, owner_id, name, slug, status, created_at, verification_status, is_verified")
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error) {
      return jsonError("Failed to fetch stores", 500, normalizeSupabaseError(error));
    }

    const stores = (rows ?? []).map((s) => ({
      id: s.id,
      owner_id: s.owner_id,
      name: s.name,
      slug: s.slug,
      status: s.status,
      created_at: s.created_at,
      verification_status: (s as { verification_status?: string }).verification_status ?? "none",
      is_verified: Boolean((s as { is_verified?: boolean }).is_verified),
    }));

    return NextResponse.json({ stores });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch stores", 500, debug);
  }
}
