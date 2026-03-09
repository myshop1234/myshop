import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { EmptyState } from "./EmptyState";
import { Pagination } from "./Pagination";
import { ProductCard } from "./ProductCard";
import { ShopMarketplaceLayout, type SortOption } from "./ShopMarketplaceLayout";

type ProductFilters = {
  q?: string;
  inStock?: boolean;
  verified?: boolean;
  priceMin?: number;
  priceMax?: number;
  minRating?: number;
  productType?: string;
};

function escapeIlike(term: string): string {
  return term.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

async function getProducts(sort: SortOption = "featured", filters: ProductFilters = {}) {
  const supabase = createSupabaseAdmin();
  const { q, inStock, verified, priceMin, priceMax, minRating, productType } = filters;
  const namePattern = q?.trim() ? `%${escapeIlike(q.trim())}%` : null;

  function applyCommonFilters(query: { gte: (col: string, val: number) => unknown; lte: (col: string, val: number) => unknown; eq: (col: string, val: string) => unknown }): unknown {
    let q: unknown = query;
    if (priceMin != null && !Number.isNaN(priceMin)) q = (q as { gte: (col: string, val: number) => unknown }).gte("price", priceMin);
    if (priceMax != null && !Number.isNaN(priceMax)) q = (q as { lte: (col: string, val: number) => unknown }).lte("price", priceMax);
    if (minRating != null && minRating >= 1 && minRating <= 5) q = (q as { gte: (col: string, val: number) => unknown }).gte("avg_rating", minRating);
    if (productType && (productType === "physical" || productType === "digital")) q = (q as { eq: (col: string, val: string) => unknown }).eq("product_type", productType);
    return q;
  }

  if (sort === "featured") {
    let query = supabase
      .from("products_with_score")
      .select("id, store_id, name, description, price, currency, avg_rating, reviews_count, stock, is_unlimited, product_type, image_url")
      .eq("is_active", true);
    if (namePattern) query = query.ilike("name", namePattern);
    if (inStock) query = query.or("is_unlimited.eq.true,stock.gt.0");
    if (verified) query = query.eq("is_verified", true);
    query = applyCommonFilters(query) as typeof query;
    query = query.order("ranking_score", { ascending: false });
    const { data } = await query;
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
    const { data: stores } = await supabase.from("stores").select("id, slug, name").in("id", storeIds).eq("status", "approved");
    const approvedSet = new Set((stores ?? []).map((s: { id: string }) => s.id));
    const storeById = new Map((stores ?? []).map((s: { id: string; slug: string; name: string }) => [s.id, { slug: s.slug, name: s.name }]));
    return products.filter((p) => approvedSet.has(p.store_id)).map((p) => {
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
        image_url: (p as { image_url?: string | null }).image_url ?? null,
        store_slug: store?.slug ?? null,
        store_name: store?.name ?? null,
      };
    });
  }

  let verifiedStoreIds: string[] | null = null;
  if (verified) {
    const { data: verifiedStores } = await supabase
      .from("stores")
      .select("id")
      .eq("is_verified", true)
      .eq("status", "approved");
    verifiedStoreIds = (verifiedStores ?? []).map((r: { id: string }) => r.id);
    if (verifiedStoreIds.length === 0) return [];
  }

  let query = supabase
    .from("products_with_rating")
    .select("id, store_id, name, description, price, currency, avg_rating, reviews_count, stock, is_unlimited, product_type, image_url")
    .eq("is_active", true);
  if (namePattern) query = query.ilike("name", namePattern);
  if (inStock) query = query.or("is_unlimited.eq.true,stock.gt.0");
  if (verifiedStoreIds && verifiedStoreIds.length > 0) query = query.in("store_id", verifiedStoreIds);
  query = applyCommonFilters(query) as typeof query;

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
    image_url?: string | null;
  }[];
  if (products.length === 0) return [];
  const storeIds = [...new Set(products.map((p) => p.store_id))];
  const { data: stores } = await supabase.from("stores").select("id, slug, name").in("id", storeIds).eq("status", "approved");
  const approvedSet = new Set((stores ?? []).map((s: { id: string }) => s.id));
  const storeById = new Map((stores ?? []).map((s: { id: string; slug: string; name: string }) => [s.id, { slug: s.slug, name: s.name }]));
  return products.filter((p) => approvedSet.has(p.store_id)).map((p) => {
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
      image_url: p.image_url ?? null,
      store_slug: store?.slug ?? null,
      store_name: store?.name ?? null,
    };
  });
}

