import { NextResponse } from "next/server";

/**
 * Returns Supabase URL and anon key from server env so the browser can create
 * a client without NEXT_PUBLIC_* vars. Anon key is safe to expose.
 */
export async function GET() {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return NextResponse.json(
      { error: "Supabase not configured on server" },
      { status: 503 }
    );
  }
  return NextResponse.json({ url, anonKey });
}
