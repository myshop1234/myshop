import { jsonError, isValidUUID, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

type Params = { params: Promise<{ id: string }> };

/** GET — list images for product (merchant only). Max 3 per product. */
export async function GET(request: Request, { params }: Params) {
  try {
    const { id: productId } = await params;
    if (!isValidUUID(productId)) return jsonError("Invalid product id", 400);

    const user = await getSupabaseUser(request);
    const token = getAccessTokenFromRequest(request);
    if (!user || !token) return jsonError("Unauthorized", 401);

    const supabase = createSupabaseServerClient(token);
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    const role = (profile as { role?: string } | null)?.role;
    if (role !== "merchant" && role !== "admin") return jsonError("Forbidden", 403);

    const { data: product } = await supabase
      .from("products")
      .select("id, store_id")
      .eq("id", productId)
      .maybeSingle();
    const { data: stores } = await supabase.from("stores").select("id").eq("owner_id", user.id);
    const storeIds = (stores ?? []).map((s: { id: string }) => s.id);
    if (!product || !storeIds.includes((product as { store_id: string }).store_id)) {
      return jsonError("Product not found", 404);
    }

    const { data: images, error } = await supabase
      .from("product_images")
      .select("id, image_url, position")
      .eq("product_id", productId)
      .order("position", { ascending: true });

    if (error) return jsonError("Failed to load images", 500, normalizeSupabaseError(error));
    return NextResponse.json({ images: images ?? [] });
  } catch (err) {
    const debug = err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed", 500, debug);
  }
}
