import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(s: unknown): s is string {
  return typeof s === "string" && UUID_REGEX.test(s.trim());
}

export async function POST(request: Request) {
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

    const body = (await request.json().catch(() => ({}))) as {
      id?: unknown;
      status?: unknown;
      note?: unknown;
    };

    const id = body.id;
    if (!isValidUUID(id)) {
      return jsonError("id required and must be a valid UUID", 400);
    }
    const status = body.status;
    if (status !== "approved" && status !== "rejected") {
      return jsonError("status must be approved or rejected", 400);
    }

    const { data: app, error: fetchError } = await supabase
      .from("merchant_applications")
      .select("id, user_id, status")
      .eq("id", (id as string).trim())
      .maybeSingle();

    if (fetchError) {
      return jsonError("Failed to fetch application", 500, normalizeSupabaseError(fetchError));
    }
    if (!app) {
      return jsonError("Application not found", 404);
    }
    if (app.status !== "submitted") {
      return jsonError("Application already reviewed", 400);
    }

    const admin_note = body.note != null ? (typeof body.note === "string" ? body.note : String(body.note)) : null;

    const { error: updateError } = await supabase
      .from("merchant_applications")
      .update({
        status,
        reviewed_at: new Date().toISOString(),
        reviewed_by: user.id,
        admin_note,
      })
      .eq("id", (id as string).trim());

    if (updateError) {
      return jsonError("Failed to update application", 500, normalizeSupabaseError(updateError));
    }

    if (status === "approved") {
      const userId = (app as { user_id?: string }).user_id;
      if (userId) {
        const { error: rpcError } = await supabase.rpc("admin_set_profile_role", {
          p_profile_id: userId,
          p_role: "merchant",
        });
        if (rpcError) {
          return jsonError("Failed to set merchant role", 500, normalizeSupabaseError(rpcError));
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to review application", 500, debug);
  }
}
