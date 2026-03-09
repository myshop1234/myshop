export const metadata = { title: "Terms of use | MyShop", description: "MyShop terms of use and platform rules." };

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-[48rem] space-y-10">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Terms of use</h1>
      <p className="text-sm text-[rgb(var(--muted))]">
        By using MyShop you agree to these terms. Please read them carefully.
      </p>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Platform role</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          MyShop is a marketplace platform. We connect buyers and merchants and provide tools for listing, ordering, and payments. We are not the seller of products; the merchant is. We do not guarantee the quality, legality, or delivery of third-party products beyond what we commit in these terms.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">User responsibilities</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          You must provide accurate account information, keep your credentials secure, and use the platform lawfully. You may not misuse the service, harass others, or attempt to circumvent our systems or policies.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Merchant responsibilities</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          Merchants are responsible for accurate listings, fulfilment, and customer service. You must comply with applicable laws, honour orders, and handle returns and refunds in line with our policies and the law.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Orders, payments & refunds</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          Orders form a contract between buyer and merchant. Payment processing may be handled by us or third parties. Refund and return rules are set by the merchant and by our policies; we may intervene in disputes when necessary.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Prohibited products & behaviour</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          You may not list or promote illegal, harmful, or restricted items. Fraud, fake reviews, and abuse of other users or the platform are prohibited. We may remove content and suspend accounts that violate these rules.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Account actions & suspension</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          We may suspend or terminate accounts that breach these terms or pose a risk to the platform or users. We will act in good faith and, where reasonable, give notice or an opportunity to resolve issues before permanent action.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Limitation of liability</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          To the extent permitted by law, MyShop’s liability is limited to the amount you paid us in connection with the relevant transaction or service in the twelve months before the claim. We are not liable for indirect, consequential, or punitive damages, or for actions of merchants or third parties.
        </p>
      </section>
    </article>
  );
}
