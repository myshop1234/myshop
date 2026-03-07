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

export async function POST(request: Request) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) {
      return jsonError("Unauthorized", 401);
    }

    const key = getRateLimitKey(request, "checkout", user.id);
    if (checkRateLimit(key, LIMITS.checkout, WINDOW_MS)) {
      return jsonError("Too many requests. Try again later.", 429);
    }

    const token = getAccessTokenFromRequest(request);
    if (!token) {
      return jsonError("Unauthorized", 401);
    }
    const supabase = createSupabaseServerClient(token);

    const { data, error } = await supabase.rpc("create_parent_order_from_cart");

    if (error) {
      const msg = (error.message ?? "").trim();
      if (msg === "Cart is empty") {
        return jsonError("Cart is empty", 400);
      }
      if (msg === "No active cart found") {
        return jsonError("No active cart", 400);
      }
      if (msg === "Insufficient stock") {
        return jsonError("Insufficient stock", 400);
      }
      return jsonError("Checkout failed", 500, normalizeSupabaseError(error));
    }

    let parentOrderId: string | null = null;
    if (typeof data === "string") {
      parentOrderId = data;
    } else if (data && typeof data === "object") {
      const row = Array.isArray(data) ? data[0] : data;
      parentOrderId =
        (row as { parent_order_id?: string })?.parent_order_id ??
        (row as { id?: string })?.id ??
        null;
    }

    if (!parentOrderId) {
      return jsonError("Checkout failed", 500);
    }

    return NextResponse.json({
      success: true,
      parentOrderId,
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Checkout failed", 500, debug);
  }
}
