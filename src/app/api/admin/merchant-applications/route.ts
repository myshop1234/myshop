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
      .from("merchant_applications")
      .select("id, user_id, store_name, store_slug, store_description, status, admin_note, created_at, reviewed_at, reviewed_by")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return jsonError("Failed to fetch merchant applications", 500, normalizeSupabaseError(error));
    }

    const applications = (rows ?? []).map((r) => ({
      id: r.id,
      user_id: (r as { user_id?: string }).user_id ?? null,
      store_name: (r as { store_name?: string }).store_name ?? null,
      store_slug: (r as { store_slug?: string }).store_slug ?? null,
      store_description: (r as { store_description?: string }).store_description ?? null,
      status: r.status,
      admin_note: (r as { admin_note?: string | null }).admin_note ?? null,
      created_at: r.created_at,
      reviewed_at: r.reviewed_at ?? null,
      reviewed_by: r.reviewed_by ?? null,
    }));

    return NextResponse.json({ applications });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch merchant applications", 500, debug);
  }
}
