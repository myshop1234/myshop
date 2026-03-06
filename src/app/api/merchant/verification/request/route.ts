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

    const body = await request.json().catch(() => ({}));
    const storeId = (body && typeof body === "object" && "storeId" in body) ? body.storeId : undefined;
    if (!isValidUUID(storeId)) {
      return jsonError("storeId required and must be a valid UUID", 400);
    }

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id, owner_id")
      .eq("id", storeId)
      .maybeSingle();

    if (storeError) {
      return jsonError("Failed to fetch store", 500, normalizeSupabaseError(storeError));
    }
    if (!store) {
      return jsonError("Store not found", 404);
    }
    if (store.owner_id !== user.id) {
      return jsonError("Forbidden", 403);
    }

    const { error: updateError } = await supabase
      .from("stores")
      .update({
        verification_status: "pending",
        verification_requested_at: new Date().toISOString(),
      })
      .eq("id", storeId)
      .eq("owner_id", user.id);

    if (updateError) {
      return jsonError("Failed to request verification", 500, normalizeSupabaseError(updateError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Request failed", 500, debug);
  }
}
