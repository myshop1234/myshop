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

    const body = (await request.json().catch(() => ({}))) as { id?: unknown };
    const id = body.id;
    if (!isValidUUID(id)) {
      return jsonError("id is required and must be a valid UUID", 400);
    }

    const supabase = createSupabaseServerClient(token);

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", (id as string).trim())
      .eq("user_id", user.id);

    if (error) {
      return jsonError("Failed to mark as read", 500, normalizeSupabaseError(error));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to mark as read", 500, debug);
  }
}
