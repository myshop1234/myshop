import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_STATUSES = ["verified", "rejected"] as const;
const APPROVE_INPUTS = ["approved", "verified"] as const;

function isValidUUID(s: unknown): s is string {
  return typeof s === "string" && UUID_REGEX.test(s.trim());
}

function isValidStatus(s: unknown): s is (typeof ALLOWED_STATUSES)[number] | (typeof APPROVE_INPUTS)[number] {
  return (
    typeof s === "string" &&
    (ALLOWED_STATUSES.includes(s as (typeof ALLOWED_STATUSES)[number]) ||
      APPROVE_INPUTS.includes(s as (typeof APPROVE_INPUTS)[number]))
  );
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
    const storeId = body?.storeId;
    const status = body?.status;

    if (!isValidUUID(storeId)) {
      return jsonError("storeId required and must be a valid UUID", 400);
    }
    if (!isValidStatus(status)) {
      return jsonError("status must be verified or rejected", 400);
    }

    const verificationStatus =
      status === "verified" || status === "approved" ? "verified" : "rejected";
    const updates: Record<string, unknown> = {
      verification_status: verificationStatus,
      verification_reviewed_at: new Date().toISOString(),
      verification_reviewed_by: user.id,
      is_verified: verificationStatus === "verified",
    };

    const { error: updateError } = await supabase
      .from("stores")
      .update(updates)
      .eq("id", (storeId as string).trim());

    if (updateError) {
      console.error("SUPABASE UPDATE ERROR:", updateError);
      const message = (updateError as { message?: string })?.message ?? "Verification update failed";
      return jsonError(message, 500, { debug: updateError });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("ADMIN VERIFY ERROR:", error);
    const message = (error as { message?: string })?.message ?? "Verification update failed";
    return jsonError(message, 500, { debug: error });
  }
}
