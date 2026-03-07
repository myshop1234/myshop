import { getFeaturedProducts } from "@/lib/featured-products";
import { HomePageView } from "./HomePageView";

export default async function HomePage() {
  const featuredProducts = await getFeaturedProducts();

  return <HomePageView featuredProducts={featuredProducts} />;
}
