export const metadata = { title: "Contact | MyShop", description: "Contact and support options for MyShop." };

export default function ContactPage() {
  return (
    <article className="mx-auto max-w-[48rem] space-y-10">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Contact & support</h1>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">General support</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          For general questions about the platform, account, or how things work, use the support channel provided in your account or app. We will direct you to the right team where applicable.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Merchant support</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          Sellers can get help with listings, payouts, and account settings through the same support entry point. Specify that you are a merchant so we can route your request correctly.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Order issues</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          For problems with a specific order (delivery, item not as described, refund), please contact us with your order reference. We will work with you and the merchant to resolve the issue.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Response expectations</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          We aim to respond to support requests within a few business days. Urgent order or payment issues may be prioritised. If we have not yet set a dedicated support email, contact options will be updated here when available.
        </p>
      </section>
    </article>
  );
}
