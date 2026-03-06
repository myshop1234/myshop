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
    if (role !== "admin") {
      return jsonError("Forbidden", 403);
    }

    const { data: rows, error } = await supabase
      .from("payout_requests")
      .select("id, merchant_id, amount, currency, status, requested_at, reviewed_at, reviewed_by")
      .order("requested_at", { ascending: false })
      .limit(50);

    if (error) {
      return jsonError("Failed to fetch payouts", 500, normalizeSupabaseError(error));
    }

    const payouts = (rows ?? []).map((r) => ({
      id: r.id,
      merchant_id: r.merchant_id,
      amount: Number(r.amount),
      currency: r.currency ?? "USD",
      status: r.status,
      requested_at: r.requested_at,
      reviewed_at: r.reviewed_at ?? null,
      reviewed_by: r.reviewed_by ?? null,
    }));

    return NextResponse.json({ payouts });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch payouts", 500, debug);
  }
}
