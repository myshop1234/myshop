import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_STATUSES = ["open", "investigating", "resolved", "rejected"] as const;

function isValidUUID(s: unknown): s is string {
  return typeof s === "string" && UUID_REGEX.test(s.trim());
}

function isValidStatus(s: unknown): s is (typeof ALLOWED_STATUSES)[number] {
  return typeof s === "string" && ALLOWED_STATUSES.includes(s as (typeof ALLOWED_STATUSES)[number]);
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

    if ((profile.role as string) !== "admin") {
      return jsonError("Forbidden", 403);
    }

    const body = await request.json().catch(() => ({}));
    const id = body?.id;
    const status = body?.status;

    if (!isValidUUID(id)) {
      return jsonError("id required and must be a valid UUID", 400);
    }
    if (!isValidStatus(status)) {
      return jsonError("status must be one of: open, investigating, resolved, rejected", 400);
    }

    const { error: updateError } = await supabase
      .from("disputes")
      .update({ status: status as string })
      .eq("id", (id as string).trim());

    if (updateError) {
      return jsonError("Failed to update dispute", 500, normalizeSupabaseError(updateError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to update dispute", 500, debug);
  }
}
