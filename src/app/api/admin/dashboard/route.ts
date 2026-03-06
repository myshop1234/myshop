import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import {
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

function todayStartUTC(): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

export async function GET(request: Request) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) return jsonError("Unauthorized", 401);

    const token = getAccessTokenFromRequest(request);
    if (!token) return jsonError("Unauthorized", 401);

    const { createSupabaseServerClient } = await import("@/lib/supabase-server");
    const supabaseAuth = createSupabaseServerClient(token);

    const { data: profile, error: profileError } = await supabaseAuth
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

    const supabase = createSupabaseAdmin();
    const todayStart = todayStartUTC();

    const [
      { count: merchants_count },
      { count: approved_stores_count },
      { count: products_count },
      { count: orders_today_count },
      { count: applications_submitted },
      { count: stores_pending },
      { count: pending_emails_count },
      { count: admin_unread_notifications_count },
    ] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "merchant"),
      supabase.from("stores").select("id", { count: "exact", head: true }).eq("status", "approved"),
      supabase.from("products").select("id", { count: "exact", head: true }),
      supabase.from("orders").select("id", { count: "exact", head: true }).gte("created_at", todayStart),
      supabase.from("merchant_applications").select("id", { count: "exact", head: true }).eq("status", "submitted"),
      supabase.from("stores").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("email_outbox").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_read", false),
    ]);

    const pending_approvals_count = (applications_submitted ?? 0) + (stores_pending ?? 0);

    return NextResponse.json({
      merchants_count: merchants_count ?? 0,
      approved_stores_count: approved_stores_count ?? 0,
      products_count: products_count ?? 0,
      orders_today_count: orders_today_count ?? 0,
      pending_approvals_count,
      pending_emails_count: pending_emails_count ?? 0,
      admin_unread_notifications_count: admin_unread_notifications_count ?? 0,
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch dashboard", 500, debug);
  }
}
