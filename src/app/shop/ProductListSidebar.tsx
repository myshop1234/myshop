import { createSupabaseAdmin } from "@/lib/supabase-admin";
import Link from "next/link";

async function getProductsForSidebar() {
  const supabase = createSupabaseAdmin();
  const { data } = await supabase
    .from("shop_products")
    .select("id, slug, name_ar, price_iqd, category")
    .eq("is_active", true)
    .order("name_ar");
  return data ?? [];
}

export async function ProductListSidebar() {
  const products = await getProductsForSidebar();

  const mobiles = products.filter((p) => p.category === "MOBILE");
  const accessories = products.filter((p) => p.category === "ACCESSORY");

  return (
    <aside
      className="w-64 shrink-0 border-r border-[rgb(var(--border))] bg-[rgb(var(--card))]/80 py-6 pl-4 pr-6 lg:w-72"
      aria-label="قائمة المنتجات"
    >
      <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-[rgb(var(--muted))]">
          قائمة المنتجات
        </h2>
        {mobiles.length > 0 && (
          <div className="mb-6">
            <h3 className="mb-2 text-xs font-semibold uppercase text-[rgb(var(--muted))]">
              موبايلات
            </h3>
            <ul className="space-y-1">
              {mobiles.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/shop/products/${p.slug}`}
                    className="block rounded-lg px-2 py-2 text-sm text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/50"
                  >
                    <span className="font-medium">{p.name_ar}</span>
                    <span className="mr-2 block text-xs text-[rgb(var(--muted))]">
                      <span dir="ltr">{Number(p.price_iqd).toLocaleString("en-US")}</span> د.ع
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {accessories.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase text-[rgb(var(--muted))]">
              إكسسوارات
            </h3>
            <ul className="space-y-1">
              {accessories.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/shop/products/${p.slug}`}
                    className="block rounded-lg px-2 py-2 text-sm text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/50"
                  >
                    <span className="font-medium">{p.name_ar}</span>
                    <span className="mr-2 block text-xs text-[rgb(var(--muted))]">
                      <span dir="ltr">{Number(p.price_iqd).toLocaleString("en-US")}</span> د.ع
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {products.length === 0 && (
          <p className="text-sm text-[rgb(var(--muted))]">لا توجد منتجات</p>
        )}
      </div>
    </aside>
  );
}
