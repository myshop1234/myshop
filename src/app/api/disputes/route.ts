import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(s: unknown): s is string {
  return typeof s === "string" && UUID_REGEX.test(s.trim());
}

function nonEmptyString(s: unknown): s is string {
  return typeof s === "string" && s.trim().length > 0;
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

    const { data: rows, error } = await supabase
      .from("disputes")
      .select("id, order_id, subject, message, status, created_at, updated_at")
      .eq("buyer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return jsonError("Failed to fetch disputes", 500, normalizeSupabaseError(error));
    }

    const disputes = (rows ?? []).map((d) => ({
      id: d.id,
      order_id: d.order_id,
      subject: d.subject,
      message: d.message,
      status: d.status,
      created_at: d.created_at,
      updated_at: d.updated_at,
    }));

    return NextResponse.json({ disputes });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch disputes", 500, debug);
  }
}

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

    const body = await request.json().catch(() => ({}));
    const orderId = body?.orderId;
    const subject = body?.subject;
    const message = body?.message;

    if (!isValidUUID(orderId)) {
      return jsonError("orderId required and must be a valid UUID", 400);
    }
    if (!nonEmptyString(subject)) {
      return jsonError("subject required and non-empty", 400);
    }
    if (!nonEmptyString(message)) {
      return jsonError("message required and non-empty", 400);
    }

    const supabase = createSupabaseServerClient(token);

    const { data: inserted, error } = await supabase
      .from("disputes")
      .insert({
        order_id: (orderId as string).trim(),
        buyer_id: user.id,
        subject: (subject as string).trim(),
        message: (message as string).trim(),
      })
      .select("id, order_id, subject, status, created_at")
      .single();

    if (error) {
      return jsonError("Failed to create dispute", 500, normalizeSupabaseError(error));
    }

    return NextResponse.json({
      success: true,
      dispute: {
        id: inserted?.id,
        order_id: inserted?.order_id,
        subject: inserted?.subject,
        status: inserted?.status,
        created_at: inserted?.created_at,
      },
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to create dispute", 500, debug);
  }
}
