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

    const { data: ledgerRows, error: ledgerError } = await supabase.rpc("get_admin_finance_ledger_sums");

    if (ledgerError) {
      return jsonError("Failed to fetch ledger stats", 500, normalizeSupabaseError(ledgerError));
    }

    const ledger = Array.isArray(ledgerRows) ? ledgerRows[0] : ledgerRows;
    const platformAvailable = Number(ledger?.platform_available ?? 0);
    const platformPending = Number(ledger?.platform_pending ?? 0);
    const totalAvailable = Number(ledger?.merchant_total_available ?? 0);
    const totalPending = Number(ledger?.merchant_total_pending ?? 0);

    const { data: payoutRows, error: payoutsError } = await supabase
      .from("payout_requests")
      .select("status");

    if (payoutsError) {
      return jsonError("Failed to fetch payouts", 500, normalizeSupabaseError(payoutsError));
    }

    const pending_count = (payoutRows ?? []).filter((r) => r.status === "pending").length;
    const approved_count = (payoutRows ?? []).filter((r) => r.status === "approved").length;

    return NextResponse.json({
      platform: {
        available: platformAvailable,
        pending: platformPending,
      },
      merchants: {
        total_available: totalAvailable,
        total_pending: totalPending,
      },
      payouts: {
        pending_count,
        approved_count,
      },
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch finance stats", 500, debug);
  }
}
