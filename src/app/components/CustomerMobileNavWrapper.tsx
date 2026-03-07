"use client";

import { usePathname } from "next/navigation";
import { MobileBottomNav } from "./MobileBottomNav";

const CUSTOMER_ROUTES = ["/", "/shop", "/cart", "/checkout", "/orders", "/auth"];

function isCustomerRoute(pathname: string): boolean {
  if (pathname === "/") return true;
  return CUSTOMER_ROUTES.some((r) => r !== "/" && pathname === r) || CUSTOMER_ROUTES.some((r) => r !== "/" && pathname.startsWith(`${r}/`));
}

export function CustomerMobileNavWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showNav = isCustomerRoute(pathname);

  return (
    <>
      <div className={showNav ? "pb-20 md:pb-0" : undefined}>{children}</div>
      <MobileBottomNav />
    </>
  );
}
