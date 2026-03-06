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

async function requireAdmin(request: Request) {
  const user = await getSupabaseUser(request);
  if (!user) return { error: jsonError("Unauthorized", 401) as NextResponse, user: null, token: null };
  const token = getAccessTokenFromRequest(request);
  if (!token) return { error: jsonError("Unauthorized", 401) as NextResponse, user: null, token: null };
  const supabase = createSupabaseServerClient(token);
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError || !profile || (profile.role as string) !== "admin") {
    return { error: jsonError("Forbidden", 403), user: null, token: null };
  }
  return { error: null, user, token, supabase };
}

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const { data: rows, error } = await auth.supabase!
      .from("prohibited_keywords")
      .select("id, keyword, created_at")
      .order("keyword", { ascending: true });

    if (error) {
      return jsonError("Failed to fetch keywords", 500, normalizeSupabaseError(error));
    }

    const keywords = (rows ?? []).map((r) => ({ id: r.id, keyword: r.keyword, created_at: r.created_at }));
    return NextResponse.json({ keywords });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch", 500, debug);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const body = await request.json().catch(() => ({}));
    const keyword = body?.keyword != null ? String(body.keyword).trim() : "";
    if (!keyword) {
      return jsonError("keyword required", 400);
    }

    const { error: insertError } = await auth.supabase!
      .from("prohibited_keywords")
      .insert({ keyword });

    if (insertError) {
      if (insertError.code === "23505") {
        return jsonError("Keyword already exists", 400, normalizeSupabaseError(insertError));
      }
      return jsonError("Failed to add keyword", 500, normalizeSupabaseError(insertError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Add failed", 500, debug);
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!isValidUUID(id)) {
      return jsonError("id required and must be a valid UUID", 400);
    }

    const { error: deleteError } = await auth.supabase!
      .from("prohibited_keywords")
      .delete()
      .eq("id", (id as string).trim());

    if (deleteError) {
      return jsonError("Failed to delete keyword", 500, normalizeSupabaseError(deleteError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Delete failed", 500, debug);
  }
}
