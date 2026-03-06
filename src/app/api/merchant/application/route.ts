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

    const { data: app, error: appError } = await supabase
      .from("merchant_applications")
      .select("id, status, admin_note, created_at, reviewed_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (appError) {
      return jsonError("Failed to fetch application", 500, normalizeSupabaseError(appError));
    }

    const role = (profile.role as string) ?? "user";

    if (!app) {
      return NextResponse.json({ role, application: null });
    }

    return NextResponse.json({
      role,
      application: {
        id: app.id,
        status: app.status,
        admin_note: (app as { admin_note?: string | null }).admin_note ?? null,
        created_at: app.created_at,
        reviewed_at: app.reviewed_at ?? null,
      },
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch application", 500, debug);
  }
}
