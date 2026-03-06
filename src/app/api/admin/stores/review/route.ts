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
      storeId?: unknown;
      status?: unknown;
      note?: unknown;
    };

    const storeId = body.storeId;
    if (!isValidUUID(storeId)) {
      return jsonError("storeId required and must be a valid UUID", 400);
    }
    const status = body.status;
    if (status !== "approved" && status !== "rejected") {
      return jsonError("status must be approved or rejected", 400);
    }

    const note =
      body.note !== undefined && body.note !== null && body.note !== ""
        ? String(body.note).trim()
        : null;

    const updates: Record<string, unknown> = {
      status,
      reviewed_at: new Date().toISOString(),
      reviewed_by: user.id,
      admin_note: status === "rejected" ? note : null,
    };

    const { error: updateError } = await supabase
      .from("stores")
      .update(updates)
      .eq("id", (storeId as string).trim());

    if (updateError) {
      return jsonError("Failed to update store", 500, normalizeSupabaseError(updateError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to review store", 500, debug);
  }
}
