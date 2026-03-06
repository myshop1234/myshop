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

function isValidRating(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 5;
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

    const body = await request.json().catch(() => ({}));
    const orderId = body?.orderId;
    const storeId = body?.storeId;
    const rating = body?.rating;
    const comment = body?.comment;

    if (!isValidUUID(orderId)) {
      return jsonError("orderId required and must be a valid UUID", 400);
    }
    if (!isValidRating(rating)) {
      return jsonError("rating must be an integer between 1 and 5", 400);
    }

    const supabase = createSupabaseServerClient(token);
    const orderIdTrim = (orderId as string).trim();

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, store_id, status, payment_status")
      .eq("id", orderIdTrim)
      .eq("buyer_id", user.id)
      .maybeSingle();

    if (orderError) {
      return jsonError("Failed to fetch order", 500, normalizeSupabaseError(orderError));
    }
    if (!order) {
      return jsonError("Order not found", 404);
    }

    const status = (order as { status?: string }).status;
    const paymentStatus = (order as { payment_status?: string }).payment_status ?? "";
    if (status !== "completed") {
      return jsonError("Order must be completed to review", 400);
    }
    if (paymentStatus === "refunded") {
      return jsonError("Cannot review a refunded order", 400);
    }

    const storeIdFromOrder = (order as { store_id: string }).store_id;
    if (storeId != null && isValidUUID(storeId) && (storeId as string).trim() !== storeIdFromOrder) {
      return jsonError("storeId does not match order", 400);
    }

    const commentValue =
      comment !== undefined && comment !== null && typeof comment === "string"
        ? comment.trim() || null
        : null;

    const { error: insertError } = await supabase.from("store_reviews").insert({
      store_id: storeIdFromOrder,
      order_id: orderIdTrim,
      buyer_id: user.id,
      rating,
      comment: commentValue,
    });

    if (insertError) {
      return jsonError("Failed to create store review", 500, normalizeSupabaseError(insertError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to create store review", 500, debug);
  }
}
