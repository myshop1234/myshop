"use client";

import { ProductCard } from "@/app/shop/ProductCard";
import type { StoreBadge } from "@/lib/storeBadge";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StoreSortOption } from "./page";

type StoreInfo = {
  id: string;
  name: string;
  description: string | null;
  is_verified: boolean;
  verification_status: string;
  logo_url: string | null;
};

type ProductInfo = {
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
};

const SORT_LABELS: Record<StoreSortOption, string> = {
  featured: "Featured",
  new: "Newest",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
  rating_desc: "Rating",
};

type StoreReviewItem = {
  rating: number;
  comment: string | null;
  created_at: string;
};

type Props = {
  store: StoreInfo;
  storeReviews: { avg: number; count: number; latest: StoreReviewItem[] };
  storeBadge: StoreBadge | null;
  products: ProductInfo[];
  currentSort: StoreSortOption;
  slug: string;
};

function StarRating({ rating }: { rating: number }) {
  const r = Math.min(5, Math.max(0, Math.round(rating)));
  return (
    <span className="inline-flex gap-0.5 text-amber-500" aria-label={`${r} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} aria-hidden>
          {n <= r ? "★" : "☆"}
        </span>
      ))}
    </span>
  );
}

export function StoreStorefrontContent({
  store,
  storeReviews,
  storeBadge,
  products,
  currentSort,
  slug,
}: Props) {
  const router = useRouter();

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value as StoreSortOption;
    const params = new URLSearchParams();
    if (value !== "featured") params.set("sort", value);
    const qs = params.toString();
    router.push(qs ? `/store/${slug}?${qs}` : `/store/${slug}`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-[rgb(var(--muted))]">
        <Link href="/shop" className="hover:text-[rgb(var(--primary))] hover:underline">
          Shop
        </Link>
        <span aria-hidden>/</span>
        <span className="text-[rgb(var(--text))]">{store.name}</span>
      </div>

      <header className="mb-8 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-wrap items-start gap-4">
            {store.logo_url ? (
              <img
                src={store.logo_url}
                alt=""
                className="h-16 w-16 shrink-0 rounded-xl border border-[rgb(var(--border))]/60 object-cover sm:h-20 sm:w-20"
              />
            ) : null}
            <div>
            <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--text))] sm:text-3xl">
              {store.name}
            </h1>
            {store.description && (
              <p className="mt-2 max-w-2xl text-sm text-[rgb(var(--muted))]">
                {store.description}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {store.is_verified && (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-green-600/20 px-2.5 py-1 text-sm font-medium text-green-600 dark:text-green-400">
                  <span aria-hidden>✓</span>
                  Verified
                </span>
              )}
              {storeBadge && (
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    storeBadge.color === "gold"
                      ? "bg-amber-500/20 text-amber-400"
                      : storeBadge.color === "green"
                        ? "bg-green-600/20 text-green-400"
                        : "bg-blue-600/20 text-blue-400"
                  }`}
                >
                  {storeBadge.label}
                </span>
              )}
              <span className="flex items-center gap-1 text-sm text-[rgb(var(--text))]">
                {storeReviews.count > 0 ? (
                  <>
                    <StarRating rating={storeReviews.avg} />
                    <span>
                      {storeReviews.avg.toFixed(1)} ({storeReviews.count} review{storeReviews.count === 1 ? "" : "s"})
                    </span>
                  </>
                ) : (
                  <span className="text-[rgb(var(--muted))]">No reviews yet</span>
                )}
              </span>
            </div>
            </div>
          </div>
        </div>
      </header>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-[rgb(var(--text))]">Products</h2>
        <div className="flex items-center gap-2">
          <label htmlFor="store-sort" className="sr-only">
            Sort by
          </label>
          <select
            id="store-sort"
            value={currentSort}
            onChange={handleSortChange}
            className="h-9 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 text-sm font-medium text-[rgb(var(--text))] transition focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
          >
            {(Object.keys(SORT_LABELS) as StoreSortOption[]).map((opt) => (
              <option key={opt} value={opt}>
                {SORT_LABELS[opt]}
              </option>
            ))}
          </select>
          <span className="rounded-md bg-[rgb(var(--card))] px-2.5 py-1 text-xs font-medium text-[rgb(var(--muted))] ring-1 ring-[rgb(var(--border))]">
            {products.length} {products.length === 1 ? "product" : "products"}
          </span>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-12 text-center">
          <p className="text-[rgb(var(--muted))]">No products available.</p>
          <Link href="/shop" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Browse all products
          </Link>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((p, i) => (
            <ProductCard
              key={p.id}
              product={p}
              newBadge={currentSort === "new" && i === 0}
              topBadge={currentSort === "featured" && i === 1}
            />
          ))}
        </section>
      )}

      {/* Store Reviews section */}
      <section className="mt-10 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-[rgb(var(--text))]">Store Reviews</h2>
        <p className="mb-4 text-sm text-[rgb(var(--text))]">
          {storeReviews.count > 0 ? (
            <>
              <StarRating rating={storeReviews.avg} />
              <span className="ml-2 text-[rgb(var(--muted))]">
                {storeReviews.avg.toFixed(1)} · {storeReviews.count} review{storeReviews.count === 1 ? "" : "s"}
              </span>
            </>
          ) : (
            <span className="text-[rgb(var(--muted))]">No store reviews yet.</span>
          )}
        </p>
        {storeReviews.count > 0 ? (
          <ul className="space-y-4">
            {storeReviews.latest.map((r, i) => (
              <li
                key={i}
                className="border-b border-[rgb(var(--border))]/50 pb-4 last:border-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <StarRating rating={r.rating} />
                  <span className="text-[rgb(var(--muted))]">
                    {new Date(r.created_at).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                {r.comment && (
                  <p className="mt-2 text-sm text-[rgb(var(--text))]">{r.comment}</p>
                )}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
