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

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id || !isValidUUID(id)) {
      return jsonError("Invalid order id", 400);
    }

    const user = await getSupabaseUser(request);
    if (!user) {
      return jsonError("Unauthorized", 401);
    }

    const token = getAccessTokenFromRequest(request);
    if (!token) {
      return jsonError("Unauthorized", 401);
    }

    const supabase = createSupabaseServerClient(token);
    const orderId = id.trim();

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id")
      .eq("id", orderId)
      .eq("buyer_id", user.id)
      .maybeSingle();

    if (orderError) {
      return jsonError("Failed to fetch order", 500, normalizeSupabaseError(orderError));
    }
    if (!order) {
      return jsonError("Order not found", 404);
    }

    const [storeRes, productRes] = await Promise.all([
      supabase
        .from("store_reviews")
        .select("rating, comment, created_at")
        .eq("order_id", orderId)
        .eq("buyer_id", user.id)
        .maybeSingle(),
      supabase
        .from("product_reviews")
        .select("product_id, rating, comment, created_at")
        .eq("order_id", orderId)
        .eq("buyer_id", user.id),
    ]);

    if (storeRes.error) {
      return jsonError("Failed to fetch store review", 500, normalizeSupabaseError(storeRes.error));
    }
    if (productRes.error) {
      return jsonError("Failed to fetch product reviews", 500, normalizeSupabaseError(productRes.error));
    }

    const storeReview = storeRes.data
      ? {
          rating: (storeRes.data as { rating: number }).rating,
          comment: (storeRes.data as { comment: string | null }).comment ?? null,
          created_at: (storeRes.data as { created_at: string }).created_at,
        }
      : null;

    const productReviews = (Array.isArray(productRes.data) ? productRes.data : []).map(
      (r: { product_id: string; rating: number; comment: string | null; created_at: string }) => ({
        productId: r.product_id,
        rating: r.rating,
        comment: r.comment ?? null,
        created_at: r.created_at,
      })
    );

    return NextResponse.json({ storeReview, productReviews });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch reviews", 500, debug);
  }
}
