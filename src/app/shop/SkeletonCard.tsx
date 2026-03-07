"use client";

/**
 * Skeleton card matching ProductCard structure: rounded-xl, aspect-square, min-h content.
 * Uses animate-pulse for subtle loading animation (shop grid loading state).
 */
export function SkeletonCard() {
  return (
    <div
      className="overflow-hidden rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card-elevated))] shadow-[0_1px_4px_0_rgba(0,0,0,.14)]"
      aria-hidden
    >
      <div className="aspect-square w-full rounded-t-xl bg-[rgb(var(--muted))]/20 animate-pulse" />
      <div className="flex min-h-[80px] flex-col gap-1 border-t border-[rgb(var(--border))] bg-[rgb(var(--card-elevated))] p-2.5 sm:min-h-[88px] md:min-h-[92px] md:p-3">
        <div className="h-4 w-full max-w-[90%] rounded bg-[rgb(var(--muted))]/20 animate-pulse" />
        <div className="h-4 max-w-[70%] w-full rounded bg-[rgb(var(--muted))]/20 animate-pulse" />
        <div className="mt-1 h-3 w-16 rounded bg-[rgb(var(--muted))]/20 animate-pulse" />
        <div className="mt-auto h-6 w-20 rounded bg-[rgb(var(--muted))]/20 animate-pulse" />
      </div>
    </div>
  );
}
