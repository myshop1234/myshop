import { createSupabaseAdmin } from "@/lib/supabase-admin";

export type FeaturedProduct = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  avg_rating: number;
  reviews_count: number;
  stock: number | null;
  is_unlimited: boolean;
  product_type: string;
  store_slug: string | null;
  store_name: string | null;
};

const FEATURED_LIMIT = 8;

export async function getFeaturedProducts(): Promise<FeaturedProduct[]> {
  const supabase = createSupabaseAdmin();
  const { data } = await supabase
    .from("products_with_score")
    .select("id, store_id, name, description, price, currency, avg_rating, reviews_count, stock, is_unlimited, product_type")
    .eq("is_active", true)
    .order("ranking_score", { ascending: false })
    .limit(FEATURED_LIMIT);

  const products = (data ?? []) as {
    id: string;
    store_id: string;
    name: string;
    description: string | null;
    price: number;
    currency: string;
    avg_rating: number;
    reviews_count: number;
    stock: number | null;
    is_unlimited: boolean;
    product_type: string;
  }[];

  if (products.length === 0) return [];

  const storeIds = [...new Set(products.map((p) => p.store_id))];
  const { data: stores } = await supabase
    .from("stores")
    .select("id, slug, name")
    .in("id", storeIds)
    .eq("status", "approved");

  const approvedSet = new Set((stores ?? []).map((s: { id: string }) => s.id));
  const storeById = new Map(
    (stores ?? []).map((s: { id: string; slug: string; name: string }) => [s.id, { slug: s.slug, name: s.name }])
  );

  return products
    .filter((p) => approvedSet.has(p.store_id))
    .map((p) => {
      const store = storeById.get(p.store_id);
      return {
        id: p.id,
        name: p.name,
        description: p.description,
        price: p.price,
        currency: p.currency,
        avg_rating: p.avg_rating,
        reviews_count: p.reviews_count,
        stock: p.stock,
        is_unlimited: p.is_unlimited,
        product_type: p.product_type,
        store_slug: store?.slug ?? null,
        store_name: store?.name ?? null,
      };
    });
}
