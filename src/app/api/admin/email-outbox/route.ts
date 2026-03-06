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
    if (!user) return jsonError("Unauthorized", 401);

    const token = getAccessTokenFromRequest(request);
    if (!token) return jsonError("Unauthorized", 401);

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
    const statusFilter = searchParams.get("status");
    const validStatuses = ["pending", "failed", "sent"];
    let query = supabase
      .from("email_outbox")
      .select("id, user_id, to_email, subject, status, error, created_at, sent_at")
      .order("created_at", { ascending: false })
      .limit(50);

    if (statusFilter && validStatuses.includes(statusFilter)) {
      query = query.eq("status", statusFilter);
    }

    const { data: rows, error } = await query;

    if (error) {
      return jsonError("Failed to fetch email outbox", 500, normalizeSupabaseError(error));
    }

    const emails = (rows ?? []).map((r) => ({
      id: r.id,
      user_id: r.user_id,
      to_email: r.to_email,
      subject: r.subject,
      status: r.status,
      error: (r as { error?: string | null }).error ?? null,
      created_at: r.created_at,
      sent_at: (r as { sent_at?: string | null }).sent_at ?? null,
    }));

    return NextResponse.json({ emails });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch email outbox", 500, debug);
  }
}
