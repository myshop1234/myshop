import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { getStoreBadge } from "@/lib/storeBadge";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoreStorefrontContent } from "./StoreStorefrontContent";

export type StoreSortOption = "featured" | "new" | "price_asc" | "price_desc" | "rating_desc";

const SORT_OPTIONS: StoreSortOption[] = ["featured", "new", "price_asc", "price_desc", "rating_desc"];

function parseSort(sort: string | undefined): StoreSortOption {
  return sort && SORT_OPTIONS.includes(sort as StoreSortOption) ? (sort as StoreSortOption) : "featured";
}

type StoreRow = {
  id: string;
  name: string;
  description: string | null;
  is_verified: boolean;
  verification_status: string;
  logo_url: string | null;
};

type ProductRow = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  avg_rating: number;
  reviews_count: number;
  ranking_score?: number;
  stock: number | null;
  is_unlimited: boolean;
  product_type: string;
  created_at: string;
  image_url?: string | null;
};

async function getStoreBySlug(slug: string): Promise<StoreRow | null> {
  const supabase = createSupabaseAdmin();
  const { data } = await supabase
    .from("stores")
    .select("id, name, description, is_verified, verification_status, logo_url")
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();
  return data as StoreRow | null;
}

type StoreReviewRow = {
  rating: number;
  comment: string | null;
  created_at: string;
};

async function getStoreReviews(storeId: string): Promise<{
  avg: number;
  count: number;
  latest: { rating: number; comment: string | null; created_at: string }[];
}> {
  const supabase = createSupabaseAdmin();
  const [
    { data: allRatings },
    { data: latestRows },
  ] = await Promise.all([
    supabase.from("store_reviews").select("rating").eq("store_id", storeId),
    supabase
      .from("store_reviews")
      .select("rating, comment, created_at")
      .eq("store_id", storeId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  const ratingsList = (allRatings ?? []) as { rating: number }[];
  const count = ratingsList.length;
  const avg =
    count > 0 ? ratingsList.reduce((s, r) => s + r.rating, 0) / count : 0;
  const latest = ((latestRows ?? []) as StoreReviewRow[]).map((r) => ({
    rating: r.rating,
    comment: r.comment ?? null,
    created_at: r.created_at,
  }));
  return { avg, count, latest };
}

function inStockFilter(p: { is_unlimited?: boolean; stock?: number | null }) {
  return p.is_unlimited === true || p.stock == null || (typeof p.stock === "number" && p.stock > 0);
}

async function getProducts(
  storeId: string,
  sort: StoreSortOption
): Promise<Omit<ProductRow, "ranking_score">[]> {
  const supabase = createSupabaseAdmin();

  if (sort === "featured") {
    const { data } = await supabase
      .from("products_with_score")
      .select("id, name, description, price, currency, avg_rating, reviews_count, ranking_score, stock, is_unlimited, product_type, created_at, image_url")
      .eq("store_id", storeId)
      .eq("is_active", true)
      .order("ranking_score", { ascending: false });
    const list = (data ?? []) as ProductRow[];
    return list.filter(inStockFilter).map(({ ranking_score: _, ...p }) => ({
      ...p,
      created_at: (p as { created_at?: string }).created_at ?? "",
    }));
  }

  let query = supabase
    .from("products_with_rating")
    .select("id, name, description, price, currency, avg_rating, reviews_count, stock, is_unlimited, product_type, created_at, image_url")
    .eq("store_id", storeId)
    .eq("is_active", true);

  switch (sort) {
    case "new":
      query = query.order("created_at", { ascending: false });
      break;
    case "price_asc":
      query = query.order("price", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price", { ascending: false });
      break;
    case "rating_desc":
      query = query
        .order("avg_rating", { ascending: false })
        .order("reviews_count", { ascending: false })
        .order("created_at", { ascending: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  const { data } = await query;
  const list = (data ?? []) as ProductRow[];
  return list.filter(inStockFilter);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store) return { title: "Store" };
  return {
    title: store.name,
    description: store.description ?? undefined,
  };
}

export default async function StorePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string }>;
}) {
  const { slug } = await params;
  const { sort: sortParam } = await searchParams;
  const sort = parseSort(sortParam);

  const store = await getStoreBySlug(slug);
  if (!store) notFound();

  const [storeReviews, products] = await Promise.all([
    getStoreReviews(store.id),
    getProducts(store.id, sort),
  ]);

  const storeBadge = getStoreBadge(storeReviews.avg, storeReviews.count);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://example.com";
  const storeUrl = `${baseUrl}/store/${slug}`;
  const shopUrl = `${baseUrl}/shop`;

  const storeJsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: store.name,
    description: store.description ?? undefined,
    url: storeUrl,
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "Shop", item: shopUrl },
      { "@type": "ListItem", position: 3, name: store.name, item: storeUrl },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(storeJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <StoreStorefrontContent
        store={{
          id: store.id,
          name: store.name,
          description: store.description,
          is_verified: store.is_verified,
          verification_status: store.verification_status,
          logo_url: store.logo_url ?? null,
        }}
        storeReviews={storeReviews}
        storeBadge={storeBadge}
        products={products.map((p) => ({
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
          store_slug: slug,
          store_name: store.name,
        }))}
        currentSort={sort}
        slug={slug}
      />
    </>
  );
}
