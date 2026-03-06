export type StoreBadge = {
  label: string;
  color: "gold" | "green" | "blue";
};

/**
 * Returns a store badge based on average rating and review count.
 * Requires at least 5 reviews. Returns null if count < 5 or avg too low.
 */
export function getStoreBadge(avg: number, count: number): StoreBadge | null {
  if (count < 5) return null;
  if (avg >= 4.8) return { label: "Top Rated", color: "gold" };
  if (avg >= 4.5) return { label: "Trusted Seller", color: "green" };
  if (avg >= 4.0) return { label: "Good Seller", color: "blue" };
  return null;
}
