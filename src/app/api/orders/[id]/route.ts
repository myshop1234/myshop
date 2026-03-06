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

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, store_id, total_amount, currency, status, payment_status, created_at, fulfillment_note, fulfilled_at")
      .eq("id", id.trim())
      .eq("buyer_id", user.id)
      .maybeSingle();

    if (orderError) {
      return jsonError("Failed to fetch order", 500, normalizeSupabaseError(orderError));
    }
    if (!order) {
      return jsonError("Order not found", 404);
    }

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id, slug, name")
      .eq("id", order.store_id)
      .maybeSingle();

    if (storeError) {
      return jsonError("Failed to fetch store", 500, normalizeSupabaseError(storeError));
    }

    const orderId = order.id as string;
    const { data: itemRows, error: itemsError } = await supabase
      .from("order_items")
      .select("id, product_id, quantity, unit_price")
      .eq("order_id", orderId);

    if (itemsError) {
      return jsonError("Failed to fetch order items", 500, normalizeSupabaseError(itemsError));
    }

    const rows = Array.isArray(itemRows) ? itemRows : [];
    const productIds = [...new Set(rows.map((r) => r.product_id as string))];
    const productNames: Record<string, string> = {};
    if (productIds.length > 0) {
      const { data: products } = await supabase
        .from("products")
        .select("id, name")
        .in("id", productIds);
      (Array.isArray(products) ? products : []).forEach((p: { id: string; name?: string | null }) => {
        productNames[p.id] = p.name ?? "";
      });
    }

    const items = rows.map((r) => {
      const unit_price = Number(r.unit_price);
      const quantity = Number(r.quantity);
      return {
        id: r.id,
        product_id: r.product_id,
        quantity,
        unit_price,
        product_name: productNames[r.product_id as string] ?? "",
        line_total: unit_price * quantity,
      };
    });

    return NextResponse.json({
      id: order.id,
      store_id: order.store_id,
      total_amount: Number(order.total_amount),
      currency: order.currency ?? "USD",
      status: order.status,
      payment_status: (order as { payment_status?: string }).payment_status ?? "unpaid",
      created_at: order.created_at,
      fulfillment_note: (order as { fulfillment_note?: string | null }).fulfillment_note ?? null,
      fulfilled_at: (order as { fulfilled_at?: string | null }).fulfilled_at ?? null,
      payment_method: null,
      payment_reference: null,
      paid_at: null,
      store: store
        ? { id: store.id, slug: store.slug, name: store.name }
        : { id: order.store_id, slug: null, name: null },
      items: Array.isArray(items) ? items : [],
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch order", 500, debug);
  }
}
