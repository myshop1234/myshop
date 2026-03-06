import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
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

    let query = supabase
      .from("orders")
      .select("id, created_at, store_id, total_amount, currency, status, payment_status, buyer_id");

    if (idPattern) query = query.ilike("id", idPattern);
    if (status) query = query.eq("status", status);
    if (payment) query = query.eq("payment_status", payment);
    if (fromISO) query = query.gte("created_at", fromISO);
    if (toISO) query = query.lte("created_at", toISO);

    query = query.order("created_at", { ascending: false }).limit(200);

    const { data: rows, error } = await query;

    if (error) {
      return jsonError("Failed to export orders", 500, normalizeSupabaseError(error));
    }

    const header = "id,created_at,store_id,total_amount,currency,status,payment_status,buyer_id";
    const lines = (rows ?? []).map((o) =>
      [
        escapeCsvCell(o.id),
        escapeCsvCell(o.created_at),
        escapeCsvCell(o.store_id),
        escapeCsvCell(o.total_amount),
        escapeCsvCell(o.currency ?? "USD"),
        escapeCsvCell(o.status),
        escapeCsvCell((o as { payment_status?: string }).payment_status),
        escapeCsvCell((o as { buyer_id?: string | null }).buyer_id),
      ].join(",")
    );
    const csv = [header, ...lines].join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="orders-export.csv"',
      },
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to export orders", 500, debug);
  }
}
