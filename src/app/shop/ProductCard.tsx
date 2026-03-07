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
  image_url?: string | null;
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
      {/* Image section: 1:1 aspect, prominent on mobile */}
      <div className="relative aspect-square overflow-hidden rounded-t-lg bg-[rgb(var(--card-elevated))] md:rounded-t-xl">
        {p.image_url ? (
          <img
            src={p.image_url}
            alt=""
            className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-105"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-[rgb(var(--muted))]/8 text-4xl text-[rgb(var(--muted))]/40 transition-transform duration-200 ease-out group-hover:scale-110 sm:text-5xl" aria-hidden>
            📦
          </span>
        )}
        {/* Product type — top center */}
        {p.product_type && (
          <div className="absolute left-0 right-0 top-2 flex justify-center px-2 md:top-3">
            <span className="max-w-[60%] truncate rounded-lg bg-black/50 px-2 py-1 text-center text-xs font-medium text-[rgb(var(--text))] backdrop-blur-sm">
              {p.product_type}
            </span>
          </div>
        )}
        {/* Left: rating + stock status — vertical stack to avoid overlap */}
        <div className="absolute left-2 top-2 flex max-w-[45%] flex-col gap-1.5 md:left-3 md:top-3">
          {(p.reviews_count ?? 0) > 0 && (
            <span className="w-fit rounded-md bg-black/50 px-2 py-0.5 text-[0.75rem] font-normal backdrop-blur-sm">
              <span className="text-[rgb(var(--text))]">★ {Number(p.avg_rating ?? 0).toFixed(1)}</span> <span className="text-[rgb(var(--muted))]">({(p.reviews_count ?? 0)})</span>
            </span>
          )}
          {outOfStock && (
            <span className="w-fit rounded-lg bg-[rgb(var(--border))]/50 px-2 py-1 text-xs font-medium text-[rgb(var(--muted))] ring-1 ring-[rgb(var(--border))]/60">
              {t("outOfStock")}
            </span>
          )}
          {lowStock && !outOfStock && (
            <span className="w-fit rounded-lg bg-[rgb(var(--border))]/40 px-2 py-1 text-xs font-medium text-[rgb(var(--text))] ring-1 ring-[rgb(var(--border))]/60">
              {t("lowStockLeft", stock!)}
            </span>
          )}
        </div>
        {/* Right: New / Top badges — vertical stack to avoid overlap with center and left */}
        <div className="absolute right-2 top-2 flex max-w-[45%] flex-col gap-1.5 md:right-3 md:top-3">
          {newBadge && (
            <span className="w-fit rounded-lg bg-[rgb(var(--card-elevated))] px-2 py-1 text-xs font-medium text-[rgb(var(--text))] ring-1 ring-[rgb(var(--border))]">
              {t("badgeNew")}
            </span>
          )}
          {topBadge && (
            <span className="w-fit rounded-lg bg-[rgb(var(--card-elevated))] px-2 py-1 text-xs font-medium text-[rgb(var(--text))] ring-1 ring-[rgb(var(--border))]">
              {t("badgeTop")}
            </span>
          )}
        </div>
      </div>

      {/* Content: compact; image-first */}
      <div className="flex min-h-[80px] flex-col gap-0.5 border-t border-[rgb(var(--border))] bg-[rgb(var(--card-elevated))] p-2.5 sm:min-h-[88px] md:min-h-[92px] md:gap-1 md:p-3">
        <p className="line-clamp-2 text-[0.8125rem] font-bold leading-snug text-[rgb(var(--text))] md:text-sm lg:text-base">
          {p.name}
        </p>
        {p.store_slug && (
          <p className="text-[0.6875rem] font-normal text-[rgb(var(--muted))]">
            <span
              role="link"
              tabIndex={0}
              className="cursor-pointer transition-colors duration-200 hover:text-[rgb(var(--primary))] hover:underline"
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
        {storeBadge && (
          <span className="w-fit rounded-full bg-[rgb(var(--border))]/30 px-1.5 py-0.5 text-[0.6875rem] font-normal text-[rgb(var(--muted))]">
            {storeBadge.label}
          </span>
        )}
        <p className="mt-auto text-[0.75rem] font-bold text-[rgb(var(--text))] font-sans sm:text-[0.8125rem] md:text-sm">
          {Number(p.price).toFixed(2)} {p.currency}
        </p>
      </div>
    </>
  );

  const baseClass =
    "group block h-full min-w-0 overflow-hidden rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card-elevated))] shadow-[0_1px_4px_0_rgba(0,0,0,.14)] transition-all duration-200 ease-out focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] hover:scale-[1.02] hover:shadow-[0_4px_14px_-2px_rgba(0,0,0,.22)] md:rounded-xl";

  if (outOfStock) {
    return (
      <div className={`${baseClass} cursor-not-allowed opacity-75 hover:scale-100 hover:shadow-sm`} aria-disabled="true">
        {cardContent}
      </div>
    );
  }

  return (
    <Link href={`/shop/products/${p.id}`} className={baseClass}>
      {cardContent}
    </Link>
  );
}
