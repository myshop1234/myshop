import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import {
  checkRateLimit,
  getRateLimitKey,
  LIMITS,
  WINDOW_MS,
} from "@/lib/rate-limit";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";
import { NextResponse } from "next/server";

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

    const key = getRateLimitKey(request, "pay", user.id);
    if (checkRateLimit(key, LIMITS.pay, WINDOW_MS)) {
      return jsonError("Too many requests. Try again later.", 429);
    }

    const token = getAccessTokenFromRequest(request);
    if (!token) {
      return jsonError("Unauthorized", 401);
    }

    const body = await request.json().catch(() => ({}));
    const parentOrderId = body?.parentOrderId;
    if (!isValidUUID(parentOrderId)) {
      return jsonError("Invalid parentOrderId", 400);
    }

    const supabase = createSupabaseServerClient(token);
    const id = (parentOrderId as string).trim();

    const { data: parent, error: fetchError } = await supabase
      .from("parent_orders")
      .select("status")
      .eq("id", id)
      .eq("buyer_id", user.id)
      .maybeSingle();

    if (fetchError) {
      return jsonError("Pay failed", 500, normalizeSupabaseError(fetchError));
    }

    if (!parent) {
      return jsonError("Not found", 404);
    }

    if (parent.status === "paid") {
      return NextResponse.json({ success: true, alreadyPaid: true });
    }

    const { error: rpcError } = await supabase.rpc("pay_parent_order_simulation", {
      p_parent_id: id,
    });

    if (rpcError) {
      const msg = (rpcError.message ?? "").trim();
      if (msg.includes("totals mismatch") || msg.includes("Totals mismatch")) {
        return jsonError("Totals mismatch", 400);
      }
      if (msg.toLowerCase().includes("not found") || msg.toLowerCase().includes("unauthorized")) {
        return jsonError("Not found", 404, normalizeSupabaseError(rpcError));
      }
      return jsonError("Pay failed", 500, normalizeSupabaseError(rpcError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Pay failed", 500, debug);
  }
}
