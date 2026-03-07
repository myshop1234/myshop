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

export async function POST(request: Request) {
  const key = getRateLimitKey(request, "pos", null);
  if (checkRateLimit(key, LIMITS.pos, WINDOW_MS)) {
    return jsonError("Too many requests. Try again later.", 429);
  }

  if (!AUTH_BYPASS) {
    const session = await getValidSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const body = await request.json();
    const { brand, last4 } = body;

    if (!brand || typeof brand !== "string" || !last4 || typeof last4 !== "string") {
      return NextResponse.json(
        { error: "brand and last4 are required" },
        { status: 400 }
      );
    }

    const normalizedLast4 = last4.replace(/\D/g, "").slice(-4);
    if (normalizedLast4.length !== 4) {
      return NextResponse.json(
        { error: "last4 must be at least 4 digits" },
        { status: 400 }
      );
    }

    const normBrand = brand.trim().toUpperCase();
    if (normBrand !== "VISA" && normBrand !== "MASTERCARD") {
      return NextResponse.json(
        { error: "brand must be VISA or MASTERCARD" },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdmin();
    const { data: rows, error } = await supabase
      .from("customer_cards")
      .select(
        `
        id,
        customer_id,
        brand,
        last4,
        customers (
          id,
          name,
          type,
          status,
          hard_limit_iqd,
          current_balance_iqd
        )
      `
      )
      .eq("brand", normBrand)
      .eq("last4", normalizedLast4)
      .eq("is_active", true)
      .limit(10);

    if (error) {
      console.error("[pos/lookup-card]", error.message);
      return NextResponse.json(
        { error: "Lookup failed" },
        { status: 500 }
      );
    }

    type CustomerObj = {
      id: string;
      name: string;
      type: string;
      status: string;
      hard_limit_iqd: number;
      current_balance_iqd: number;
    };
    type RowType = {
      id: string;
      customer_id: string;
      brand: string;
      last4: string;
      customers: CustomerObj | CustomerObj[] | null;
    };

    const cards = (rows ?? []) as RowType[];
    const validCards = cards
      .map((c) => {
        const cust = Array.isArray(c.customers) ? c.customers[0] : c.customers;
        return cust ? { ...c, customers: cust } : null;
      })
      .filter((c): c is RowType & { customers: CustomerObj } => c != null);

    if (validCards.length === 0) {
      return NextResponse.json(
        { found: false, cards: [], card: null },
        { status: 200 }
      );
    }

    const cardItems = validCards.map((c) => {
      const cust = c.customers;
      return {
        id: c.id,
        customer_id: c.customer_id,
        brand: c.brand,
        last4: c.last4,
        customer: {
          id: cust.id,
          name: cust.name,
          type: cust.type,
          status: cust.status,
          hard_limit_iqd: cust.hard_limit_iqd,
          current_balance_iqd: cust.current_balance_iqd,
        },
      };
    });

    return NextResponse.json({
      found: true,
      cards: cardItems,
      card: cardItems[0],
    });
  } catch (err) {
    console.error("[pos/lookup-card]", err);
    return NextResponse.json(
      { error: "Lookup failed" },
      { status: 500 }
    );
  }
}
