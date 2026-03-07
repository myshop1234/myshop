import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { notFound } from "next/navigation";
import { ProductDetailContent } from "./ProductDetailContent";

async function getProductWithStore(id: string) {
  const supabase = createSupabaseAdmin();
  const { data: product } = await supabase
    .from("products")
    .select("id, store_id, name, description, price, currency, image_url")
    .eq("id", id)
    .eq("is_active", true)
    .single();
  if (!product) return { product: null, store: null };
  const { data: store } = await supabase
    .from("stores")
    .select("id, name, slug, is_verified")
    .eq("id", (product as { store_id: string }).store_id)
    .maybeSingle();
  return {
    product: product as { id: string; store_id: string; name: string; description: string | null; price: number; currency: string; image_url?: string | null },
    store: store as { id: string; name: string; slug: string; is_verified: boolean } | null,
  };
}

export default async function ProductPage({
  params,
}: { params: Promise<{ slug: string }> }) {
  const { slug: id } = await params;
  const { product, store } = await getProductWithStore(id);
  if (!product) notFound();

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://example.com";
  const shopUrl = `${baseUrl}/shop`;
  const storeUrl = store ? `${baseUrl}/store/${store.slug}` : null;
  const productUrl = `${baseUrl}/shop/products/${id}`;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "Shop", item: shopUrl },
      ...(store
        ? [{ "@type": "ListItem" as const, position: 3, name: store.name, item: storeUrl }]
        : []),
      {
        "@type": "ListItem" as const,
        position: store ? 4 : 3,
        name: product.name,
        item: productUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductDetailContent
      product={{
        id: product.id,
        name: product.name,
        description: product.description ?? null,
        price: Number(product.price),
        currency: product.currency ?? "USD",
        image_url: product.image_url ?? null,
      }}
      store={store ? { name: store.name, slug: store.slug, is_verified: store.is_verified } : null}
    />
    </>
  );
}
