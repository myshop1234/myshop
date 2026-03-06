import { NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

export type ShopProduct = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string | null;
  description_ar: string | null;
  description_en: string | null;
  category: "MOBILE" | "ACCESSORY";
  price_iqd: number;
  image_url: string | null;
  stock: number;
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");

  try {
    const supabase = createSupabaseAdmin();
    let q = supabase
      .from("shop_products")
      .select("id, slug, name_ar, name_en, description_ar, description_en, category, price_iqd, image_url, stock")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (category === "MOBILE" || category === "ACCESSORY") {
      q = q.eq("category", category);
    }

    const { data, error } = await q;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ products: data ?? [] });
  } catch (e) {
    console.error("[shop/products]", e);
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}
