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

    const body = await request.json().catch(() => ({}));
    const productIdRaw = typeof body?.productId === "string" ? body.productId.trim() : "";
    if (!isValidUUID(productIdRaw)) {
      return jsonError("productId is required and must be a valid UUID", 400);
    }
    const productId = productIdRaw;

    const MAX_QTY_PER_PRODUCT = 5;
    const rawQty = body?.quantity;
    const qtyNum = Number(rawQty);
    if (!Number.isInteger(qtyNum) || qtyNum < 1 || qtyNum > MAX_QTY_PER_PRODUCT) {
      return jsonError(`quantity must be between 1 and ${MAX_QTY_PER_PRODUCT} per product`, 400);
    }
    const delta = qtyNum;

    const token = getAccessTokenFromRequest(request);
    if (!token) {
      return jsonError("Unauthorized", 401);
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
    const stock = productRow.stock != null ? Number(productRow.stock) : null;
    if (!isUnlimited && (stock === null || stock <= 0)) {
      return jsonError("Out of stock", 400);
    }

    // Ensure profile exists (e.g. for users created before handle_new_user trigger)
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
      console.error("[cart/add] find cart error:", findError.message);
      return jsonError("Failed to load cart", 500, normalizeSupabaseError(findError));
    }

    let cartId: string;
    if (existingCarts?.length) {
      cartId = existingCarts[0].id;
    } else {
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
            console.error("[cart/add] create cart race re-select error:", raceError?.message);
            return jsonError("Failed to load cart", 500, normalizeSupabaseError(raceError ?? insertCartError));
          }
          cartId = raceCarts[0].id;
        } else {
          console.error("[cart/add] create cart error:", insertCartError.message);
          return jsonError("Failed to create cart", 500, normalizeSupabaseError(insertCartError));
        }
      } else if (newCart?.id) {
        cartId = newCart.id;
      } else {
        return jsonError("Failed to create cart", 500);
      }
    }

    const { data: existingItem } = await supabase
      .from("cart_items")
      .select("quantity")
      .eq("cart_id", cartId)
      .eq("product_id", productId)
      .maybeSingle();
    const currentQty = (existingItem as { quantity?: number } | null)?.quantity ?? 0;
    const cappedDelta = Math.min(delta, Math.max(0, MAX_QTY_PER_PRODUCT - currentQty));
    if (cappedDelta <= 0) {
      return NextResponse.json({ success: true, quantity: currentQty, capped: true });
    }

    const { data: rpcQty, error: rpcError } = await supabase.rpc("cart_add_item", {
      p_cart_id: cartId,
      p_product_id: productId,
      p_delta: cappedDelta,
    });

    if (rpcError) {
      console.error("[cart/add] cart_add_item RPC error:", rpcError.message);
      return jsonError("Failed to add to cart", 500, normalizeSupabaseError(rpcError));
    }

    const returnedQty = Number(rpcQty);
    let finalQty =
      Number.isInteger(returnedQty) && returnedQty >= 0 ? returnedQty : Math.max(0, Math.floor(returnedQty));

    let capped = false;
    if (!isUnlimited && finalQty > Number(stock)) {
      const { error: capError } = await supabase
        .from("cart_items")
        .update({ quantity: Number(stock) })
        .eq("cart_id", cartId)
        .eq("product_id", productId);
      if (capError) {
        console.error("[cart/add] cap quantity error:", capError.message);
        return jsonError("Failed to update cart", 500, normalizeSupabaseError(capError));
      }
      finalQty = Number(stock);
      capped = true;
    } else {
      capped = !isUnlimited && finalQty === Number(stock);
    }

    return NextResponse.json({ success: true, quantity: finalQty, capped });
  } catch (err) {
    console.error("[cart/add]", err);
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Internal server error", 500, debug);
  }
}
