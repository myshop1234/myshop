export const metadata = { title: "Privacy policy | MyShop", description: "How MyShop collects and uses your data." };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-[48rem] space-y-10">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Privacy policy</h1>
      <p className="text-sm text-[rgb(var(--muted))]">
        This policy describes how we collect, use, and protect your information when you use MyShop.
      </p>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">What data we collect</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          We collect information you give us (e.g. account details, contact info, shipping address), data from your use of the platform (e.g. orders, browsing, device and log data), and information we need to run the service (e.g. payment-related data to the extent we process it).
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">How we use it</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          We use your data to provide and improve the platform, process orders, communicate with you, prevent fraud and abuse, and comply with legal obligations. We do not sell your personal information to third parties for their marketing.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Orders, account & support data</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          Order and account data are used to fulfil purchases, show order history, and manage your account. Support communications are kept to resolve your request and for quality and legal purposes. Merchants receive only the information needed to fulfil your order.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Security</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          We apply reasonable technical and organisational measures to protect your data. No system is completely secure; we ask you to keep your password safe and to report suspected misuse.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Cookies & analytics</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          We may use cookies and similar technologies to run the site, remember preferences, and understand how the platform is used. Where we use analytics, we aim to keep them configured in a way that respects your privacy. You can adjust cookie settings in your browser.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold text-[rgb(var(--text))]">Your rights & contact</h2>
        <p className="text-[rgb(var(--muted))] leading-relaxed">
          Depending on where you live, you may have rights to access, correct, delete, or restrict use of your data, or to object to processing. To exercise these or ask questions about this policy, use our contact or support channels. We will respond in line with applicable law.
        </p>
      </section>
    </article>
  );
}
