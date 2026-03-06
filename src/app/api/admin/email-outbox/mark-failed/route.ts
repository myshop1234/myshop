import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(s: unknown): s is string {
  return typeof s === "string" && UUID_REGEX.test((s as string).trim());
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

    const body = await request.json().catch(() => ({}));
    const id = body?.id;
    const errorMessage =
      typeof body?.error === "string" && body.error.trim() ? body.error.trim() : "Failed manually";

    if (!isValidUUID(id)) {
      return jsonError("id is required and must be a valid UUID", 400);
    }

    const { error } = await supabase
      .from("email_outbox")
      .update({
        status: "failed",
        error: errorMessage,
        sent_at: null,
      })
      .eq("id", (id as string).trim());

    if (error) {
      return jsonError("Failed to update email outbox", 500, normalizeSupabaseError(error));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to update email outbox", 500, debug);
  }
}
