import { isValidUUID, jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

const REFUND_REASON_MAX_LENGTH = 500;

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
    const orderId = body?.orderId;
    if (!isValidUUID(orderId)) {
      return jsonError("orderId is required and must be a valid UUID", 400);
    }

    const reasonRaw = body?.reason != null ? String(body.reason).trim() : "";
    if (!reasonRaw) {
      return jsonError("reason is required and cannot be empty", 400);
    }
    if (reasonRaw.length > REFUND_REASON_MAX_LENGTH) {
      return jsonError(`reason must be at most ${REFUND_REASON_MAX_LENGTH} characters`, 400);
    }

    const { error: rpcError } = await supabase.rpc("admin_refund_order", {
      p_order_id: (orderId as string).trim(),
      p_reason: reasonRaw,
    });

    if (rpcError) {
      const msg = (rpcError.message ?? "").trim().toLowerCase();
      if (msg.includes("not authorized")) {
        return jsonError("Forbidden", 403, normalizeSupabaseError(rpcError));
      }
      if (msg.includes("not found") || msg.includes("order is not paid")) {
        return jsonError(rpcError.message ?? "Order not found or not paid", 400, normalizeSupabaseError(rpcError));
      }
      if (msg.includes("already refunded")) {
        return jsonError("Already refunded", 400, normalizeSupabaseError(rpcError));
      }
      return jsonError("Refund failed", 500, normalizeSupabaseError(rpcError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Refund failed", 500, debug);
  }
}
