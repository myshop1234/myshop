import { Suspense } from "react";
import MessagesClient from "./MessagesClient";

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-10 text-[rgb(var(--muted))]">Loading…</div>}>
      <MessagesClient />
    </Suspense>
  );
}
