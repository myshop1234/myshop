import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

type ProductShape = {
  id: string;
  name: string;
  price: number;
  currency: string;
  store_id: string;
  is_active: boolean;
  image_url?: string | null;
  stock?: number | null;
  is_unlimited?: boolean;
};

/** Supabase returns FK relations as array or single object depending on query */
type CartItemRow = {
  id: string;
  quantity: number;
  product_id: string;
  products: ProductShape | ProductShape[] | null;
};

export async function GET(request: Request) {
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

    // Single active cart per buyer (enforced by unique partial index carts_one_active_per_buyer)
    const { data: carts, error: cartError } = await supabase
      .from("carts")
      .select("id")
      .eq("buyer_id", user.id)
      .eq("status", "active")
      .limit(1);

    if (cartError) {
      console.error("[cart GET] find cart error:", cartError.message);
      return jsonError("Failed to load cart", 500, normalizeSupabaseError(cartError));
    }

    if (!carts?.length) {
      return NextResponse.json({
        cartId: null,
        items: [],
        subtotal: 0,
        currency: "USD",
      });
    }

    const cartId = carts[0].id;

    const { data: rows, error: itemsError } = await supabase
      .from("cart_items")
      .select(
        `
        id,
        quantity,
        product_id,
        products (
          id,
          name,
          price,
          currency,
          store_id,
          is_active,
          stock,
          is_unlimited
        )
      `
      )
      .eq("cart_id", cartId);

    if (itemsError) {
      console.error("[cart GET] cart_items error:", itemsError.message);
      return jsonError("Failed to load cart items", 500, normalizeSupabaseError(itemsError));
    }

    const items: Array<{
      cartItemId: string;
      productId: string;
      name: string;
      price: number;
      currency: string;
      quantity: number;
      storeId: string;
      imageUrl?: string | null;
      maxQuantity: number | null;
    }> = [];
    let subtotal = 0;
    const currency = "USD";

    for (const row of (rows ?? []) as CartItemRow[]) {
      const raw = row.products;
      const product = Array.isArray(raw) ? raw[0] ?? null : raw;
      if (!product || !product.is_active) continue;
      const price = Number(product.price);
      const qty = row.quantity;
      subtotal += qty * price;
      const isUnlimited = product.is_unlimited === true;
      const stock = product.stock != null ? Number(product.stock) : 0;
      const maxQuantity = isUnlimited ? null : stock;

      items.push({
        cartItemId: row.id,
        productId: row.product_id,
        name: product.name,
        price,
        currency: product.currency ?? currency,
        quantity: qty,
        storeId: product.store_id,
        imageUrl: product.image_url ?? null,
        maxQuantity,
      });
    }

    return NextResponse.json({
      cartId,
      items,
      subtotal: Math.round(subtotal * 100) / 100,
      currency,
    });
  } catch (err) {
    console.error("[cart GET]", err);
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Internal server error", 500, debug);
  }
}
