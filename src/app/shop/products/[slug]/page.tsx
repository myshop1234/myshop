import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { notFound } from "next/navigation";
import { ProductDetailContent } from "./ProductDetailContent";

async function getStoreRating(storeId: string): Promise<{ avg: number; count: number }> {
  const supabase = createSupabaseAdmin();
  const { data: rows } = await supabase
    .from("store_reviews")
    .select("rating")
    .eq("store_id", storeId);
  const list = (rows ?? []) as { rating: number }[];
  const count = list.length;
  const avg = count > 0 ? list.reduce((s, r) => s + r.rating, 0) / count : 0;
  return { avg, count };
}

async function getStoreSalesCount(storeId: string): Promise<number> {
  const supabase = createSupabaseAdmin();
  const { count, error } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("store_id", storeId)
    .eq("status", "completed");
  if (error) return 0;
  return count ?? 0;
}

async function getProductWithStore(id: string) {
  const supabase = createSupabaseAdmin();
  const { data: product } = await supabase
    .from("products")
    .select("id, store_id, name, description, price, currency, image_url, product_type, created_at, stock, is_unlimited, delivery_automatic, delivery_method")
    .eq("id", id)
    .eq("is_active", true)
    .single();
  if (!product) return { product: null, store: null, storeRating: null, storeSalesCount: 0, storeProductsCount: 0, storeDisputesCount: 0, storeReviewsLatest: [], storeOtherProducts: [] };
  const storeId = (product as { store_id: string }).store_id;
  const productId = (product as { id: string }).id;
  const [storeResult, storeRating, storeSalesCount, storeStats, storeReviewsRes, storeOtherRes] = await Promise.all([
    supabase.from("stores").select("id, owner_id, name, slug, is_verified, logo_url, store_terms").eq("id", storeId).maybeSingle(),
    getStoreRating(storeId),
    getStoreSalesCount(storeId),
    supabase.rpc("get_store_stats", { p_store_id: storeId }).then((r) => r.data as { products_count?: number; disputes_count?: number } | null),
    supabase.from("store_reviews").select("rating, comment, created_at").eq("store_id", storeId).order("created_at", { ascending: false }).limit(10),
    supabase.from("products").select("id, name, price, currency, image_url, product_type").eq("store_id", storeId).eq("is_active", true).neq("id", productId).limit(10),
  ]);
  const store = storeResult.data;
  const stats = storeStats ?? {};
  const storeReviewsLatest = (storeReviewsRes.data ?? []) as { rating: number; comment: string | null; created_at: string }[];
  const storeOtherProducts = (storeOtherRes.data ?? []) as { id: string; name: string; price: number; currency: string; image_url?: string | null; product_type?: string }[];
  return {
    product: product as {
      id: string;
      store_id: string;
      name: string;
      description: string | null;
      price: number;
      currency: string;
      image_url?: string | null;
      product_type?: string;
      created_at?: string;
      stock?: number | null;
      is_unlimited?: boolean;
      delivery_automatic?: boolean | null;
      delivery_method?: string | null;
    },
    store: store
      ? {
          id: store.id,
          owner_id: (store as { owner_id?: string }).owner_id ?? null,
          name: store.name,
          slug: store.slug,
          is_verified: (store as { is_verified?: boolean }).is_verified ?? false,
          logo_url: (store as { logo_url?: string | null }).logo_url ?? null,
          store_terms: (store as { store_terms?: string | null }).store_terms ?? null,
        }
      : null,
    storeRating,
    storeSalesCount,
    storeProductsCount: stats.products_count ?? 0,
    storeDisputesCount: stats.disputes_count ?? 0,
    storeReviewsLatest,
    storeOtherProducts,
  };
}

export default async function ProductPage({
  params,
}: { params: Promise<{ slug: string }> }) {
  const { slug: id } = await params;
  const { product, store, storeRating, storeSalesCount, storeProductsCount, storeDisputesCount, storeReviewsLatest, storeOtherProducts } = await getProductWithStore(id);
  if (!product) notFound();

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://example.com";
  const shopUrl = `${baseUrl}/shop`;
  const storeUrl = store ? `${baseUrl}/store/${store.slug}` : null;
  const productUrl = `${baseUrl}/shop/products/${id}`;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "Shop", item: shopUrl },
      ...(store
        ? [{ "@type": "ListItem" as const, position: 3, name: store.name, item: storeUrl }]
        : []),
      {
        "@type": "ListItem" as const,
        position: store ? 4 : 3,
        name: product.name,
        item: productUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductDetailContent
      product={{
        id: product.id,
        name: product.name,
        description: product.description ?? null,
        price: Number(product.price),
        currency: product.currency ?? "USD",
        image_url: product.image_url ?? null,
        product_type: product.product_type ?? "physical",
        created_at: product.created_at ?? null,
        stock: product.stock ?? null,
        is_unlimited: product.is_unlimited ?? true,
        delivery_automatic: product.delivery_automatic ?? null,
        delivery_method: product.delivery_method ?? null,
      }}
      store={store ? { sellerId: store.owner_id ?? null, name: store.name, slug: store.slug, is_verified: store.is_verified, logo_url: store.logo_url ?? null, rating: storeRating!, salesCount: storeSalesCount, productsCount: storeProductsCount, disputesCount: storeDisputesCount, store_terms: store.store_terms ?? null, reviewsLatest: storeReviewsLatest, otherProducts: storeOtherProducts } : null}
    />
    </>
  );
}
