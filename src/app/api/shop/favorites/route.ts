import { jsonError, isValidUUID, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

function getProductId(request: Request): string | null {
  const url = new URL(request.url);
  const q = url.searchParams.get("productId") ?? url.searchParams.get("product_id");
  return typeof q === "string" ? q.trim() || null : null;
}

/** GET ?productId=xxx — returns { isFavorite: boolean }. Requires auth. */
export async function GET(request: Request) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) return jsonError("Unauthorized", 401);

    const productId = getProductId(request);
    if (!productId || !isValidUUID(productId)) {
      return jsonError("Invalid product ID", 400);
    }

    const token = getAccessTokenFromRequest(request);
    if (!token) return jsonError("Unauthorized", 401);

    const supabase = createSupabaseServerClient(token);
    const { data, error } = await supabase
      .from("user_favorites")
      .select("user_id")
      .eq("user_id", user.id)
      .eq("product_id", productId)
      .maybeSingle();

    if (error) {
      return jsonError("Failed to check favorite", 500, normalizeSupabaseError(error));
    }

    return NextResponse.json({ isFavorite: !!data });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to check favorite", 500, debug);
  }
}

/** POST body { productId } — add to favorites. Requires auth. */
export async function POST(request: Request) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) return jsonError("Unauthorized", 401);

    const body = await request.json().catch(() => ({}));
    const productId = body?.productId ?? body?.product_id ?? getProductId(request);
    if (!productId || !isValidUUID(productId)) {
      return jsonError("Invalid product ID", 400);
    }

    const token = getAccessTokenFromRequest(request);
    if (!token) return jsonError("Unauthorized", 401);

    const supabase = createSupabaseServerClient(token);

    const { data: product, error: productError } = await supabase
      .from("products")
      .select("id")
      .eq("id", productId)
      .maybeSingle();

    if (productError || !product) {
      return jsonError("Product not found", 404, productError ? normalizeSupabaseError(productError) : undefined);
    }

    const { error: insertError } = await supabase.from("user_favorites").insert({
      user_id: user.id,
      product_id: productId,
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json({ success: true, isFavorite: true });
      }
      return jsonError("Failed to add to favorites", 500, normalizeSupabaseError(insertError));
    }

    return NextResponse.json({ success: true, isFavorite: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to add to favorites", 500, debug);
  }
}

/** DELETE ?productId=xxx or body { productId } — remove from favorites. Requires auth. */
export async function DELETE(request: Request) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) return jsonError("Unauthorized", 401);

    let productId = getProductId(request);
    if (!productId) {
      const body = await request.json().catch(() => ({}));
      productId = body?.productId ?? body?.product_id;
    }
    if (!productId || !isValidUUID(productId)) {
      return jsonError("Invalid product ID", 400);
    }

    const token = getAccessTokenFromRequest(request);
    if (!token) return jsonError("Unauthorized", 401);

    const supabase = createSupabaseServerClient(token);
    const { error } = await supabase
      .from("user_favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("product_id", productId);

    if (error) {
      return jsonError("Failed to remove from favorites", 500, normalizeSupabaseError(error));
    }

    return NextResponse.json({ success: true, isFavorite: false });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to remove from favorites", 500, debug);
  }
}
