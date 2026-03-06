import { jsonError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import { getSupabaseUser } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const user = await getSupabaseUser(request);
  if (!user) {
    return jsonError("Unauthorized", 401);
  }
  return NextResponse.json({
    id: user.id,
    email: user.email ?? undefined,
  });
}
