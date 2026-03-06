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

    const { data: rows, error } = await supabase
      .from("orders")
      .select("id, created_at, total_amount, currency, status, payment_status, store_id")
      .eq("buyer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return jsonError("Failed to fetch orders", 500, normalizeSupabaseError(error));
    }

    const orders = (rows ?? []).map((o) => ({
      id: o.id,
      created_at: o.created_at,
      total_amount: Number(o.total_amount),
      currency: o.currency ?? "USD",
      status: o.status,
      payment_status: (o as { payment_status?: string }).payment_status ?? o.status,
      store_id: o.store_id,
    }));

    return NextResponse.json({ orders });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch orders", 500, debug);
  }
}
