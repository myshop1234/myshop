import { jsonError, isValidUUID, normalizeSupabaseError } from "@/lib/api-errors";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { getSupabaseUser } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const productId = body?.productId ?? body?.product_id;
    const reason = typeof body?.reason === "string" ? body.reason.trim() || null : null;

    if (!isValidUUID(productId)) {
      return jsonError("Invalid product ID", 400);
    }

    const user = await getSupabaseUser(request);
    const reporterId = user?.id ?? null;

    const supabase = createSupabaseAdmin();

    const { data: product, error: productError } = await supabase
      .from("products")
      .select("id, name")
      .eq("id", productId)
      .maybeSingle();

    if (productError || !product) {
      return jsonError("Product not found", 404, productError ? normalizeSupabaseError(productError) : undefined);
    }

    const { error: insertError } = await supabase.from("product_reports").insert({
      product_id: productId,
      reporter_id: reporterId,
      reason,
    });

    if (insertError) {
      return jsonError("Failed to submit report", 500, normalizeSupabaseError(insertError));
    }

    const { data: adminProfiles } = await supabase
      .from("profiles")
      .select("id")
      .eq("role", "admin");

    const adminIds = (adminProfiles ?? []).map((p) => (p as { id: string }).id);
    const productName = (product as { name: string }).name ?? "Product";
    const reportLink = `/shop/products/${productId}`;
    const titleEn = "Product reported";
    const titleAr = "تبليغ عن منتج";
    const bodyEn = reason
      ? `"${productName}" was reported. Reason: ${reason}`
      : `"${productName}" was reported.`;
    const bodyAr = reason
      ? `تم التبليغ عن المنتج "${productName}". السبب: ${reason}`
      : `تم التبليغ عن المنتج "${productName}".`;

    for (const adminId of adminIds) {
      await supabase.from("notifications").insert({
        user_id: adminId,
        type: "product_reported",
        title: `${titleEn} / ${titleAr}`,
        body: `${bodyEn}\n\n${bodyAr}`,
        link: reportLink,
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to submit report", 500, debug);
  }
}
