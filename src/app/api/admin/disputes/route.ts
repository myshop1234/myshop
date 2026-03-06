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

    if ((profile.role as string) !== "admin") {
      return jsonError("Forbidden", 403);
    }

    const { data: rows, error } = await supabase
      .from("disputes")
      .select("id, order_id, buyer_id, subject, message, status, created_at, updated_at")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return jsonError("Failed to fetch disputes", 500, normalizeSupabaseError(error));
    }

    const disputes = (rows ?? []).map((d) => ({
      id: d.id,
      order_id: d.order_id,
      buyer_id: d.buyer_id,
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
