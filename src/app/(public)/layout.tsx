import Link from "next/link";

export default function PublicLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[rgb(var(--bg))] text-[rgb(var(--text))]">
      <header className="sticky top-0 z-30 border-b border-[rgb(var(--border))] bg-[rgb(var(--card))]">
        <div className="mx-auto flex max-w-[84rem] items-center justify-between px-4 py-3 md:px-6">
          <Link href="/shop" className="text-lg font-bold tracking-tight text-[rgb(var(--text))] hover:opacity-90">
            MyShop
          </Link>
          <Link href="/shop" className="text-sm text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]">
            Back to shop
          </Link>
        </div>
      </header>
      <main className="flex-1 px-4 py-8 md:px-6 md:py-10">{children}</main>
      <footer className="border-t border-[rgb(var(--border))]/80 bg-[rgb(var(--card))]">
        <div className="mx-auto max-w-[84rem] px-4 py-6 md:px-6">
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
            <Link href="/shop" className="text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]">Shop</Link>
            <Link href="/shop/cart" className="text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]">Cart</Link>
            <Link href="/about" className="text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]">About</Link>
            <Link href="/contact" className="text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]">Contact</Link>
            <Link href="/terms" className="text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]">Terms</Link>
            <Link href="/privacy" className="text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]">Privacy</Link>
          </nav>
          <p className="mt-4 text-center text-sm text-[rgb(var(--muted))]">
            © {new Date().getFullYear()} MyShop. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
