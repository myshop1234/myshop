import { jsonError, isValidUUID, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

type Params = { params: Promise<{ id: string }> };

/** POST body { body: string } — send message. Participant only. */
export async function POST(request: Request, { params }: Params) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) return jsonError("Unauthorized", 401);

    const { id: conversationId } = await params;
    if (!isValidUUID(conversationId)) return jsonError("Invalid conversation ID", 400);

    const body = await request.json().catch(() => ({}));
    const text = typeof body?.body === "string" ? body.body.trim() : "";
    if (!text) return jsonError("Message body is required", 400);

    const token = getAccessTokenFromRequest(request);
    if (!token) return jsonError("Unauthorized", 401);

    const supabase = createSupabaseServerClient(token);
    const { data: conv, error: convErr } = await supabase
      .from("conversations")
      .select("id, buyer_id, seller_id")
      .eq("id", conversationId)
      .single();

    if (convErr || !conv) return jsonError("Conversation not found", 404);
    if (conv.buyer_id !== user.id && conv.seller_id !== user.id) return jsonError("Forbidden", 403);

    const { data: msg, error: insertErr } = await supabase
      .from("conversation_messages")
      .insert({
        conversation_id: conversationId,
        sender_id: user.id,
        body: text,
      })
      .select("id, sender_id, body, created_at")
      .single();

    if (insertErr) return jsonError("Failed to send message", 500, normalizeSupabaseError(insertErr));

    await supabase
      .from("conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", conversationId);

    return NextResponse.json({ message: msg });
  } catch (err) {
    const debug = err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed", 500, debug);
  }
}
