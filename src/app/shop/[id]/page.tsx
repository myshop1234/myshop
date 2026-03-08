import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "./ProductDetailClient";

type ProductRow = {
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
  image_url?: string | null;
};

type StoreRow = {
  name: string;
  slug: string;
  is_verified: boolean;
};

type ProductReviewRow = {
  rating: number;
  comment: string | null;
  created_at: string;
};

type StoreReviewRow = {
  rating: number;
  comment: string | null;
  created_at: string;
};

async function getProductDetail(id: string) {
  const supabase = createSupabaseAdmin();

  const { data: product, error: productError } = await supabase
    .from("products_with_rating")
    .select("id, store_id, name, description, price, currency, avg_rating, reviews_count, stock, is_unlimited, image_url")
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();

  if (productError || !product) return null;
  const row = product as unknown as ProductRow;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: recentOrderRows } = await supabase
    .from("orders")
    .select("id")
    .eq("status", "completed")
    .eq("payment_status", "paid")
    .gte("created_at", sevenDaysAgo);
  const recentOrderIds = (recentOrderRows ?? []).map((r: { id: string }) => r.id);
  let recentPurchasesCount = 0;
  if (recentOrderIds.length > 0) {
    const { count } = await supabase
      .from("order_items")
      .select("id", { count: "exact", head: true })
      .eq("product_id", id)
      .in("order_id", recentOrderIds);
    recentPurchasesCount = count ?? 0;
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("name, slug, is_verified")
    .eq("id", row.store_id)
    .maybeSingle();

  if (storeError) return null;
  const storeRow = store as StoreRow | null;

  const { data: productReviewsRows } = await supabase
    .from("product_reviews")
    .select("rating, comment, created_at")
    .eq("product_id", id)
    .order("created_at", { ascending: false });

  const allProductReviews = (productReviewsRows ?? []) as ProductReviewRow[];
  const productReviewsCount = allProductReviews.length;
  const productReviewsAvg =
    productReviewsCount > 0
      ? allProductReviews.reduce((s, r) => s + r.rating, 0) / productReviewsCount
      : 0;
  const productReviewsLatest = allProductReviews.slice(0, 10).map((r) => ({
    rating: r.rating,
    comment: r.comment ?? null,
    created_at: r.created_at,
  }));

  const [
    { data: storeRatingsAll },
    { data: storeReviewsLatestRows },
  ] = await Promise.all([
    supabase.from("store_reviews").select("rating").eq("store_id", row.store_id),
    supabase
      .from("store_reviews")
      .select("rating, comment, created_at")
      .eq("store_id", row.store_id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  const storeRatingsList = (storeRatingsAll ?? []) as { rating: number }[];
  const storeReviewsCount = storeRatingsList.length;
  const storeReviewsAvg =
    storeReviewsCount > 0
      ? storeRatingsList.reduce((s, r) => s + r.rating, 0) / storeReviewsCount
      : 0;
  const storeReviewsLatest = ((storeReviewsLatestRows ?? []) as StoreReviewRow[]).map((r) => ({
    rating: r.rating,
    comment: r.comment ?? null,
    created_at: r.created_at,
  }));

  return {
    product: {
      id: row.id,
      name: row.name,
      description: row.description ?? null,
      price: Number(row.price),
      currency: row.currency ?? "USD",
      avg_rating: productReviewsAvg,
      reviews_count: productReviewsCount,
      stock: row.stock != null ? Number(row.stock) : null,
      is_unlimited: row.is_unlimited === true,
      image_url: (row as { image_url?: string | null }).image_url ?? null,
    },
    store: storeRow
      ? {
          name: storeRow.name,
          slug: storeRow.slug,
          is_verified: storeRow.is_verified,
          avg_rating: storeReviewsAvg,
          reviews_count: storeReviewsCount,
        }
      : null,
    productReviews: {
      avg_rating: productReviewsAvg,
      reviews_count: productReviewsCount,
      latest: productReviewsLatest,
    },
    storeReviews: {
      avg_rating: storeReviewsAvg,
      reviews_count: storeReviewsCount,
      latest: storeReviewsLatest,
    },
    eligibility: {
      canReviewProduct: false,
      eligibleProductOrderId: null as string | null,
      canReviewStore: false,
      eligibleStoreOrderId: null as string | null,
    },
    recentPurchasesCount,
  };
}

function buildProductJsonLd(data: Awaited<ReturnType<typeof getProductDetail>>) {
  if (!data) return null;
  const p = data.product;
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    offers: {
      "@type": "Offer",
      price: p.price,
      priceCurrency: p.currency,
    },
  };
  if (p.description) jsonLd.description = p.description;
  if (p.reviews_count > 0) {
    jsonLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: p.avg_rating,
      reviewCount: p.reviews_count,
      bestRating: 5,
    };
  }
  return jsonLd;
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getProductDetail(id);
  if (!data) notFound();

  const jsonLd = buildProductJsonLd(data);

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ProductDetailClient data={data} />
    </>
  );
}
