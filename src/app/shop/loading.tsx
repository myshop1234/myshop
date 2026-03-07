import { SkeletonCard } from "./SkeletonCard";

export default function ShopLoading() {
  return (
    <section className="grid grid-cols-2 gap-2.5 md:grid-cols-2 md:gap-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </section>
  );
}
