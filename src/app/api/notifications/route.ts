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

    const [{ data: rows, error }, { count: unreadCount }] = await Promise.all([
      supabase
        .from("notifications")
        .select("id, type, title, body, is_read, created_at, link")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_read", false),
    ]);

    if (error) {
      return jsonError("Failed to fetch notifications", 500, normalizeSupabaseError(error));
    }

    const notifications = (rows ?? []).map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      body: r.body ?? null,
      is_read: Boolean(r.is_read),
      created_at: r.created_at,
      link: r.link ?? null,
    }));

    return NextResponse.json({
      notifications,
      unread_count: unreadCount ?? 0,
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch notifications", 500, debug);
  }
}
