import { CartProvider } from "./CartContext";
import { ShopLayoutClient } from "./ShopLayoutClient";

export const metadata = {
  title: "MyShop",
  description: "MyShop Store",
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
