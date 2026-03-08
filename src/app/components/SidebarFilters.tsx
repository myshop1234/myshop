"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { IRAQ_GOVERNORATES } from "@/data/iraq-shipping";
import { useLocale } from "./LocaleProvider";

const MapPickerModal = dynamic(
  () => import("./MapPickerModal").then((m) => m.MapPickerModal),
  { ssr: false }
);

export type SidebarFilterKey =
  | "price"
  | "shipping"
  | "minimumRating"
  | "productType"
  | "stock"
  | "vendors";

/** Shipping selection (Iraq governorate + district + optional address and map location) */
export type ShippingFilterValue = {
  governorateId?: string;
  districtId?: string;
  addressDescription?: string;
  lat?: number;
  lng?: number;
};

/** Filter state for Apply — used to build shop URL */
export type SidebarFilterState = {
  price?: { min?: number; max?: number };
  shipping?: ShippingFilterValue;
  minimumRating?: number;
  productType?: string;
  stock?: boolean;
  vendors?: unknown;
};

const FILTER_KEYS: SidebarFilterKey[] = [
  "price",
  "shipping",
  "minimumRating",
  "productType",
  "stock",
  "vendors",
];

function FilterRow({
  label,
  isOpen,
  onClick,
  className = "",
  children,
}: {
  label: string;
  isOpen: boolean;
  onClick: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`border-b border-[rgb(var(--border))]/50 last:border-b-0 ${className}`}>
      <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center justify-between rounded px-2 py-2 text-left text-[0.75rem] font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset sm:text-sm ${
          isOpen
            ? "bg-[rgb(var(--card-elevated))]/90 text-[rgb(var(--text))]"
            : "text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/10"
        }`}
        aria-expanded={isOpen}
        aria-label={label}
      >
        <span>{label}</span>
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[rgb(var(--border))]/50 bg-[rgb(var(--card))]/80 text-[rgb(var(--muted))] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          aria-hidden
        >
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polyline points="3 5 7 9 11 5" />
          </svg>
        </span>
      </button>
      {isOpen && children != null && (
        <div className="overflow-visible border-t border-[rgb(var(--border))]/40 bg-[rgb(var(--card))]/60 px-3 pb-3 pt-2 text-sm text-[rgb(var(--muted))]">
          {children}
        </div>
      )}
    </div>
  );
}

export type StoreOption = { id: string; slug: string; name: string };

type SidebarFiltersProps = {
  /** When true, used inside FiltersDrawer: no outer card/heading, just content */
  inDrawer?: boolean;
  /** List of approved stores to show in the Store section */
  stores?: StoreOption[];
  /** Initial filter values from URL (for controlled display) */
  initialFilters?: Partial<SidebarFilterState>;
  /** Called when Apply Filters is clicked with current filter state */
  onApplyFilters?: (filters: SidebarFilterState) => void;
  /** Called after apply when inside drawer (e.g. close drawer) */
  onCloseDrawer?: () => void;
};

const PRODUCT_TYPES = [
  { value: "", labelKey: "all" as const },
  { value: "physical", labelKey: "physical" as const },
  { value: "digital", labelKey: "digital" as const },
];

const RATING_OPTIONS = [1, 2, 3, 4, 5];

export function SidebarFilters({ inDrawer, stores = [], initialFilters = {}, onApplyFilters, onCloseDrawer }: SidebarFiltersProps = {}) {
  const { t, locale } = useLocale();
  const [expandedFilter, setExpandedFilter] = useState<SidebarFilterKey | null>(null);
  const [priceMin, setPriceMin] = useState<string>(initialFilters.price?.min != null ? String(initialFilters.price.min) : "");
  const [priceMax, setPriceMax] = useState<string>(initialFilters.price?.max != null ? String(initialFilters.price.max) : "");
  const [minRating, setMinRating] = useState<number | "">(initialFilters.minimumRating ?? "");
  const [productType, setProductType] = useState<string>(initialFilters.productType ?? "");
  const [inStockOnly, setInStockOnly] = useState<boolean>(initialFilters.stock ?? false);
  const [shippingGovernorate, setShippingGovernorate] = useState<string>(initialFilters.shipping?.governorateId ?? "");
  const [shippingDistrict, setShippingDistrict] = useState<string>(initialFilters.shipping?.districtId ?? "");
  const [shippingAddress, setShippingAddress] = useState<string>(initialFilters.shipping?.addressDescription ?? "");
  const [shippingLat, setShippingLat] = useState<number | "">(initialFilters.shipping?.lat ?? "");
  const [shippingLng, setShippingLng] = useState<number | "">(initialFilters.shipping?.lng ?? "");
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

  const selectedGovernorate = IRAQ_GOVERNORATES.find((g) => g.id === shippingGovernorate);
  const districts = selectedGovernorate?.districts ?? [];

  useEffect(() => {
    setPriceMin(initialFilters.price?.min != null ? String(initialFilters.price.min) : "");
    setPriceMax(initialFilters.price?.max != null ? String(initialFilters.price.max) : "");
    setMinRating(initialFilters.minimumRating ?? "");
    setProductType(initialFilters.productType ?? "");
    setInStockOnly(initialFilters.stock ?? false);
    setShippingGovernorate(initialFilters.shipping?.governorateId ?? "");
    setShippingDistrict(initialFilters.shipping?.districtId ?? "");
    setShippingAddress(initialFilters.shipping?.addressDescription ?? "");
    setShippingLat(initialFilters.shipping?.lat ?? "");
    setShippingLng(initialFilters.shipping?.lng ?? "");
  }, [initialFilters.price?.min, initialFilters.price?.max, initialFilters.minimumRating, initialFilters.productType, initialFilters.stock, initialFilters.shipping?.governorateId, initialFilters.shipping?.districtId, initialFilters.shipping?.addressDescription, initialFilters.shipping?.lat, initialFilters.shipping?.lng]);

  const toggleFilter = (key: SidebarFilterKey) => {
    setExpandedFilter((prev) => (prev === key ? null : key));
  };

  const getCurrentFilters = (): SidebarFilterState => {
    const numMin = priceMin.trim() ? parseFloat(priceMin) : undefined;
    const numMax = priceMax.trim() ? parseFloat(priceMax) : undefined;
    return {
      price: numMin != null || numMax != null ? { min: numMin, max: numMax } : undefined,
      shipping: shippingGovernorate
        ? {
            governorateId: shippingGovernorate,
            districtId: shippingDistrict || undefined,
            addressDescription: shippingAddress.trim() || undefined,
            lat: typeof shippingLat === "number" ? shippingLat : undefined,
            lng: typeof shippingLng === "number" ? shippingLng : undefined,
          }
        : undefined,
      minimumRating: minRating !== "" ? Number(minRating) : undefined,
      productType: productType.trim() || undefined,
      stock: inStockOnly || undefined,
    };
  };

  const handleApply = () => {
    onApplyFilters?.(getCurrentFilters());
    onCloseDrawer?.();
  };

  const content = (
    <div className="space-y-3">
        {/* Store row: collapsible, list of stores */}
        <section className="rounded border border-[rgb(var(--border))]/50 bg-[rgb(var(--card-elevated))]/80 p-2.5">
          <FilterRow
            label={t("store")}
            isOpen={expandedFilter === "vendors"}
            onClick={() => toggleFilter("vendors")}
            className="border-b-0"
          >
            {stores.length === 0 ? (
              <p className="rounded bg-[rgb(var(--card))]/60 px-2.5 py-1.5 text-[rgb(var(--muted))]">
                —
              </p>
            ) : (
              <ul className="space-y-0.5">
                {stores.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/store/${s.slug}`}
                      className="block rounded bg-[rgb(var(--card))]/60 px-2.5 py-1.5 text-[rgb(var(--text))] transition-colors hover:bg-[rgb(var(--border))]/20 hover:text-[rgb(var(--primary))]"
                    >
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </FilterRow>
        </section>

        {/* Filter groups: collapsible */}
        <section className="rounded border border-[rgb(var(--border))]/50 bg-[rgb(var(--card-elevated))]/80 p-2.5">
          <h3 className="mb-2 px-1 text-[0.75rem] font-semibold uppercase tracking-wider text-[rgb(var(--muted))]">
            {t("filters")}
          </h3>
          <div className="space-y-0">
            <FilterRow
              label={t("price")}
              isOpen={expandedFilter === "price"}
              onClick={() => toggleFilter("price")}
            >
              <div className="flex flex-col gap-2 text-[0.8125rem] text-[rgb(var(--text))]" dir="ltr" data-filter="price-range">
                {/* الحد الأدنى */}
                <div className="flex w-full min-w-0 items-center overflow-hidden rounded border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 focus-within:ring-1 focus-within:ring-[rgb(var(--ring))]">
                  <button
                    type="button"
                    aria-label={t("decreaseQuantity")}
                    onClick={() => {
                      const n = Math.max(0, (parseFloat(priceMin) || 0) - 1);
                      setPriceMin(n ? String(n) : "");
                    }}
                    className="flex h-9 w-8 shrink-0 items-center justify-center rounded-l border-0 border-r border-[rgb(var(--border))]/40 bg-transparent text-[rgb(var(--muted))] transition-colors hover:bg-[rgb(var(--border))]/15 hover:text-[rgb(var(--text))] focus:outline-none"
                  >
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 6h8" /></svg>
                  </button>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    placeholder={t("priceMin")}
                    value={priceMin}
                    onChange={(e) => setPriceMin(e.target.value)}
                    dir="ltr"
                    className="h-9 min-w-0 flex-1 border-0 bg-transparent px-2 py-1.5 text-center tabular-nums placeholder:text-[rgb(var(--muted))] focus:outline-none [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    aria-label={t("increaseQuantity")}
                    onClick={() => setPriceMin(String((parseFloat(priceMin) || 0) + 1))}
                    className="flex h-9 w-8 shrink-0 items-center justify-center rounded-r border-0 border-l border-[rgb(var(--border))]/40 bg-transparent text-[rgb(var(--muted))] transition-colors hover:bg-[rgb(var(--border))]/15 hover:text-[rgb(var(--text))] focus:outline-none"
                  >
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 2v8M2 6h8" /></svg>
                  </button>
                </div>
                <span className="flex justify-center text-[rgb(var(--muted))]" aria-hidden>–</span>
                {/* الحد الأقصى */}
                <div className="flex w-full min-w-0 items-center overflow-hidden rounded border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 focus-within:ring-1 focus-within:ring-[rgb(var(--ring))]">
                  <button
                    type="button"
                    aria-label={t("decreaseQuantity")}
                    onClick={() => {
                      const n = Math.max(0, (parseFloat(priceMax) || 0) - 1);
                      setPriceMax(n ? String(n) : "");
                    }}
                    className="flex h-9 w-8 shrink-0 items-center justify-center rounded-l border-0 border-r border-[rgb(var(--border))]/40 bg-transparent text-[rgb(var(--muted))] transition-colors hover:bg-[rgb(var(--border))]/15 hover:text-[rgb(var(--text))] focus:outline-none"
                  >
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 6h8" /></svg>
                  </button>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    placeholder={t("priceMax")}
                    value={priceMax}
                    onChange={(e) => setPriceMax(e.target.value)}
                    dir="ltr"
                    className="h-9 min-w-0 flex-1 border-0 bg-transparent px-2 py-1.5 text-center tabular-nums placeholder:text-[rgb(var(--muted))] focus:outline-none [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    aria-label={t("increaseQuantity")}
                    onClick={() => setPriceMax(String((parseFloat(priceMax) || 0) + 1))}
                    className="flex h-9 w-8 shrink-0 items-center justify-center rounded-r border-0 border-l border-[rgb(var(--border))]/40 bg-transparent text-[rgb(var(--muted))] transition-colors hover:bg-[rgb(var(--border))]/15 hover:text-[rgb(var(--text))] focus:outline-none"
                  >
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 2v8M2 6h8" /></svg>
                  </button>
                </div>
              </div>
            </FilterRow>
            <FilterRow
              label={t("shipping")}
              isOpen={expandedFilter === "shipping"}
              onClick={() => toggleFilter("shipping")}
            >
              <div className="flex flex-col gap-2">
                <label className="text-[0.75rem] font-medium text-[rgb(var(--muted))]">{t("shippingIraqGovernorate")}</label>
                <select
                  value={shippingGovernorate}
                  onChange={(e) => {
                    setShippingGovernorate(e.target.value);
                    setShippingDistrict("");
                  }}
                  className="w-full rounded border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-2.5 py-1.5 text-[0.8125rem] text-[rgb(var(--text))] focus:outline-none focus:ring-1 focus:ring-[rgb(var(--ring))]"
                >
                  <option value="">{t("shippingSelectGovernorate")}</option>
                  {IRAQ_GOVERNORATES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {locale === "en" && g.nameEn ? g.nameEn : g.nameAr}
                    </option>
                  ))}
                </select>
                {districts.length > 0 && (
                  <>
                    <label className="text-[0.75rem] font-medium text-[rgb(var(--muted))]">{t("shippingDistrictLabel")}</label>
                    <select
                      value={shippingDistrict}
                      onChange={(e) => setShippingDistrict(e.target.value)}
                      className="w-full rounded border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-2.5 py-1.5 text-[0.8125rem] text-[rgb(var(--text))] focus:outline-none focus:ring-1 focus:ring-[rgb(var(--ring))]"
                    >
                      <option value="">{t("shippingSelectDistrict")}</option>
                      {districts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {locale === "en" && d.nameEn ? d.nameEn : d.nameAr}
                        </option>
                      ))}
                    </select>
                  </>
                )}
                <label className="text-[0.75rem] font-medium text-[rgb(var(--muted))]">{t("addressDescription")}</label>
                <textarea
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder={t("addressDescriptionPlaceholder")}
                  rows={2}
                  className="w-full resize-y rounded border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-2.5 py-1.5 text-[0.8125rem] text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none focus:ring-1 focus:ring-[rgb(var(--ring))]"
                />
                <button
                  type="button"
                  onClick={() => setMapPickerOpen(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-2.5 py-1.5 text-[0.8125rem] text-[rgb(var(--text))] transition-colors hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-1 focus:ring-[rgb(var(--ring))]"
                >
                  <svg className="h-4 w-4 text-[rgb(var(--muted))]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {t("pickLocationOnMap")}
                </button>
                {(typeof shippingLat === "number" || typeof shippingLng === "number") && (
                  <p className="text-[0.6875rem] text-[rgb(var(--muted))]">
                    {typeof shippingLat === "number" && typeof shippingLng === "number"
                      ? `${shippingLat.toFixed(5)}, ${shippingLng.toFixed(5)}`
                      : t("pickLocationOnMap")}
                  </p>
                )}
              </div>
            </FilterRow>
            <FilterRow
              label={t("minimumRating")}
              isOpen={expandedFilter === "minimumRating"}
              onClick={() => toggleFilter("minimumRating")}
            >
              <div className="flex flex-wrap gap-1">
                {RATING_OPTIONS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setMinRating(minRating === n ? "" : n)}
                    className={`rounded border px-2 py-1 text-[0.8125rem] transition focus:outline-none focus:ring-1 focus:ring-[rgb(var(--ring))] ${
                      minRating === n
                        ? "border-[rgb(var(--primary))]/60 bg-[rgb(var(--primary))]/20 text-[rgb(var(--text))]"
                        : "border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 text-[rgb(var(--muted))] hover:bg-[rgb(var(--border))]/20"
                    }`}
                  >
                    {n}+ ★
                  </button>
                ))}
              </div>
            </FilterRow>
            <FilterRow
              label={t("productType")}
              isOpen={expandedFilter === "productType"}
              onClick={() => toggleFilter("productType")}
            >
              <div className="flex flex-col gap-0.5">
                {PRODUCT_TYPES.map((opt) => (
                  <button
                    key={opt.value || "all"}
                    type="button"
                    onClick={() => setProductType(opt.value)}
                    className={`rounded border px-2.5 py-1.5 text-left text-[0.8125rem] transition focus:outline-none focus:ring-1 focus:ring-[rgb(var(--ring))] ${
                      productType === opt.value
                        ? "border-[rgb(var(--primary))]/60 bg-[rgb(var(--primary))]/20 text-[rgb(var(--text))]"
                        : "border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 text-[rgb(var(--muted))] hover:bg-[rgb(var(--border))]/20"
                    }`}
                  >
                    {opt.labelKey === "all" ? t("all") : opt.labelKey === "physical" ? t("productTypePhysical") : t("productTypeDigital")}
                  </button>
                ))}
              </div>
            </FilterRow>
            <FilterRow
              label={t("stock")}
              isOpen={expandedFilter === "stock"}
              onClick={() => toggleFilter("stock")}
              className="border-b-0"
            >
              <label className="flex cursor-pointer items-center gap-2 rounded bg-[rgb(var(--card))]/60 px-2.5 py-1.5 text-[0.8125rem] text-[rgb(var(--text))]">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[rgb(var(--border))] text-[rgb(var(--primary))] focus:ring-[rgb(var(--ring))]"
                />
                {t("inStockLabel")}
              </label>
            </FilterRow>
          </div>
        </section>

        <MapPickerModal
          open={mapPickerOpen}
          onClose={() => setMapPickerOpen(false)}
          onConfirm={(lat, lng, details) => {
            setShippingLat(lat);
            setShippingLng(lng);
            if (details?.addressDescription) setShippingAddress(details.addressDescription);
            if (details?.governorateId) {
              setShippingGovernorate(details.governorateId);
              setShippingDistrict(details.districtId ?? "");
            }
            setMapPickerOpen(false);
          }}
          initialLat={typeof shippingLat === "number" ? shippingLat : undefined}
          initialLng={typeof shippingLng === "number" ? shippingLng : undefined}
          title={t("mapPickerTitle")}
          confirmLabel={t("confirmLocation")}
          cancelLabel={t("mapCancel")}
        />

        {/* Apply row */}
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleApply}
            className="w-full rounded border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-2.5 py-1.5 text-[0.8125rem] font-semibold text-[rgb(var(--text))] transition-colors hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset"
            aria-label={t("applyFilters")}
          >
            {t("applyFilters")}
          </button>
        </div>
      </div>
  );

  if (inDrawer) {
    return <div className="rounded-none border-0 bg-transparent p-0 shadow-none">{content}</div>;
  }

  return (
    <aside
      className="w-full shrink-0 rounded-lg border-0 bg-transparent p-0 shadow-none md:sticky md:top-20"
      aria-label={t("filters")}
    >
      <div className="mb-1.5 flex items-center justify-between gap-1.5 border-b border-[rgb(var(--border))]/50 pb-1.5">
        <h2 className="text-[0.8125rem] font-semibold tracking-tight text-[rgb(var(--text))] md:text-sm">
          {t("filters")}
        </h2>
        <Link
          href="/shop"
          className="shrink-0 rounded border border-[rgb(var(--border))]/60 bg-transparent px-1.5 py-0.5 text-[0.6875rem] font-medium text-[rgb(var(--muted))] transition-colors hover:bg-[rgb(var(--border))]/20 hover:text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset"
        >
          {t("clear")}
        </Link>
      </div>
      {content}
    </aside>
  );
}
