"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useLocale } from "@/app/components/LocaleProvider";

type MessageRow = { id: string; sender_id: string; body: string; created_at: string };
type Conversation = {
  id: string;
  buyer_id: string;
  seller_id: string;
  product_id: string | null;
  created_at: string;
  updated_at: string;
};
type ListItem = { id: string; other_id: string; other_name: string; product_id: string | null; updated_at: string };

export default function MessagesClient() {
  const { t } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sellerId = searchParams.get("seller_id");
  const productId = searchParams.get("product_id");
  const convIdParam = searchParams.get("id");

  const [state, setState] = useState<"loading" | "loaded" | "unauthorized" | "error">("loading");
  const [conversations, setConversations] = useState<ListItem[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [otherPartyName, setOtherPartyName] = useState<string>("—");
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const loadConversation = useCallback(
    async (id: string) => {
      const res = await authedFetch(`/api/shop/conversations/${id}`);
      if (res.status === 401) {
        setState("unauthorized");
        return;
      }
      if (!res.ok) {
        setState("error");
        return;
      }
      const data = (await res.json()) as {
        conversation: Conversation;
        messages: MessageRow[];
        current_user_id?: string;
        other_party?: { id: string; full_name: string } | null;
      };
      setConversation(data.conversation);
      setMessages(data.messages ?? []);
      setCurrentUserId(data.current_user_id ?? null);
      setOtherPartyName(data.other_party?.full_name ?? "—");
      setState("loaded");
    },
    []
  );

  const loadListOrConversation = useCallback(async () => {
    setState("loading");
    if (sellerId) {
      const q = new URLSearchParams({ seller_id: sellerId });
      if (productId) q.set("product_id", productId);
      const res = await authedFetch(`/api/shop/conversations?${q.toString()}`);
      if (res.status === 401) {
        setState("unauthorized");
        return;
      }
      if (!res.ok) {
        setState("error");
        return;
      }
      const data = (await res.json()) as {
        conversation: Conversation;
        messages: MessageRow[];
        current_user_id?: string;
        other_party?: { id: string; full_name: string } | null;
      };
      setConversation(data.conversation);
      setMessages(data.messages ?? []);
      setCurrentUserId(data.current_user_id ?? null);
      setOtherPartyName(data.other_party?.full_name ?? "—");
      setConversations([]);
      setState("loaded");
      router.replace(`/shop/messages?id=${data.conversation.id}`, { scroll: false });
      return;
    }
    if (convIdParam) {
      await loadConversation(convIdParam);
      return;
    }
    const res = await authedFetch("/api/shop/conversations");
    if (res.status === 401) {
      setState("unauthorized");
      return;
    }
    if (!res.ok) {
      setState("error");
      return;
    }
    const data = (await res.json()) as { conversations: ListItem[] };
    setConversations(data.conversations ?? []);
    setConversation(null);
    setMessages([]);
    setState("loaded");
  }, [sellerId, productId, convIdParam, loadConversation, router]);

  useEffect(() => {
    loadListOrConversation();
  }, [loadListOrConversation]);

  const sendMessage = async () => {
    const c = conversation;
    if (!c || !reply.trim()) return;
    setSending(true);
    try {
      const res = await authedFetch(`/api/shop/conversations/${c.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: reply.trim() }),
      });
      if (res.ok) {
        const data = (await res.json()) as { message: MessageRow };
        setMessages((prev) => [...prev, data.message]);
        setReply("");
      }
    } finally {
      setSending(false);
    }
  };

  if (state === "loading") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-[rgb(var(--muted))]">{t("loading")}…</p>
      </div>
    );
  }

  if (state === "unauthorized") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">{t("messages")}</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          {t("loginToAddToFavorites")}
        </p>
        <div className="mt-4">
          <Link href="/auth" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            {t("navAccount")}
          </Link>
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-[rgb(var(--muted))]">{t("error") || "Error."}</p>
      </div>
    );
  }

  if (conversation && state === "loaded") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6">
        <div className="mb-4 flex items-center gap-2">
          <Link href="/shop/messages" className="text-sm text-[rgb(var(--muted))] hover:underline">
            ← {t("backToShop")}
          </Link>
        </div>
        <div className="rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))] overflow-hidden">
          <div className="border-b border-[rgb(var(--border))]/40 px-4 py-3 text-sm font-medium text-[rgb(var(--muted))]">
            {otherPartyName}
          </div>
          <div className="min-h-[200px] max-h-[60vh] overflow-y-auto p-4 space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-lg px-3 py-2 max-w-[85%] ${m.sender_id === currentUserId ? "ml-auto bg-[rgb(var(--primary))]/20" : "mr-auto bg-[rgb(var(--border))]/20"}`}
              >
                <p className="text-sm text-[rgb(var(--text))] whitespace-pre-wrap">{m.body}</p>
                <p className="text-xs text-[rgb(var(--muted))] mt-0.5">
                  {new Date(m.created_at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
          <div className="border-t border-[rgb(var(--border))]/40 p-3 flex gap-2">
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder={t("writeMessage")}
              rows={2}
              className="min-w-0 flex-1 rounded-lg border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))] px-3 py-2 text-sm text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
            />
            <button
              type="button"
              disabled={sending || !reply.trim()}
              onClick={sendMessage}
              className="shrink-0 rounded-lg bg-[rgb(var(--primary))] px-4 py-2 text-sm font-medium text-[rgb(var(--bg))] hover:opacity-90 disabled:opacity-50"
            >
              {sending ? "…" : t("send")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">{t("messages")}</h1>
      {conversations.length === 0 ? (
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          {t("noMessages")}
        </p>
      ) : (
        <ul className="space-y-2">
          {conversations.map((c) => (
            <li key={c.id}>
              <Link
                href={`/shop/messages?id=${c.id}`}
                className="block rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))] px-4 py-3 hover:bg-[rgb(var(--border))]/10"
              >
                <span className="font-medium text-[rgb(var(--text))]">{c.other_name}</span>
                <span className="ml-2 text-sm text-[rgb(var(--muted))]">
                  {new Date(c.updated_at).toLocaleString()}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
