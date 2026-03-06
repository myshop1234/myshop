import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

function todayStartUTC(): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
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

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return jsonError("Forbidden", 403, profileError ? normalizeSupabaseError(profileError) : undefined);
    }

    if ((profile.role as string) !== "admin") {
      return jsonError("Forbidden", 403);
    }

    const todayStart = todayStartUTC();

    const { data: statsRows, error: statsError } = await supabase.rpc("get_admin_orders_today_stats", {
      p_today_start: todayStart,
    });

    if (statsError) {
      return jsonError("Failed to fetch today stats", 500, normalizeSupabaseError(statsError));
    }

    const row = Array.isArray(statsRows) ? statsRows[0] : statsRows;
    const orders_count = Number(row?.orders_count ?? 0);
    const gross_sales = Number(row?.gross_sales ?? 0);
    const platform_fee = gross_sales * 0.01;

    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim();
    const statusParam = url.searchParams.get("status") ?? "";
    const paymentParam = url.searchParams.get("payment_status") ?? "";
    const fromParam = url.searchParams.get("from") ?? "";
    const toParam = url.searchParams.get("to") ?? "";

    const statusValues = ["pending", "processing", "completed", "cancelled"] as const;
    const paymentValues = ["unpaid", "paid", "refunded"] as const;
    const status = statusValues.includes(statusParam as (typeof statusValues)[number])
      ? (statusParam as (typeof statusValues)[number])
      : null;
    const payment = paymentValues.includes(paymentParam as (typeof paymentValues)[number])
      ? (paymentParam as (typeof paymentValues)[number])
      : null;
    const fromDate = fromParam ? new Date(fromParam) : null;
    const toDate = toParam ? new Date(toParam) : null;
    const fromISO = fromDate && !Number.isNaN(fromDate.getTime()) ? fromDate.toISOString() : null;
    const toISO = toDate && !Number.isNaN(toDate.getTime()) ? toDate.toISOString() : null;

    function escapeIlike(term: string): string {
      return term.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
    }
    const idPattern = q ? `%${escapeIlike(q)}%` : null;

    let latestQuery = supabase
      .from("orders")
      .select("id, created_at, store_id, total_amount, currency, status, payment_status");

    if (idPattern) latestQuery = latestQuery.ilike("id", idPattern);
    if (status) latestQuery = latestQuery.eq("status", status);
    if (payment) latestQuery = latestQuery.eq("payment_status", payment);
    if (fromISO) latestQuery = latestQuery.gte("created_at", fromISO);
    if (toISO) latestQuery = latestQuery.lte("created_at", toISO);

    latestQuery = latestQuery.order("created_at", { ascending: false }).limit(50);

    const { data: latestRows, error: latestError } = await latestQuery;

    if (latestError) {
      return jsonError("Failed to fetch latest orders", 500, normalizeSupabaseError(latestError));
    }

    const latest = (latestRows ?? []).map((o) => ({
      id: o.id,
      created_at: o.created_at,
      store_id: o.store_id,
      total_amount: Number(o.total_amount),
      currency: o.currency ?? "USD",
      status: o.status,
      payment_status: (o as { payment_status?: string }).payment_status,
    }));

    return NextResponse.json({
      today: { orders_count, gross_sales, platform_fee },
      latest,
    });
  } catch (err) {
    const debug = err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch orders dashboard", 500, debug);
  }
}
