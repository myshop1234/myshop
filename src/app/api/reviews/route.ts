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

function isValidRating(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 5;
}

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

    const { data: rows, error } = await supabase
      .from("store_reviews")
      .select("id, store_id, order_id, rating, comment, created_at")
      .eq("buyer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return jsonError("Failed to fetch reviews", 500, normalizeSupabaseError(error));
    }

    const reviews = (rows ?? []).map((r) => ({
      id: r.id,
      store_id: r.store_id,
      order_id: r.order_id,
      rating: r.rating,
      comment: r.comment ?? null,
      created_at: r.created_at,
    }));

    return NextResponse.json({ reviews });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch reviews", 500, debug);
  }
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
    const rating = body?.rating;
    const comment = body?.comment;

    if (!isValidUUID(orderId)) {
      return jsonError("orderId required and must be a valid UUID", 400);
    }
    if (!isValidRating(rating)) {
      return jsonError("rating must be an integer between 1 and 5", 400);
    }

    const supabase = createSupabaseServerClient(token);

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, store_id")
      .eq("id", (orderId as string).trim())
      .eq("buyer_id", user.id)
      .maybeSingle();

    if (orderError) {
      return jsonError("Failed to fetch order", 500, normalizeSupabaseError(orderError));
    }
    if (!order) {
      return jsonError("Order not found", 404);
    }

    const commentValue =
      comment !== undefined && comment !== null && typeof comment === "string"
        ? comment.trim() || null
        : null;

    const { error: insertError } = await supabase.from("store_reviews").insert({
      store_id: order.store_id,
      order_id: (orderId as string).trim(),
      buyer_id: user.id,
      rating,
      comment: commentValue,
    });

    if (insertError) {
      return jsonError("Failed to create review", 500, normalizeSupabaseError(insertError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to create review", 500, debug);
  }
}
