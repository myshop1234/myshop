import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { EmptyState } from "./EmptyState";
import { Pagination } from "./Pagination";
import { ProductCard } from "./ProductCard";
import { ShopMarketplaceLayout, type SortOption } from "./ShopMarketplaceLayout";

type ProductFilters = { q?: string; inStock?: boolean; verified?: boolean };

function escapeIlike(term: string): string {
  return term.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

async function getProducts(sort: SortOption = "featured", filters: ProductFilters = {}) {
  const supabase = createSupabaseAdmin();
  const { q, inStock, verified } = filters;
  const namePattern = q?.trim() ? `%${escapeIlike(q.trim())}%` : null;

  if (sort === "featured") {
    let query = supabase
      .from("products_with_score")
      .select("id, store_id, name, description, price, currency, avg_rating, reviews_count, stock, is_unlimited, product_type, image_url")
      .eq("is_active", true);
    if (namePattern) query = query.ilike("name", namePattern);
    if (inStock) query = query.or("is_unlimited.eq.true,stock.gt.0");
    if (verified) query = query.eq("is_verified", true);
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

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string; q?: string; in_stock?: string; verified?: string }>;
}) {
  const { category, sort: sortParam, q, in_stock, verified: verifiedParam } = await searchParams;
  const sort = parseSort(sortParam);
  const inStock = in_stock === "1";
  const verified = verifiedParam === "1";
  const products = await getProducts(sort, {
    q: q?.trim() || undefined,
    inStock: inStock || undefined,
    verified: verified || undefined,
  });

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
    >
      {products.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <section className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3 xl:grid-cols-4">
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
