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

    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim().replace(/,/g, "");
    const statusParam = (url.searchParams.get("status") ?? "all").toLowerCase();
    const verificationParam = (url.searchParams.get("verification") ?? "all").toLowerCase();
    const ownerIdParam = url.searchParams.get("owner_id") ?? "";
    const ownerId = ownerIdParam.trim() && /^[0-9a-f-]{36}$/i.test(ownerIdParam.trim()) ? ownerIdParam.trim() : null;

    const statusValues = ["pending", "approved", "rejected"] as const;
    const status = statusParam !== "all" && statusValues.includes(statusParam as (typeof statusValues)[number])
      ? (statusParam as (typeof statusValues)[number])
      : null;

    const verificationFilter = verificationParam !== "all" ? verificationParam : null;
    // verification: unverified | pending | verified | rejected

    function escapeIlike(term: string): string {
      return term.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
    }
    const namePattern = q ? `%${escapeIlike(q)}%` : null;

    let query = supabase
      .from("stores")
      .select("id, owner_id, name, slug, status, created_at, is_verified, verification_status, admin_note");

    if (namePattern) {
      query = query.or(`name.ilike.${namePattern},slug.ilike.${namePattern}`);
    }
    if (ownerId) query = query.eq("owner_id", ownerId);
    if (status) query = query.eq("status", status);
    if (verificationFilter === "unverified") query = query.eq("is_verified", false);
    if (verificationFilter === "pending") query = query.eq("verification_status", "pending");
    if (verificationFilter === "verified") query = query.eq("is_verified", true);
    if (verificationFilter === "rejected") query = query.eq("verification_status", "rejected");

    query = query.order("created_at", { ascending: false }).limit(100);

    const { data: rows, error } = await query;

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
      is_verified: Boolean((s as { is_verified?: boolean }).is_verified),
      verification_status: (s as { verification_status?: string }).verification_status ?? "none",
      admin_note: (s as { admin_note?: string | null }).admin_note ?? null,
    }));

    return NextResponse.json({ stores });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch stores", 500, debug);
  }
}
