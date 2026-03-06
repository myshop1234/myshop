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
      return NextResponse.json({
        available: 0,
        pending: 0,
        currency: "USD",
      });
    }

    const { data: balances, error: balancesError } = await supabase
      .from("ledger_account_balances")
      .select("available_balance, pending_balance")
      .eq("account_id", account.id)
      .maybeSingle();

    if (balancesError) {
      return jsonError("Failed to fetch balance", 500, normalizeSupabaseError(balancesError));
    }

    const available = Number(balances?.available_balance ?? 0);
    const pending = Number(balances?.pending_balance ?? 0);

    return NextResponse.json({
      available,
      pending,
      currency: "USD",
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch balance", 500, debug);
  }
}
