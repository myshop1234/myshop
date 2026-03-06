import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function POST(request: Request) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) return jsonError("Unauthorized", 401);

    const token = getAccessTokenFromRequest(request);
    if (!token) return jsonError("Unauthorized", 401);

    const supabase = createSupabaseServerClient(token);

    const body = (await request.json().catch(() => ({}))) as {
      storeName?: unknown;
      storeSlug?: unknown;
      storeDescription?: unknown;
    };

    const storeName = typeof body.storeName === "string" ? body.storeName.trim() : "";
    if (!storeName) {
      return jsonError("storeName is required and must be non-empty", 400);
    }

    const storeSlug = typeof body.storeSlug === "string" ? body.storeSlug.trim().toLowerCase() : "";
    if (!storeSlug) {
      return jsonError("storeSlug is required", 400);
    }
    if (!SLUG_REGEX.test(storeSlug)) {
      return jsonError("storeSlug must be lowercase letters, numbers, and hyphens only", 400);
    }

    const storeDescription =
      body.storeDescription != null
        ? typeof body.storeDescription === "string"
          ? body.storeDescription.trim()
          : String(body.storeDescription)
        : null;

    const { data: existingStore } = await supabase
      .from("stores")
      .select("id")
      .eq("slug", storeSlug)
      .maybeSingle();
    if (existingStore) {
      return jsonError("This store slug is already taken", 400);
    }

    const { data: existingApp } = await supabase
      .from("merchant_applications")
      .select("id, status")
      .eq("user_id", user.id)
      .eq("status", "submitted")
      .maybeSingle();
    if (existingApp) {
      return jsonError("Already submitted", 400);
    }

    const { error: insertError } = await supabase.from("merchant_applications").insert({
      user_id: user.id,
      store_name: storeName,
      store_slug: storeSlug,
      store_description: storeDescription,
      status: "submitted",
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return jsonError("This store slug is already taken", 400);
      }
      return jsonError("Failed to submit application", 500, normalizeSupabaseError(insertError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to submit application", 500, debug);
  }
}
