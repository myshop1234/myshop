export const metadata = { title: "About | MyShop", description: "About MyShop – who we are and what we do." };

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-[48rem] space-y-10">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">About MyShop</h1>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Who we are</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          MyShop is a marketplace platform that connects buyers and merchants. We provide the technology and structure so that you can shop or sell with clarity and confidence.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">What MyShop does</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          We host product listings, orders, and basic tools for merchants and buyers. Our role is to facilitate transactions and keep the platform safe and usable for everyone.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Why you can trust the platform</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          We apply clear rules for listings and conduct, handle disputes fairly, and protect your data in line with our privacy policy. We do not sell your personal information.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">For buyers</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          You can browse and buy from verified merchants, track orders, and get support for order issues. We expect merchants to describe products accurately and to fulfil orders on time.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">For merchants</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          You can list products, manage orders, and reach buyers through one place. In return, we ask that you follow our terms, keep listings honest, and resolve buyer issues promptly.
        </p>
      </section>
    </article>
  );
}
