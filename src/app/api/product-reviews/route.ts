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

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");
    if (!isValidUUID(productId)) {
      return jsonError("productId required and must be a valid UUID", 400);
    }

    const supabase = createSupabaseServerClient(token);

    const { data: rows, error } = await supabase
      .from("product_reviews")
      .select("rating, comment, created_at")
      .eq("product_id", (productId as string).trim())
      .order("created_at", { ascending: false });

    if (error) {
      return jsonError("Failed to fetch product reviews", 500, normalizeSupabaseError(error));
    }

    const all = (rows ?? []) as { rating: number; comment: string | null; created_at: string }[];
    const reviews_count = all.length;
    const avg_rating =
      reviews_count > 0 ? all.reduce((s, r) => s + r.rating, 0) / reviews_count : 0;
    const reviews = all.slice(0, 20).map((r) => ({
      rating: r.rating,
      comment: r.comment ?? null,
      created_at: r.created_at,
    }));

    return NextResponse.json({ avg_rating, reviews_count, reviews });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch product reviews", 500, debug);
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
    const productId = body?.productId;
    const rating = body?.rating;
    const comment = body?.comment;

    if (!isValidUUID(orderId)) {
      return jsonError("orderId required and must be a valid UUID", 400);
    }
    if (!isValidUUID(productId)) {
      return jsonError("productId required and must be a valid UUID", 400);
    }
    if (!isValidRating(rating)) {
      return jsonError("rating must be an integer between 1 and 5", 400);
    }

    const supabase = createSupabaseServerClient(token);

    const commentValue =
      comment !== undefined && comment !== null && typeof comment === "string"
        ? comment.trim() || null
        : null;

    const { error: insertError } = await supabase.from("product_reviews").insert({
      order_id: (orderId as string).trim(),
      product_id: (productId as string).trim(),
      buyer_id: user.id,
      rating,
      comment: commentValue,
    });

    if (insertError) {
      return jsonError("Failed to create product review", 500, normalizeSupabaseError(insertError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to create product review", 500, debug);
  }
}
