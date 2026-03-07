import { isValidUUID, jsonError, normalizeSupabaseError } from "@/lib/api-errors";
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

    const key = getRateLimitKey(request, "cart", user.id);
    if (checkRateLimit(key, LIMITS.cart, WINDOW_MS)) {
      return jsonError("Too many requests. Try again later.", 429);
    }

    const token = getAccessTokenFromRequest(request);
    if (!token) {
      return jsonError("Unauthorized", 401);
    }

    const body = await request.json().catch(() => ({}));
    const cartItemIdRaw =
      typeof body?.cartItemId === "string" ? body.cartItemId.trim() : "";
    const productIdRaw =
      typeof body?.productId === "string" ? body.productId.trim() : "";
    const cartItemId = cartItemIdRaw !== "" && isValidUUID(cartItemIdRaw) ? cartItemIdRaw : null;
    const productId = productIdRaw !== "" && isValidUUID(productIdRaw) ? productIdRaw : null;

    if (!cartItemId && !productId) {
      return jsonError("cartItemId or productId is required and must be valid UUIDs", 400);
    }

    const rawQty = body?.quantity;
    const qtyNum = rawQty === undefined || rawQty === null ? 0 : Number(rawQty);
    if (!Number.isInteger(qtyNum) || qtyNum < 0 || qtyNum > 10000) {
      return jsonError("quantity must be an integer between 0 and 10000", 400);
    }
    const quantity = qtyNum;

    const supabase = createSupabaseServerClient(token);

    if (quantity === 0) {
      if (cartItemId) {
        const { data: item } = await supabase
          .from("cart_items")
          .select("id, cart_id")
          .eq("id", cartItemId)
          .single();
        if (item) {
          const { data: cart } = await supabase
            .from("carts")
            .select("id")
            .eq("id", (item as { cart_id: string }).cart_id)
            .eq("buyer_id", user.id)
            .single();
          if (cart) {
            const { error: deleteError } = await supabase
              .from("cart_items")
              .delete()
              .eq("id", cartItemId);
            if (deleteError) {
              console.error("[cart/update] delete error:", deleteError.message);
              return jsonError("Failed to update cart", 500, normalizeSupabaseError(deleteError));
            }
          }
        }
      } else {
        const { data: carts } = await supabase
          .from("carts")
          .select("id")
          .eq("buyer_id", user.id)
          .eq("status", "active")
          .limit(1);
        const cartId = carts?.[0]?.id;
        if (cartId) {
          const { error: deleteError } = await supabase
            .from("cart_items")
            .delete()
            .eq("cart_id", cartId)
            .eq("product_id", productId!);
          if (deleteError) {
            console.error("[cart/update] delete error:", deleteError.message);
            return jsonError("Failed to update cart", 500, normalizeSupabaseError(deleteError));
          }
        }
      }
      return NextResponse.json({ success: true });
    }

    const requestedQty = Math.max(1, quantity);
    let cartId: string | null = null;
    let itemId: string | null = null;
    let productIdForStock: string;

    if (productId) {
      const { data: carts } = await supabase
        .from("carts")
        .select("id")
        .eq("buyer_id", user.id)
        .eq("status", "active")
        .limit(1);
      cartId = carts?.[0]?.id ?? null;
      if (!cartId) return jsonError("Cart not found", 404);
      const { data: item } = await supabase
        .from("cart_items")
        .select("id")
        .eq("cart_id", cartId)
        .eq("product_id", productId)
        .maybeSingle();
      itemId = (item as { id: string } | null)?.id ?? null;
      productIdForStock = productId;
    } else {
      const { data: item } = await supabase
        .from("cart_items")
        .select("id, cart_id, product_id")
        .eq("id", cartItemId!)
        .single();
      if (!item) return jsonError("Cart item not found", 404);
      const row = item as { id: string; cart_id: string; product_id: string };
      const { data: cart } = await supabase
        .from("carts")
        .select("id")
        .eq("id", row.cart_id)
        .eq("buyer_id", user.id)
        .single();
      if (!cart) return jsonError("Unauthorized", 403);
      cartId = row.cart_id;
      itemId = row.id;
      productIdForStock = row.product_id;
    }

    const { data: productRow, error: productError } = await supabase
      .from("products")
      .select("id, stock, is_unlimited")
      .eq("id", productIdForStock)
      .maybeSingle();

    if (productError || !productRow) {
      return jsonError("Product not found", 404);
    }

    const isUnlimited = productRow.is_unlimited === true;
    const stock = productRow.stock != null ? Number(productRow.stock) : 0;
    if (!isUnlimited && stock <= 0) {
      return jsonError("Out of stock", 400);
    }

    const cappedQty = isUnlimited ? requestedQty : Math.min(requestedQty, stock);

    if (itemId) {
      const { error: updateError } = await supabase
        .from("cart_items")
        .update({ quantity: cappedQty })
        .eq("id", itemId);

      if (updateError) {
        console.error("[cart/update] update error:", updateError.message);
        return jsonError("Failed to update cart", 500, normalizeSupabaseError(updateError));
      }
    } else if (cartId && productId) {
      const { error: insertError } = await supabase.from("cart_items").insert({
        cart_id: cartId,
        product_id: productId,
        quantity: cappedQty,
      });
      if (insertError) {
        console.error("[cart/update] insert error:", insertError.message);
        return jsonError("Failed to update cart", 500, normalizeSupabaseError(insertError));
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[cart/update]", err);
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Internal server error", 500, debug);
  }
}