const SORT_VALUES: SortOption[] = ["featured", "new", "price_asc", "price_desc", "rating_desc"];

function parseSort(sort: string | undefined): SortOption {
  return sort && SORT_VALUES.includes(sort as SortOption) ? (sort as SortOption) : "featured";
}

async function getApprovedStores() {
  const supabase = createSupabaseAdmin();
  const { data } = await supabase
    .from("stores")
    .select("id, slug, name")
    .eq("status", "approved")
    .order("name", { ascending: true });
  return (data ?? []) as { id: string; slug: string; name: string }[];
}

async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string; q?: string; in_stock?: string; verified?: string; price_min?: string; price_max?: string; min_rating?: string; product_type?: string; shipping_governorate?: string; shipping_district?: string; shipping_address?: string; shipping_lat?: string; shipping_lng?: string }>;
}) {
  const { category, sort: sortParam, q, in_stock, verified: verifiedParam, price_min, price_max, min_rating, product_type, shipping_governorate, shipping_district, shipping_address, shipping_lat, shipping_lng } = await searchParams;
  const sort = parseSort(sortParam);
  const inStock = in_stock === "1";
  const verified = verifiedParam === "1";
  const priceMin = price_min != null && price_min !== "" ? parseFloat(price_min) : undefined;
  const priceMax = price_max != null && price_max !== "" ? parseFloat(price_max) : undefined;
  const minRating = min_rating != null && min_rating !== "" ? parseInt(min_rating, 10) : undefined;
  const productType = product_type === "physical" || product_type === "digital" ? product_type : undefined;

  const [products, stores] = await Promise.all([
    getProducts(sort, {
      q: q?.trim() || undefined,
      inStock: inStock || undefined,
      verified: verified || undefined,
      priceMin: Number.isFinite(priceMin) ? priceMin : undefined,
      priceMax: Number.isFinite(priceMax) ? priceMax : undefined,
      minRating: minRating != null && minRating >= 1 && minRating <= 5 ? minRating : undefined,
      productType,
    }),
    getApprovedStores(),
  ]);

  const titleKey =
    category === "MOBILE"
      ? "mobiles"
      : category === "ACCESSORY"
        ? "accessories"
        : "allProducts";

  return (
    <ShopMarketplaceLayout
      titleKey={titleKey}
      resultsCount={products.length}
      currentSort={sort}
      currentQ={q ?? ""}
      inStock={inStock}
      verified={verified}
      stores={stores}
      initialFilters={{
        price: priceMin != null || priceMax != null ? { min: priceMin, max: priceMax } : undefined,
        minimumRating: minRating,
        productType,
        stock: inStock || undefined,
        shipping: shipping_governorate
          ? {
              governorateId: shipping_governorate,
              districtId: shipping_district ?? undefined,
              addressDescription: shipping_address?.trim() || undefined,
              lat: shipping_lat != null && shipping_lat !== "" && Number.isFinite(parseFloat(shipping_lat)) ? parseFloat(shipping_lat) : undefined,
              lng: shipping_lng != null && shipping_lng !== "" && Number.isFinite(parseFloat(shipping_lng)) ? parseFloat(shipping_lng) : undefined,
            }
          : undefined,
      }}
    >
      {products.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 pt-1 md:grid-cols-3 md:gap-4 md:pt-2 xl:grid-cols-4">
            {products.map((p, i) => (
              <ProductCard
                key={p.id}
                product={p}
                newBadge={i === 0}
                topBadge={i === 1}
              />
            ))}
          </section>
          <Pagination currentPage={1} totalPages={1} />
        </>
      )}
    </ShopMarketplaceLayout>
  );
}

export default ShopPage;
