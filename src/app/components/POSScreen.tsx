"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "./LocaleProvider";

const CURRENCY = "IQD";
const BRANDS = ["VISA", "MASTERCARD"] as const;

type Customer = {
  id: string;
  name: string;
  type: string;
  status: string;
  hard_limit_iqd: number;
  current_balance_iqd: number;
};

type LookupCard = {
  id: string;
  customer_id: string;
  brand: string;
  last4: string;
  customer: Customer;
};

type ChargeResult = {
  decision?: "ALLOW" | "BLOCK" | "OVERRIDE_REQUIRED";
  success?: boolean;
  usage_percent?: number;
  alert_level?: string | null;
  customer?: { id: string; name: string; type: string; status: string };
  hard_limit_iqd?: number;
  effective_limit_iqd?: number;
  current_balance_iqd?: number;
  balance_after_iqd?: number;
  amount_iqd?: number;
  currency?: string;
  ledger_id?: string;
  status?: string;
  error?: string;
  code?: string;
};

export function POSScreen() {
  const { t } = useLocale();
  const [brand, setBrand] = useState<string>(BRANDS[0]);
  const [last4, setLast4] = useState("");
  const [amount, setAmount] = useState("");
  const [cards, setCards] = useState<LookupCard[]>([]);
  const [selectedCard, setSelectedCard] = useState<LookupCard | null>(null);
  const [chargeResult, setChargeResult] = useState<ChargeResult | null>(null);
  const [override, setOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const [loading, setLoading] = useState<"lookup" | "charge" | null>(null);
  const [error, setError] = useState("");

  async function handleLookup() {
    const normalized = last4.replace(/\D/g, "").slice(-4);
    if (normalized.length !== 4) {
      setError("Enter 4 digits for Last4");
      return;
    }
    setError("");
    setLoading("lookup");
    setChargeResult(null);
    setSelectedCard(null);
    setCards([]);
    try {
      const res = await fetch("/api/pos/lookup-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ brand: brand.trim(), last4: normalized }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Lookup failed");
        return;
      }
      if (data.found && (data.cards?.length || data.card)) {
        const list = data.cards ?? (data.card ? [data.card] : []);
        setCards(list);
        setSelectedCard(list[0] ?? null);
      } else {
        setError("Card not found");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(null);
    }
  }

  async function handleCharge() {
    if (!selectedCard) {
      setError("Lookup card first");
      return;
    }
    const amt = parseInt(amount.replace(/\D/g, ""), 10);
    if (!amt || amt <= 0) {
      setError("Enter valid amount (IQD)");
      return;
    }
    setError("");
    setLoading("charge");
    setChargeResult(null);
    try {
      const res = await fetch("/api/pos/trusted-charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          customer_id: selectedCard.customer_id,
          card_id: selectedCard.id,
          amount_iqd: amt,
          override: override || undefined,
          override_reason: overrideReason || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      setChargeResult(data);
    } catch {
      setChargeResult({ error: "Network error" });
    } finally {
      setLoading(null);
    }
  }

  function handlePrint() {
    window.print();
  }

  const decision = chargeResult?.decision ?? null;
  const allowed = decision === "ALLOW";
  const apiError = chargeResult?.error;
  const r = chargeResult;

  return (
    <div className="flex min-h-screen flex-col bg-[rgb(var(--bg))]">
      <header className="flex items-center justify-between border-b-4 border-[rgb(var(--primary))] bg-[rgb(var(--primary))] px-6 py-4 text-[rgb(var(--bg))] print:border-[rgb(var(--primary))] print:bg-[rgb(var(--bg))] print:text-[rgb(var(--text))]">
        <h1 className="text-2xl font-bold">{t("posTitle")}</h1>
        <div className="flex items-center gap-3 print:hidden">
          <Link href="/" className="rounded-lg bg-[rgb(var(--bg))]/15 px-4 py-2 font-medium hover:bg-[rgb(var(--bg))]/25">
            {t("goToStore")}
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-6 p-6 lg:flex-row">
        {/* Input panel */}
        <section className="flex-1 rounded-xl border-2 border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-lg print:hidden">
          <h2 className="mb-4 text-lg font-semibold text-[rgb(var(--text))]">{t("transaction")}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-[rgb(var(--muted))]">
                {t("brand")}
              </label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="h-14 w-full rounded-lg border-2 border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-4 text-lg text-[rgb(var(--text))] focus:ring-2 focus:ring-[rgb(var(--ring))]"
              >
                {BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[rgb(var(--muted))]">
                {t("last4")}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="1234"
                value={last4}
                onChange={(e) =>
                  setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))
                }
                className="h-14 w-full rounded-lg border-2 border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-4 text-lg text-[rgb(var(--text))] focus:ring-2 focus:ring-[rgb(var(--ring))]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-[rgb(var(--muted))]">
                {t("amountIqd")}
              </label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={amount}
                onChange={(e) =>
                  setAmount(e.target.value.replace(/\D/g, ""))
                }
                className="h-14 w-full rounded-lg border-2 border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-4 text-xl text-[rgb(var(--text))] focus:ring-2 focus:ring-[rgb(var(--ring))]"
              />
            </div>
          </div>

          {cards.length > 1 && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-[rgb(var(--muted))]">
                {t("selectCard")}
              </label>
              <div className="flex flex-wrap gap-2">
                {cards.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCard(c)}
                    className={`rounded-lg border-2 px-4 py-2 ${
                      selectedCard?.id === c.id
                        ? "border-[rgb(var(--primary))] bg-[rgb(var(--primary))] text-[rgb(var(--bg))]"
                        : "border-[rgb(var(--border))] text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/50"
                    }`}
                  >
                    {c.customer?.name ?? "—"} — {c.brand} ****{c.last4}
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedCard && (
            <div className="mt-4 flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-[rgb(var(--text))]">
                <input
                  type="checkbox"
                  checked={override}
                  onChange={(e) => setOverride(e.target.checked)}
                  className="rounded border-[rgb(var(--border))] focus:ring-[rgb(var(--ring))]"
                />
                <span>{t("vipOverride")}</span>
              </label>
              {override && (
                <input
                  type="text"
                  placeholder={t("overrideReason")}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  className="flex-1 rounded border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))] focus:ring-2 focus:ring-[rgb(var(--ring))]"
                />
              )}
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-4">
            <button
              type="button"
              onClick={handleLookup}
              disabled={loading !== null}
              className="h-14 min-w-[140px] rounded-xl bg-[rgb(var(--primary))] px-8 font-bold text-[rgb(var(--bg))] hover:opacity-90 disabled:opacity-50"
            >
              {loading === "lookup" ? "..." : t("lookup")}
            </button>
            <button
              type="button"
              onClick={handleCharge}
              disabled={loading !== null || !selectedCard}
              className="h-14 min-w-[140px] rounded-xl bg-emerald-600 px-8 font-bold text-[rgb(var(--bg))] hover:bg-emerald-500 disabled:opacity-50"
            >
              {loading === "charge" ? "..." : t("charge")}
            </button>
          </div>

          {error && (
            <div role="alert" className="mt-4 text-red-600">
              {error}
            </div>
          )}
        </section>

        {/* Results panel */}
        <section className="flex-1 rounded-xl border-2 border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-lg print:block">
          <h2 className="mb-4 text-lg font-semibold text-[rgb(var(--text))]">{t("result")}</h2>
          {!chargeResult && !selectedCard && (
            <p className="text-[rgb(var(--muted))]">{t("lookupThenCharge")}</p>
          )}
          {selectedCard && !chargeResult && (
            <div className="space-y-2 text-[rgb(var(--text))]">
              <p>
                <strong>{t("customer")}:</strong> {selectedCard.customer?.name}
              </p>
              <p>
                <strong>{t("type")}:</strong> {selectedCard.customer?.type} ·{" "}
                <strong>{t("status")}:</strong> {selectedCard.customer?.status}
              </p>
              <p>
                <strong>{t("card")}:</strong> {selectedCard.brand} ****{selectedCard.last4}
              </p>
              <p>
                <strong>{t("currentBalance")}:</strong>{" "}
                {selectedCard.customer?.current_balance_iqd?.toLocaleString() ?? 0}{" "}
                {CURRENCY}
              </p>
              <p>
                <strong>{t("hardLimit")}:</strong>{" "}
                {selectedCard.customer?.hard_limit_iqd?.toLocaleString() ?? 0}{" "}
                {CURRENCY}
              </p>
              <p className="text-[rgb(var(--muted))]">{t("readyToCharge")}</p>
            </div>
          )}
          {chargeResult && (
            <div className="space-y-4">
              {apiError && (
                <div className="rounded-lg border-2 border-red-500 bg-red-500/10 p-4">
                  <p className="font-bold text-red-700">Error</p>
                  <p className="text-red-600">{apiError}</p>
                  {r?.code && (
                    <p className="mt-1 text-sm text-red-600">Code: {r.code}</p>
                  )}
                </div>
              )}
              <div
                className={`rounded-lg border-2 p-4 ${
                  allowed
                    ? "border-emerald-500 bg-emerald-500/10 text-[rgb(var(--text))]"
                    : "border-red-500 bg-red-500/10 text-[rgb(var(--text))]"
                }`}
              >
                <p className="text-lg font-bold">{t("decision")}: {decision ?? "—"}</p>
                {r?.customer && (
                  <p>
                    <strong>{t("customer")}:</strong> {r.customer.name} ({r.customer.type},{" "}
                    {r.customer.status})
                  </p>
                )}
                {r?.amount_iqd != null && (
                  <p>
                    {t("amount")}: {r.amount_iqd.toLocaleString()} {CURRENCY}
                  </p>
                )}
                {r?.usage_percent != null && (
                  <p>
                    {t("usage")}: {r.usage_percent}%
                    {r.alert_level && ` · Alert: ${r.alert_level}`}
                  </p>
                )}
                {r?.current_balance_iqd != null && (
                  <p>{t("currentBalance")}: {r.current_balance_iqd.toLocaleString()} IQD</p>
                )}
                {r?.balance_after_iqd != null && (
                  <p>{t("balanceAfter")}: {r.balance_after_iqd.toLocaleString()} IQD</p>
                )}
                {r?.hard_limit_iqd != null && (
                  <p>{t("hardLimit")}: {r.hard_limit_iqd.toLocaleString()} IQD</p>
                )}
                {r?.effective_limit_iqd != null && r.effective_limit_iqd !== r.hard_limit_iqd && (
                  <p>{t("effectiveLimit")}: {r.effective_limit_iqd.toLocaleString()} IQD</p>
                )}
                {r?.ledger_id && (
                  <p className="text-sm text-[rgb(var(--muted))]">{t("ledgerId")}: {r.ledger_id}</p>
                )}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="mt-6 h-12 min-w-[120px] rounded-lg border-2 border-[rgb(var(--border))] bg-[rgb(var(--card))] px-6 font-medium text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/50 print:hidden"
          >
            {t("printReceipt")}
          </button>
        </section>
      </main>
      <footer className="mt-auto border-t border-[rgb(var(--border))] bg-[rgb(var(--card))]/50 py-4 print:hidden">
        <div className="flex flex-wrap items-center justify-center gap-4 px-4 text-sm text-[rgb(var(--muted))]">
          <span className="font-semibold">MyShop POS</span>
          <Link href="/" className="hover:text-[rgb(var(--text))] hover:underline">
            {t("goToStore")}
          </Link>
        </div>
      </footer>
    </div>
  );
}
