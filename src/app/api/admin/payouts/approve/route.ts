import { isValidUUID, jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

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
    if (role !== "admin") {
      return jsonError("Forbidden", 403);
    }

    const body = await request.json().catch(() => ({}));
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    if (!isValidUUID(id)) {
      return jsonError("id is required and must be a valid UUID", 400);
    }

    const { error } = await supabase.rpc("approve_payout_request", {
      payout_id: id,
    });

    if (error) {
      console.error("[admin/payouts/approve] RPC error:", error);
      const msg = (error.message ?? "").toLowerCase();
      if (msg.includes("insufficient available balance")) {
        return jsonError("Insufficient available balance", 400);
      }
      if (msg.includes("payout not found or already processed")) {
        return jsonError("Payout not found or already processed", 400);
      }
      return jsonError("Failed to approve payout", 500, normalizeSupabaseError(error));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Approve payout exception", 500, debug);
  }
}
