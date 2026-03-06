import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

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

    const { data: stores, error: storesError } = await supabase
      .from("stores")
      .select("id, slug")
      .eq("owner_id", user.id);

    if (storesError) {
      return jsonError("Failed to fetch stores", 500, normalizeSupabaseError(storesError));
    }

    if (!stores?.length) {
      return NextResponse.json({ stores: [], orders: [] });
    }

    const storeIds = stores.map((s) => s.id);
    const storeById = new Map(stores.map((s) => [s.id, s]));

    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim();
    const statusParam = url.searchParams.get("status") ?? "";
    const paymentParam = url.searchParams.get("payment") ?? "";

    const statusValues = ["pending", "processing", "completed", "cancelled"] as const;
    const paymentValues = ["unpaid", "paid", "refunded"] as const;
    const status = statusValues.includes(statusParam as (typeof statusValues)[number])
      ? (statusParam as (typeof statusValues)[number])
      : null;
    const payment = paymentValues.includes(paymentParam as (typeof paymentValues)[number])
      ? (paymentParam as (typeof paymentValues)[number])
      : null;

    function escapeIlike(term: string): string {
      return term.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
    }
    const idPattern = q ? `%${escapeIlike(q)}%` : null;

    let query = supabase
      .from("orders")
      .select("id, created_at, total_amount, currency, status, payment_status, store_id, buyer_id, fulfillment_note, fulfilled_at")
      .in("store_id", storeIds);

    if (idPattern) query = query.ilike("id", idPattern);
    if (status) query = query.eq("status", status);
    if (payment) query = query.eq("payment_status", payment);

    query = query.order("created_at", { ascending: false }).limit(50);

    const { data: orders, error: ordersError } = await query;

    if (ordersError) {
      return jsonError("Failed to fetch orders", 500, normalizeSupabaseError(ordersError));
    }

    const result = {
      stores: stores.map((s) => ({ id: s.id, slug: s.slug })),
      orders: (orders ?? []).map((o) => ({
        id: o.id,
        created_at: o.created_at,
        store_id: o.store_id,
        storeSlug: storeById.get(o.store_id)?.slug ?? null,
        total_amount: Number(o.total_amount),
        currency: o.currency ?? "USD",
        status: o.status,
        payment_status: (o as { payment_status?: string }).payment_status ?? o.status,
        buyer_id: o.buyer_id,
        parent_order_id: null,
        fulfillment_note: (o as { fulfillment_note?: string | null }).fulfillment_note ?? null,
        fulfilled_at: (o as { fulfilled_at?: string | null }).fulfilled_at ?? null,
      })),
    };

    return NextResponse.json(result);
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch orders", 500, debug);
  }
}
