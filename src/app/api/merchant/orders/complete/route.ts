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

    const body = (await request.json().catch(() => ({}))) as { orderId?: unknown; note?: unknown };
    const orderId = body?.orderId;
    if (!isValidUUID(orderId)) {
      return jsonError("orderId required", 400);
    }
    const note =
      body.note !== undefined && body.note !== null && body.note !== ""
        ? String(body.note).trim()
        : null;

    const supabase = createSupabaseServerClient(token);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return jsonError("Forbidden", 403, profileError ? normalizeSupabaseError(profileError) : undefined);
    }

    const role = profile.role as string;
    if (role !== "merchant" && role !== "admin") {
      return jsonError("Forbidden", 403);
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, status, payment_status, store_id")
      .eq("id", (orderId as string).trim())
      .maybeSingle();

    if (orderError) {
      return jsonError("Failed to load order", 500, normalizeSupabaseError(orderError));
    }

    if (!order) {
      return jsonError("Order not found", 404);
    }

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id")
      .eq("id", order.store_id)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (storeError) {
      return jsonError("Failed to verify store", 500, normalizeSupabaseError(storeError));
    }

    if (!store) {
      return jsonError("Order not found", 404);
    }

    const paymentStatus = (order as { payment_status?: string }).payment_status ?? order.status;
    if (paymentStatus !== "paid") {
      return jsonError("Order must be paid before completing", 400);
    }

    if (order.status === "completed") {
      return NextResponse.json({ success: true });
    }
    if (order.status !== "processing") {
      return jsonError("Order must be processing to mark completed", 400);
    }

    const { error: updateError } = await supabase
      .from("orders")
      .update({
        status: "completed",
        fulfillment_note: note,
        fulfilled_at: new Date().toISOString(),
        fulfilled_by: user.id,
      })
      .eq("id", order.id);

    if (updateError) {
      return jsonError("Failed to complete order", 500, normalizeSupabaseError(updateError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to complete order", 500, debug);
  }
}
