import { CartProvider } from "./CartContext";
import { ShopLayoutClient } from "./ShopLayoutClient";

export const metadata = {
  title: "MyShop | Mobiles & Accessories",
  description: "MyShop Store - Mobiles & Accessories",
};

export default function ShopLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <ShopLayoutClient>{children}</ShopLayoutClient>
    </CartProvider>
  );
}
