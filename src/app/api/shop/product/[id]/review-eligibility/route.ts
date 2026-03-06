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

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) {
      return NextResponse.json({
        canReviewProduct: false,
        eligibleProductOrderId: null,
        canReviewStore: false,
        eligibleStoreOrderId: null,
      });
    }

    const token = getAccessTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({
        canReviewProduct: false,
        eligibleProductOrderId: null,
        canReviewStore: false,
        eligibleStoreOrderId: null,
      });
    }

    const { id: productId } = await context.params;
    if (!isValidUUID(productId)) {
      return jsonError("Invalid product id", 400);
    }

    const supabase = createSupabaseServerClient(token);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data: product } = await supabase
      .from("products")
      .select("id, store_id")
      .eq("id", productId.trim())
      .maybeSingle();
    if (!product) {
      return NextResponse.json({
        canReviewProduct: false,
        eligibleProductOrderId: null,
        canReviewStore: false,
        eligibleStoreOrderId: null,
      });
    }
    const storeId = (product as { store_id: string }).store_id;

    const { data: orders, error: ordersError } = await supabase
      .from("orders")
      .select("id")
      .eq("buyer_id", user.id)
      .eq("status", "completed")
      .neq("payment_status", "refunded")
      .gte("created_at", sevenDaysAgo);

    if (ordersError) {
      return jsonError("Failed to fetch orders", 500, normalizeSupabaseError(ordersError));
    }
    const orderIds = (orders ?? []).map((o: { id: string }) => o.id);
    if (orderIds.length === 0) {
      return NextResponse.json({
        canReviewProduct: false,
        eligibleProductOrderId: null,
        canReviewStore: false,
        eligibleStoreOrderId: null,
      });
    }

    const { data: existingProductReviews } = await supabase
      .from("product_reviews")
      .select("order_id")
      .eq("product_id", productId.trim())
      .eq("buyer_id", user.id);
    const productReviewedOrderIds = new Set(
      (existingProductReviews ?? []).map((r: { order_id: string }) => r.order_id)
    );

    const { data: existingStoreReviews } = await supabase
      .from("store_reviews")
      .select("order_id")
      .eq("buyer_id", user.id);
    const storeReviewedOrderIds = new Set(
      (existingStoreReviews ?? []).map((r: { order_id: string }) => r.order_id)
    );

    const { data: orderItems } = await supabase
      .from("order_items")
      .select("order_id")
      .eq("product_id", productId.trim())
      .in("order_id", orderIds);
    const ordersWithThisProduct = new Set(
      (orderItems ?? []).map((oi: { order_id: string }) => oi.order_id)
    );

    let eligibleProductOrderId: string | null = null;
    for (const oid of orderIds) {
      if (ordersWithThisProduct.has(oid) && !productReviewedOrderIds.has(oid)) {
        eligibleProductOrderId = oid;
        break;
      }
    }

    const { data: storeOrders } = await supabase
      .from("orders")
      .select("id")
      .eq("buyer_id", user.id)
      .eq("store_id", storeId)
      .eq("status", "completed")
      .neq("payment_status", "refunded")
      .gte("created_at", sevenDaysAgo);
    const storeOrderIds = (storeOrders ?? []).map((o: { id: string }) => o.id);
    let eligibleStoreOrderId: string | null = null;
    for (const oid of storeOrderIds) {
      if (!storeReviewedOrderIds.has(oid)) {
        eligibleStoreOrderId = oid;
        break;
      }
    }

    return NextResponse.json({
      canReviewProduct: eligibleProductOrderId !== null,
      eligibleProductOrderId,
      canReviewStore: eligibleStoreOrderId !== null,
      eligibleStoreOrderId,
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Request failed", 500, debug);
  }
}
