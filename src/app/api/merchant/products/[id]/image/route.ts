import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2MB — قواعد الشراء
const MAX_IMAGES_PER_PRODUCT = 3;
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
      return jsonError("File too large (max 2MB per image)", 400);
    }

    const { count, error: countErr } = await supabase
      .from("product_images")
      .select("id", { count: "exact", head: true })
      .eq("product_id", productId);
    if (countErr) {
      return jsonError("Failed to check images", 500, normalizeSupabaseError(countErr));
    }
    if ((count ?? 0) >= MAX_IMAGES_PER_PRODUCT) {
      return jsonError(`Max ${MAX_IMAGES_PER_PRODUCT} images per product (2MB each)`, 400);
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

    const position = (count ?? 0);
    const { data: newRow, error: insertErr } = await supabase
      .from("product_images")
      .insert({ product_id: productId, image_url: imageUrl, image_path: path, position })
      .select("id, image_url")
      .single();

    if (insertErr) {
      return jsonError("Failed to save image", 500, normalizeSupabaseError(insertErr));
    }

    const { data: firstImg } = await supabase
      .from("product_images")
      .select("image_url")
      .eq("product_id", productId)
      .order("position", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (firstImg?.image_url) {
      await supabase.from("products").update({ image_url: firstImg.image_url }).eq("id", productId);
    }

    return NextResponse.json({ success: true, image_url: imageUrl, image_id: newRow?.id });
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
      .select("id, store_id")
      .eq("id", productId)
      .maybeSingle();

    if (productError) {
      return jsonError("Failed to fetch product", 500, normalizeSupabaseError(productError));
    }
    if (!product || !storeIds.includes((product as { store_id: string }).store_id)) {
      return jsonError("Product not found", 404);
    }

    const body = await request.json().catch(() => ({}));
    const imageId = typeof body?.image_id === "string" ? body.image_id.trim() : null;

    let toDelete: { id: string; image_path: string | null }[] = [];
    if (imageId) {
      const { data: row } = await supabase
        .from("product_images")
        .select("id, image_path")
        .eq("id", imageId)
        .eq("product_id", productId)
        .maybeSingle();
      if (row) toDelete = [row as { id: string; image_path: string | null }];
    } else {
      const { data: rows } = await supabase
        .from("product_images")
        .select("id, image_path")
        .eq("product_id", productId)
        .order("position", { ascending: true })
        .limit(1);
      toDelete = (rows ?? []) as { id: string; image_path: string | null }[];
    }

    if (toDelete.length === 0) {
      await supabase.from("products").update({ image_url: null, image_path: null }).eq("id", productId);
      return NextResponse.json({ success: true });
    }

    const { error: delErr } = await supabase
      .from("product_images")
      .delete()
      .in("id", toDelete.map((r) => r.id));

    if (delErr) {
      return jsonError("Failed to remove image", 500, normalizeSupabaseError(delErr));
    }

    for (const r of toDelete) {
      if (r.image_path) await supabase.storage.from("product-images").remove([r.image_path]);
    }

    const { data: firstRemaining } = await supabase
      .from("product_images")
      .select("image_url")
      .eq("product_id", productId)
      .order("position", { ascending: true })
      .limit(1)
      .maybeSingle();

    await supabase
      .from("products")
      .update({ image_url: firstRemaining?.image_url ?? null })
      .eq("id", productId);

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to remove image", 500, debug);
  }
}
