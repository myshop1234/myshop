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
    const { id: productId } = await context.params;
    if (!productId) return jsonError("Product id is required", 400);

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

    const { data: stores } = await supabase.from("stores").select("id").eq("owner_id", user.id);
    const storeIds = (stores ?? []).map((s: { id: string }) => s.id);
    if (!storeIds.length) return jsonError("Store not found", 404);

    const { data: product, error: productError } = await supabase
      .from("products")
      .select("id, store_id")
      .eq("id", productId)
      .maybeSingle();

    if (productError) {
      return jsonError("Failed to fetch product", 500, normalizeSupabaseError(productError));
    }
    if (!product || !storeIds.includes((product as { store_id: string }).store_id)) {
      return jsonError("Product not found", 404);
    }

    const storeId = (product as { store_id: string }).store_id;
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
    const uuid = crypto.randomUUID();
    const path = `products/${storeId}/${productId}/${uuid}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(path, file, { contentType: mime, upsert: true });

    if (uploadError) {
      return jsonError("Upload failed", 500, normalizeSupabaseError(uploadError));
    }

    const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(path);
    const imageUrl = urlData?.publicUrl ?? "";

    const { error: updateError } = await supabase
      .from("products")
      .update({ image_url: imageUrl, image_path: path })
      .eq("id", productId);

    if (updateError) {
      return jsonError("Failed to update product", 500, normalizeSupabaseError(updateError));
    }

    return NextResponse.json({ success: true, image_url: imageUrl });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to upload image", 500, debug);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const { id: productId } = await context.params;
    if (!productId) return jsonError("Product id is required", 400);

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

    const { data: stores } = await supabase.from("stores").select("id").eq("owner_id", user.id);
    const storeIds = (stores ?? []).map((s: { id: string }) => s.id);
    if (!storeIds.length) return jsonError("Store not found", 404);

    const { data: product, error: productError } = await supabase
      .from("products")
      .select("id, store_id, image_path")
      .eq("id", productId)
      .maybeSingle();

    if (productError) {
      return jsonError("Failed to fetch product", 500, normalizeSupabaseError(productError));
    }
    if (!product || !storeIds.includes((product as { store_id: string }).store_id)) {
      return jsonError("Product not found", 404);
    }

    const imagePath = (product as { image_path?: string | null }).image_path;

    const { error: updateError } = await supabase
      .from("products")
      .update({ image_url: null, image_path: null })
      .eq("id", productId);

    if (updateError) {
      return jsonError("Failed to clear image", 500, normalizeSupabaseError(updateError));
    }

    if (imagePath) {
      await supabase.storage.from("product-images").remove([imagePath]);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to remove image", 500, debug);
  }
}
