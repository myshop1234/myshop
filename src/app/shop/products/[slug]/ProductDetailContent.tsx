"use client";

import Link from "next/link";
import { useLocale } from "@/app/components/LocaleProvider";
import { AddToCartButton } from "./AddToCartButton";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
};

type StoreInfo = {
  name: string;
  slug: string;
  is_verified: boolean;
};

export function ProductDetailContent({
  product,
  store = null,
}: {
  product: Product;
  store?: StoreInfo | null;
}) {
  const { t } = useLocale();

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/shop"
        className="mb-6 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[rgb(var(--muted))] transition hover:bg-[rgb(var(--card))] hover:text-[rgb(var(--text))]"
      >
        ← {t("backToShop")}
      </Link>
      <div className="flex flex-col gap-8 overflow-hidden rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm md:flex-row">
        <div className="flex-shrink-0 md:w-1/2">
          <div className="aspect-square overflow-hidden bg-[rgb(var(--card))]">
            <div className="flex h-full w-full items-center justify-center text-8xl text-[rgb(var(--muted))]">
              📦
            </div>
          </div>
        </div>
        <div className="flex flex-col justify-center p-8">
          {store && (
            <p className="mb-1 flex flex-wrap items-center gap-2 text-sm text-[rgb(var(--muted))]">
              <Link
                href={`/store/${store.slug}`}
                className="font-medium text-[rgb(var(--text))] hover:text-[rgb(var(--primary))] hover:underline"
              >
                {store.name}
              </Link>
              {store.is_verified && (
                <span className="rounded bg-green-600/20 px-1.5 py-0.5 text-xs font-medium text-green-500">
                  Verified
                </span>
              )}
            </p>
          )}
          {store && (
            <Link
              href={`/store/${store.slug}`}
              className="mt-2 inline-flex w-fit items-center gap-2 rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-2 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30"
            >
              Visit Store
            </Link>
          )}
          <h1 className="mt-2 text-3xl font-bold text-[rgb(var(--text))]">
            {product.name}
          </h1>
          {product.description && (
            <p className="mt-5 leading-relaxed text-[rgb(var(--text))]">
              {product.description}
            </p>
          )}
          <p className="mt-6 text-3xl font-bold text-[rgb(var(--text))]">
            {Number(product.price).toFixed(2)} {product.currency}
          </p>
          <AddToCartButton
            product={{
              id: product.id,
              slug: product.id,
              name_ar: product.name,
              price_iqd: product.price,
            }}
            className="mt-6 w-full rounded-xl bg-[rgb(var(--primary))] px-6 py-4 font-bold text-[rgb(var(--bg))] shadow-lg transition hover:opacity-90 md:w-auto"
          />
        </div>
      </div>
    </div>
  );
}
