import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id: storeId } = await context.params;
    if (!storeId) return jsonError("Store id is required", 400);

    const user = await getSupabaseUser(request);
    const token = getAccessTokenFromRequest(request);
    if (!user) return jsonError("Unauthorized", 401);
    if (!token) return jsonError("Unauthorized", 401);

    const supabase = createSupabaseServerClient(token);

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    const role = (profile as { role?: string } | null)?.role;
    if (role !== "merchant" && role !== "admin") {
      return jsonError("Forbidden", 403);
    }

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id, owner_id, logo_path")
      .eq("id", storeId)
      .maybeSingle();

    if (storeError) {
      return jsonError("Failed to fetch store", 500, normalizeSupabaseError(storeError));
    }
    if (!store || (store as { owner_id: string }).owner_id !== user.id) {
      return jsonError("Store not found", 404);
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) return jsonError("Invalid form data", 400);

    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return jsonError("Missing or invalid file field", 400);
    }

    const mime = file.type?.toLowerCase() || "";
    if (!ALLOWED_MIMES.has(mime)) {
      return jsonError("Allowed types: jpg, jpeg, png, webp", 400);
    }
    if (file.size > MAX_SIZE_BYTES) {
      return jsonError("File too large (max 2MB)", 400);
    }

    const ext = EXT_BY_MIME[mime] ?? "jpg";
    const path = `${storeId}/logo.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("store-logos")
      .upload(path, file, { contentType: mime, upsert: true });

    if (uploadError) {
      return jsonError("Upload failed", 500, normalizeSupabaseError(uploadError));
    }

    const { data: urlData } = supabase.storage.from("store-logos").getPublicUrl(path);
    const logoUrl = urlData?.publicUrl ?? "";

    const { error: updateError } = await supabase
      .from("stores")
      .update({ logo_url: logoUrl, logo_path: path })
      .eq("id", storeId);

    if (updateError) {
      return jsonError("Failed to update store logo", 500, normalizeSupabaseError(updateError));
    }

    return NextResponse.json({ success: true, logo_url: logoUrl });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to upload logo", 500, debug);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const { id: storeId } = await context.params;
    if (!storeId) return jsonError("Store id is required", 400);

    const user = await getSupabaseUser(request);
    const token = getAccessTokenFromRequest(request);
    if (!user) return jsonError("Unauthorized", 401);
    if (!token) return jsonError("Unauthorized", 401);

    const supabase = createSupabaseServerClient(token);

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    const role = (profile as { role?: string } | null)?.role;
    if (role !== "merchant" && role !== "admin") {
      return jsonError("Forbidden", 403);
    }

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id, owner_id, logo_path")
      .eq("id", storeId)
      .maybeSingle();

    if (storeError) {
      return jsonError("Failed to fetch store", 500, normalizeSupabaseError(storeError));
    }
    if (!store || (store as { owner_id: string }).owner_id !== user.id) {
      return jsonError("Store not found", 404);
    }

    const logoPath = (store as { logo_path?: string | null }).logo_path;

    const { error: updateError } = await supabase
      .from("stores")
      .update({ logo_url: null, logo_path: null })
      .eq("id", storeId);

    if (updateError) {
      return jsonError("Failed to clear logo", 500, normalizeSupabaseError(updateError));
    }

    if (logoPath) {
      await supabase.storage.from("store-logos").remove([logoPath]);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to remove logo", 500, debug);
  }
}
