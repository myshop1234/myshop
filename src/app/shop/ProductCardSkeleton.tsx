"use client";

export function ProductCardSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm"
      aria-hidden
    >
      <div className="aspect-square w-full animate-shimmer rounded-none" />
      <div className="flex flex-col gap-2 p-4">
        <div className="h-3 w-16 animate-shimmer rounded" />
        <div className="h-4 w-full max-w-[90%] animate-shimmer rounded" />
        <div className="h-4 w-full max-w-[70%] animate-shimmer rounded" />
        <div className="h-3 w-12 animate-shimmer rounded" />
        <div className="mt-1 h-5 w-20 animate-shimmer rounded" />
      </div>
    </div>
  );
}
