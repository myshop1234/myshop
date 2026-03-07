import { jsonError } from "@/lib/api-errors";
import {
  checkRateLimit,
  getRateLimitKey,
  LIMITS,
  WINDOW_MS,
} from "@/lib/rate-limit";
import { getValidSession } from "@/lib/session";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { NextResponse } from "next/server";

const AUTH_BYPASS = true;
const CURRENCY = "IQD";

type CustomerRow = {
  id: string;
  name: string;
  type: string;
  status: string;
  hard_limit_iqd: number;
  current_balance_iqd: number;
};

function err(code: string, message: string, status = 500) {
  return NextResponse.json({ error: message, code }, { status });
}

export async function POST(request: Request) {
  const key = getRateLimitKey(request, "pos", null);
  if (checkRateLimit(key, LIMITS.pos, WINDOW_MS)) {
    return jsonError("Too many requests. Try again later.", 429);
  }

  let operatorId: string | null = null;
  const supabase = createSupabaseAdmin();
  if (AUTH_BYPASS) {
    const { data: op } = await supabase
      .from("operators")
      .select("id")
      .eq("is_active", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    operatorId = op?.id ?? null;
  } else {
    const session = await getValidSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    operatorId = session.operatorId;
  }

  try {
    const body = await request.json();
    const {
      customer_id,
      card_id,
      amount_iqd,
      override = false,
      override_reason,
    } = body as {
      customer_id?: string;
      card_id?: string;
      amount_iqd: number;
      override?: boolean;
      override_reason?: string;
    };

    const amt = Number(amount_iqd);
    if (!amt || amt <= 0 || !Number.isInteger(amt)) {
      return err("INVALID_AMOUNT", "Positive integer amount_iqd is required", 400);
    }

    let customerId: string;
    if (customer_id) {
      customerId = customer_id;
    } else if (card_id) {
      const { data: card } = await supabase
        .from("customer_cards")
        .select("customer_id")
        .eq("id", card_id)
        .single();
      if (!card) {
        return err("CARD_NOT_FOUND", "Card not found", 400);
      }
      customerId = card.customer_id;
    } else {
      return err("MISSING_INPUT", "customer_id or card_id is required", 400);
    }

    const { data: cust, error: custErr } = await supabase
      .from("customers")
      .select("id, name, type, status, hard_limit_iqd, current_balance_iqd")
      .eq("id", customerId)
      .single();

    if (custErr || !cust) {
      return err(
        "CUSTOMER_NOT_FOUND",
        custErr?.message ?? "Customer not found",
        400
      );
    }

    const customer = cust as CustomerRow;
    const currentBalance = Number(customer.current_balance_iqd);
    const hardLimit = Number(customer.hard_limit_iqd);
    const balanceAfter = currentBalance - amt;

    let effectiveLimit = hardLimit;
    if (customer.type === "TRUSTED") {
      const { data: ov } = await supabase
        .from("overrides")
        .select("extra_limit_iqd")
        .eq("customer_id", customerId)
        .eq("is_active", true)
        .gt("ends_at", new Date().toISOString())
        .limit(1)
        .maybeSingle();
      if (ov && ov.extra_limit_iqd != null) {
        effectiveLimit = hardLimit + Number(ov.extra_limit_iqd);
      }
    }

    let decision: "ALLOW" | "BLOCK" | "OVERRIDE_REQUIRED" = "ALLOW";

    if (customer.status === "FROZEN") {
      decision = "BLOCK";
    } else if (
      customer.type === "TRUSTED" &&
      balanceAfter < hardLimit &&
      effectiveLimit === hardLimit &&
      !override
    ) {
      decision = "OVERRIDE_REQUIRED";
    } else if (balanceAfter < effectiveLimit && !override) {
      decision = "BLOCK";
    } else if (balanceAfter < effectiveLimit && override) {
      decision = "ALLOW";
    }

    const usagePercent = Math.min(
      100,
      Math.round(
        (Math.abs(balanceAfter) / Math.abs(effectiveLimit || 1)) * 100
      )
    );

    let alertLevel: string | null = null;
    if (usagePercent >= 90) alertLevel = "ALERT_90";
    else if (usagePercent >= 70) alertLevel = "WARNING_70";
    else if (usagePercent >= 50) alertLevel = "NOTICE_50";

    const responsePayload = {
      decision,
      usage_percent: usagePercent,
      alert_level: alertLevel,
      customer: {
        id: customer.id,
        name: customer.name,
        type: customer.type,
        status: customer.status,
      },
      hard_limit_iqd: hardLimit,
      effective_limit_iqd: effectiveLimit,
      current_balance_iqd: currentBalance,
      balance_after_iqd: balanceAfter,
      amount_iqd: amt,
      currency: CURRENCY,
    };

    if (decision === "BLOCK" || decision === "OVERRIDE_REQUIRED") {
      return NextResponse.json(responsePayload, { status: 200 });
    }

    const { data: ledgerRow, error: ledgerErr } = await supabase
      .from("ledger_entries")
      .insert({
        customer_id: customerId,
        amount_iqd: amt,
        status: "CAPTURED",
      })
      .select()
      .single();

    if (ledgerErr) {
      console.error("[pos/trusted-charge] ledger insert:", ledgerErr.message);
      return err("LEDGER_INSERT_FAILED", ledgerErr.message, 500);
    }

    const { error: updateErr } = await supabase
      .from("customers")
      .update({
        current_balance_iqd: balanceAfter,
        updated_at: new Date().toISOString(),
      })
      .eq("id", customerId);

    if (updateErr) {
      console.error("[pos/trusted-charge] customer update:", updateErr.message);
      return err("CUSTOMER_UPDATE_FAILED", updateErr.message, 500);
    }

    if (alertLevel) {
      await supabase.from("alerts").insert({
        customer_id: customerId,
        level: alertLevel,
        usage_percent: usagePercent,
      });
    }

    return NextResponse.json({
      ...responsePayload,
      success: true,
      ledger_id: ledgerRow?.id,
      status: "CAPTURED",
    });
  } catch (e) {
    const msg =
      e instanceof Error
        ? e.message || "Charge failed"
        : String(e) || "Charge failed";
    console.error("[pos/trusted-charge]", e);
    return err("INTERNAL_ERROR", msg, 500);
  }
}
