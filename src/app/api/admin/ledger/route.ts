import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

const VALID_ACCOUNT_TYPES = ["platform", "merchant", "customer"] as const;
const VALID_DIRECTIONS = ["credit", "debit"] as const;

function parseIsoDate(s: string | null): string | null {
  if (!s || typeof s !== "string") return null;
  const trimmed = s.trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function validAccountType(v: string): v is (typeof VALID_ACCOUNT_TYPES)[number] {
  return VALID_ACCOUNT_TYPES.includes(v as (typeof VALID_ACCOUNT_TYPES)[number]);
}

function validDirection(v: string): v is (typeof VALID_DIRECTIONS)[number] {
  return VALID_DIRECTIONS.includes(v as (typeof VALID_DIRECTIONS)[number]);
}

function validUuid(s: string | null): string | null {
  if (!s || typeof s !== "string") return null;
  const trimmed = s.trim();
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRe.test(trimmed) ? trimmed : null;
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

    const { searchParams } = new URL(request.url);
    const accountTypeParam = searchParams.get("account_type");
    const directionParam = searchParams.get("direction");
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");
    const ownerIdParam = searchParams.get("owner_id");

    const p_account_type =
      accountTypeParam && validAccountType(accountTypeParam) ? accountTypeParam : null;
    const p_direction =
      directionParam && validDirection(directionParam) ? directionParam : null;
    const p_from = parseIsoDate(fromParam);
    const p_to = parseIsoDate(toParam);
    const p_owner_id = validUuid(ownerIdParam);

    const { data: rows, error } = await supabase.rpc("get_admin_ledger_explorer", {
      p_account_type: p_account_type,
      p_direction: p_direction,
      p_from: p_from,
      p_to: p_to,
      p_owner_id: p_owner_id,
    });

    if (error) {
      return jsonError("Failed to fetch ledger entries", 500, normalizeSupabaseError(error));
    }

    const entries = (Array.isArray(rows) ? rows : []).map((r: Record<string, unknown>) => ({
      id: r.id,
      transaction_id: r.transaction_id,
      order_id: r.order_id,
      account_id: r.account_id,
      owner_id: r.owner_id,
      account_type: r.account_type,
      direction: r.direction,
      amount: Number(r.amount),
      currency: r.currency ?? "USD",
      created_at: r.created_at,
      release_at: r.release_at,
    }));

    return NextResponse.json({ entries });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch ledger", 500, debug);
  }
}
