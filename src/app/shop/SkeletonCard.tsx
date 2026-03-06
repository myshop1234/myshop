"use client";

/**
 * Skeleton card matching ProductCard structure exactly.
 * Token-based colors, CSS shimmer only.
 */
export function SkeletonCard() {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm"
      aria-hidden
    >
      {/* Top: image section — same as ProductCard */}
      <div className="aspect-square w-full animate-shimmer rounded-none" />
      {/* Bottom: content section — border-t, same padding/gaps as ProductCard */}
      <div className="flex flex-col gap-2 border-t border-[rgb(var(--border))]/80 bg-[rgb(var(--card-content))] p-5">
        <div className="h-3 w-14 animate-shimmer rounded" />
        <div className="h-4 w-full max-w-[85%] animate-shimmer rounded" />
        <div className="h-4 w-full max-w-[60%] animate-shimmer rounded" />
        <div className="h-3 w-20 animate-shimmer rounded" />
        <div className="mt-1 h-5 w-24 animate-shimmer rounded" />
      </div>
    </div>
  );
}
