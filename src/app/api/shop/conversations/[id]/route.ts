import { jsonError, isValidUUID, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

type Params = { params: Promise<{ id: string }> };

/** GET — conversation + messages. Participant only. */
export async function GET(request: Request, { params }: Params) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) return jsonError("Unauthorized", 401);

    const { id } = await params;
    if (!isValidUUID(id)) return jsonError("Invalid conversation ID", 400);

    const token = getAccessTokenFromRequest(request);
    if (!token) return jsonError("Unauthorized", 401);

    const supabase = createSupabaseServerClient(token);
    const { data: conv, error: convErr } = await supabase
      .from("conversations")
      .select("id, buyer_id, seller_id, product_id, created_at, updated_at")
      .eq("id", id)
      .single();

    if (convErr || !conv) return jsonError("Conversation not found", 404, convErr ? normalizeSupabaseError(convErr) : undefined);
    if (conv.buyer_id !== user.id && conv.seller_id !== user.id) return jsonError("Forbidden", 403);

    const otherId = conv.buyer_id === user.id ? conv.seller_id : conv.buyer_id;
    const { data: otherProfile } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("id", otherId)
      .single();
    const otherParty = otherProfile ? { id: otherProfile.id, full_name: otherProfile.full_name ?? "—" } : null;

    const { data: messages, error: msgErr } = await supabase
      .from("conversation_messages")
      .select("id, sender_id, body, created_at")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true });

    if (msgErr) return jsonError("Failed to load messages", 500, normalizeSupabaseError(msgErr));

    return NextResponse.json({
      conversation: conv,
      current_user_id: user.id,
      other_party: otherParty,
      messages: messages ?? [],
    });
  } catch (err) {
    const debug = err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed", 500, debug);
  }
}
