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

/** قواعد الشراء: أقصى عدد قطع لكل منتج */
const QUANTITY_MAX_PER_PRODUCT = 5;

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
    const productId = typeof body?.productId === "string" ? body.productId.trim() : "";
    const quantity = Number(body?.quantity);

    if (!isValidUUID(productId)) {
      return jsonError("productId must be a valid UUID", 400);
    }
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > QUANTITY_MAX_PER_PRODUCT) {
      return jsonError(`quantity must be between 0 and ${QUANTITY_MAX_PER_PRODUCT} per product`, 400);
    }

    const supabase = createSupabaseServerClient(token);

    const { data: productRow, error: productError } = await supabase
      .from("products")
      .select("id, stock, is_unlimited")
      .eq("id", productId)
      .maybeSingle();

    if (productError || !productRow) {
      return jsonError("Product not found", 400);
    }

    const isUnlimited = productRow.is_unlimited === true;
    const stock = productRow.stock != null ? Number(productRow.stock) : 0;
    if (quantity > 0 && !isUnlimited && (stock === null || stock <= 0)) {
      return jsonError("Out of stock", 400);
    }

    await supabase
      .from("profiles")
      .upsert({ id: user.id, role: "user" }, { onConflict: "id", ignoreDuplicates: true });

    const { data: existingCarts, error: findError } = await supabase
      .from("carts")
      .select("id")
      .eq("buyer_id", user.id)
      .eq("status", "active")
      .limit(1);

    if (findError) {
      console.error("[cart/set] find cart error:", findError.message);
      return jsonError("Failed to load cart", 500, normalizeSupabaseError(findError));
    }

    let cartId: string;
    if (existingCarts?.length) {
      cartId = existingCarts[0].id;
    } else {
      if (quantity <= 0) {
        return NextResponse.json({ success: true, quantity: 0 });
      }
      const { data: newCart, error: insertCartError } = await supabase
        .from("carts")
        .insert({ buyer_id: user.id, status: "active" })
        .select("id")
        .single();

      if (insertCartError) {
        const isUniqueViolation =
          (insertCartError as { code?: string }).code === "23505" ||
          String((insertCartError as { message?: string }).message ?? "").includes(
            "carts_one_active_per_buyer"
          );
        if (isUniqueViolation) {
          const { data: raceCarts, error: raceError } = await supabase
            .from("carts")
            .select("id")
            .eq("buyer_id", user.id)
            .eq("status", "active")
            .limit(1);
          if (raceError || !raceCarts?.length) {
            return jsonError("Failed to load cart", 500, normalizeSupabaseError(raceError ?? insertCartError));
          }
          cartId = raceCarts[0].id;
        } else {
          console.error("[cart/set] create cart error:", insertCartError.message);
          return jsonError("Failed to create cart", 500, normalizeSupabaseError(insertCartError));
        }
      } else if (newCart?.id) {
        cartId = newCart.id;
      } else {
        return jsonError("Failed to create cart", 500);
      }
    }

    const { data: rpcQty, error: rpcError } = await supabase.rpc("cart_set_item", {
      p_cart_id: cartId,
      p_product_id: productId,
      p_qty: quantity,
    });

    if (rpcError) {
      if (String(rpcError.message ?? "").toLowerCase().includes("out of stock")) {
        return jsonError("Out of stock", 400);
      }
      console.error("[cart/set] cart_set_item RPC error:", rpcError.message);
      return jsonError("Failed to update cart", 500, normalizeSupabaseError(rpcError));
    }

    const finalQty =
      Number.isInteger(Number(rpcQty)) && Number(rpcQty) >= 0 ? Number(rpcQty) : 0;

    return NextResponse.json({ success: true, quantity: finalQty });
  } catch (err) {
    console.error("[cart/set]", err);
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Internal server error", 500, debug);
  }
}
