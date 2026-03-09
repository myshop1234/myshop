import { jsonError, isValidUUID, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

/** GET ?seller_id=xxx&product_id=yyy — get or create conversation with seller (optional product). Returns { conversation, messages }. */
/** GET (no params) — list current user's conversations. */
export async function GET(request: Request) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) return jsonError("Unauthorized", 401);

    const token = getAccessTokenFromRequest(request);
    if (!token) return jsonError("Unauthorized", 401);

    const url = new URL(request.url);
    const sellerId = url.searchParams.get("seller_id") ?? url.searchParams.get("sellerId");
    const productId = url.searchParams.get("product_id") ?? url.searchParams.get("productId");

    const supabase = createSupabaseServerClient(token);

    if (sellerId && isValidUUID(sellerId)) {
      const productIdValid = productId && isValidUUID(productId) ? productId : null;
      const { data: existing } = await supabase
        .from("conversations")
        .select("id")
        .eq("buyer_id", user.id)
        .eq("seller_id", sellerId)
        .is("product_id", productIdValid)
        .maybeSingle();

      let convId: string;
      if (existing?.id) {
        convId = existing.id;
      } else {
        const { data: inserted, error: insertErr } = await supabase
          .from("conversations")
          .insert({
            buyer_id: user.id,
            seller_id: sellerId,
            product_id: productIdValid,
            updated_at: new Date().toISOString(),
          })
          .select("id")
          .single();
        if (insertErr) {
          if ((insertErr as { code?: string }).code === "23505") {
            const { data: again } = await supabase
              .from("conversations")
              .select("id")
              .eq("buyer_id", user.id)
              .eq("seller_id", sellerId)
              .is("product_id", productIdValid)
              .maybeSingle();
            convId = again!.id;
          } else {
            return jsonError("Failed to create conversation", 500, normalizeSupabaseError(insertErr));
          }
        } else {
          convId = inserted!.id;
        }
      }

      const { data: messages, error: msgErr } = await supabase
        .from("conversation_messages")
        .select("id, sender_id, body, created_at")
        .eq("conversation_id", convId)
        .order("created_at", { ascending: true });
      if (msgErr) return jsonError("Failed to load messages", 500, normalizeSupabaseError(msgErr));

      const { data: conv } = await supabase
        .from("conversations")
        .select("id, buyer_id, seller_id, product_id, created_at, updated_at")
        .eq("id", convId)
        .single();

      const { data: sellerProfile } = await supabase
        .from("profiles")
        .select("id, full_name")
        .eq("id", sellerId)
        .single();
      const otherParty = sellerProfile ? { id: sellerProfile.id, full_name: sellerProfile.full_name ?? "—" } : null;

      return NextResponse.json({
        conversation: conv,
        current_user_id: user.id,
        other_party: otherParty,
        messages: messages ?? [],
      });
    }

    const { data: list, error: listErr } = await supabase
      .from("conversations")
      .select("id, buyer_id, seller_id, product_id, updated_at")
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
      .order("updated_at", { ascending: false });
    if (listErr) return jsonError("Failed to list conversations", 500, normalizeSupabaseError(listErr));

    const otherIds = [...new Set((list ?? []).map((c) => (c.buyer_id === user.id ? c.seller_id : c.buyer_id)))];
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", otherIds);
    const namesById = new Map((profiles ?? []).map((p) => [p.id, p.full_name ?? "—"]));

    const conversations = (list ?? []).map((c) => {
      const otherId = c.buyer_id === user.id ? c.seller_id : c.buyer_id;
      return {
        id: c.id,
        other_id: otherId,
        other_name: namesById.get(otherId) ?? "—",
        product_id: c.product_id,
        updated_at: c.updated_at,
      };
    });

    return NextResponse.json({ conversations });
  } catch (err) {
    const debug = err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed", 500, debug);
  }
}
