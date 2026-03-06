import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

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

    let body: { amount?: number; currency?: string };
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON", 400);
    }

    const amount = typeof body?.amount === "number" ? body.amount : Number(body?.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return jsonError("Amount must be a positive number", 400);
    }

    const currency = typeof body?.currency === "string" && body.currency.trim() ? body.currency.trim() : "USD";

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

    const { data: account, error: accountError } = await supabase
      .from("ledger_accounts")
      .select("id")
      .eq("owner_id", user.id)
      .eq("account_type", "merchant")
      .limit(1)
      .maybeSingle();

    if (accountError) {
      return jsonError("Failed to fetch account", 500, normalizeSupabaseError(accountError));
    }

    if (!account) {
      return jsonError("No merchant account found", 400);
    }

    const { data: balances, error: balancesError } = await supabase
      .from("ledger_account_balances")
      .select("available_balance")
      .eq("account_id", account.id)
      .maybeSingle();

    if (balancesError) {
      return jsonError("Failed to fetch balance", 500, normalizeSupabaseError(balancesError));
    }

    const availableBalance = Number(balances?.available_balance ?? 0);
    if (amount > availableBalance) {
      return jsonError("Insufficient available balance", 400);
    }

    const { data: insertRow, error: insertError } = await supabase
      .from("payout_requests")
      .insert({
        merchant_id: user.id,
        amount,
        currency,
        status: "pending",
      })
      .select("id")
      .single();

    if (insertError) {
      return jsonError("Failed to create payout request", 500, normalizeSupabaseError(insertError));
    }

    const payoutRequestId = insertRow?.id;
    if (!payoutRequestId) {
      return jsonError("Failed to create payout request", 500);
    }

    return NextResponse.json({
      success: true,
      payoutRequestId: String(payoutRequestId),
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to create payout request", 500, debug);
  }
}
