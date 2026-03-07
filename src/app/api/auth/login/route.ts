import { jsonError } from "@/lib/api-errors";
import {
  checkRateLimit,
  getRateLimitKey,
  LIMITS,
  WINDOW_MS,
} from "@/lib/rate-limit";
import { getSession } from "@/lib/session";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const key = getRateLimitKey(request, "login", null);
    if (checkRateLimit(key, LIMITS.login, WINDOW_MS)) {
      return jsonError("Too many requests. Try again later.", 429);
    }

    const body = await request.json();
    const { pin } = body;

    if (!pin || typeof pin !== "string") {
      return NextResponse.json(
        { error: "PIN is required" },
        { status: 400 }
      );
    }

    const trimmedPin = pin.trim();
    if (trimmedPin.length < 4) {
      return NextResponse.json(
        { error: "Invalid PIN format" },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdmin();
    const { data: operators, error } = await supabase
      .from("operators")
      .select("id, pin_hash, name")
      .limit(10);

    if (error) {
      console.error("[auth/login] Supabase error:", error.message);
      return NextResponse.json(
        { error: "Authentication failed" },
        { status: 500 }
      );
    }

    if (!operators?.length) {
      return NextResponse.json(
        { error: "Invalid PIN" },
        { status: 401 }
      );
    }

    type OperatorRow = { id: string; pin_hash: string; name: string | null };
    let matched = false;
    let operator: OperatorRow | null = null;

    for (const op of operators as OperatorRow[]) {
      const ok = await bcrypt.compare(trimmedPin, op.pin_hash);
      if (ok) {
        matched = true;
        operator = op;
        break;
      }
    }

    if (!matched || !operator) {
      return NextResponse.json(
        { error: "Invalid PIN" },
        { status: 401 }
      );
    }

    const session = await getSession();
    session.operatorId = operator.id;
    session.operatorName = operator.name ?? "Operator";
    session.isLoggedIn = true;
    await session.save();

    return NextResponse.json({
      success: true,
      operator: { id: operator.id, name: operator.name },
    });
  } catch (err) {
    console.error("[auth/login]", err);
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 }
    );
  }
}
