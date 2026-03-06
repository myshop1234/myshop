"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale } from "../components/LocaleProvider";
import { getStoreBadge } from "@/lib/storeBadge";

type Product = {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  currency: string;
  avg_rating?: number;
  reviews_count?: number;
  stock?: number | null;
  is_unlimited?: boolean;
  product_type?: string;
  store_slug?: string | null;
  store_name?: string | null;
};

type ProductCardProps = {
  product: Product;
  /** Show "Top" badge (top-left of image). Default false. */
  topBadge?: boolean;
  /** Show "New" badge (top-left of image). Default false. */
  newBadge?: boolean;
};

const LOW_STOCK_THRESHOLD = 5;

export function ProductCard({ product: p, topBadge = false, newBadge = false }: ProductCardProps) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const storeBadge = getStoreBadge(Number(p.avg_rating ?? 0), p.reviews_count ?? 0);
  const unlimited = p.is_unlimited === true;
  const stock = p.stock != null ? Number(p.stock) : null;
  const outOfStock = !unlimited && (stock === null || stock <= 0);
  const lowStock = !unlimited && stock != null && stock > 0 && stock <= LOW_STOCK_THRESHOLD;

  const cardContent = (
    <>
      {/* Top: image section */}
      <div className="relative aspect-square overflow-hidden bg-[rgb(var(--card))]">
        <span className="flex h-full w-full items-center justify-center text-5xl text-[rgb(var(--muted))] transition duration-200 ease-out group-hover:scale-[1.02]">
          📦
        </span>
        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
          {outOfStock && (
            <span className="rounded-md bg-red-600/90 px-2 py-0.5 text-xs font-medium text-white">
              {t("outOfStock")}
            </span>
          )}
          {lowStock && !outOfStock && (
            <span className="rounded-md bg-amber-600/90 px-2 py-0.5 text-xs font-medium text-white">
              {t("lowStockLeft", stock!)}
            </span>
          )}
          {newBadge && (
            <span className="rounded-md bg-[rgb(var(--primary))]/90 px-2 py-0.5 text-xs font-medium text-[rgb(var(--bg))]">
              {t("badgeNew")}
            </span>
          )}
          {topBadge && (
            <span className="rounded-md bg-[rgb(var(--primary))]/80 px-2 py-0.5 text-xs font-medium text-[rgb(var(--bg))]">
              {t("badgeTop")}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5 border-t border-[rgb(var(--border))]/80 bg-[rgb(var(--card-content))] p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="flex items-center gap-1 text-sm font-medium text-[rgb(var(--text))]">
            <span className="text-amber-500" aria-hidden>⭐️</span>
            <span>
              {(p.reviews_count ?? 0) > 0
                ? `${Number(p.avg_rating ?? 0).toFixed(1)} (${p.reviews_count})`
                : "—"}
            </span>
          </p>
          {storeBadge && (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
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
        </div>
        <p className="line-clamp-2 text-base font-semibold text-[rgb(var(--text))] leading-snug">
          {p.name}
        </p>
        {p.store_slug && (
          <p className="text-xs text-[rgb(var(--muted))]">
            <span
              role="link"
              tabIndex={0}
              className="cursor-pointer hover:text-[rgb(var(--primary))] hover:underline"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                router.push(`/store/${p.store_slug}`);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  router.push(`/store/${p.store_slug}`);
                }
              }}
            >
              {p.store_name || p.store_slug}
            </span>
          </p>
        )}
        <p className="mt-0.5 text-base font-bold text-[rgb(var(--text))]">
          {Number(p.price).toFixed(2)} {p.currency}
        </p>
      </div>
    </>
  );

  const baseClass =
    "group block overflow-hidden rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm transition-all duration-200 ease-out focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]";

  if (outOfStock) {
    return (
      <div className={`${baseClass} cursor-not-allowed opacity-75`} aria-disabled="true">
        {cardContent}
      </div>
    );
  }

  return (
    <Link href={`/shop/products/${p.id}`} className={`${baseClass} hover:-translate-y-0.5 hover:shadow-lg`}>
      {cardContent}
    </Link>
  );
}
