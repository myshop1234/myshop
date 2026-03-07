import { NextResponse } from "next/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Returns true if value is a non-empty string that matches UUID v4 format.
 */
export function isValidUUID(s: unknown): s is string {
  return typeof s === "string" && s.trim() !== "" && UUID_REGEX.test(s.trim());
}

/**
 * Returns true when DEBUG_API=1 (safe to include debug payload in API error responses).
 */
export function isDebug(): boolean {
  return process.env.DEBUG_API === "1";
}

/**
 * Returns a JSON error response. In production (DEBUG_API != 1), the response
 * only includes { error: message }. When DEBUG_API=1, also includes { debug }
 * when provided.
 */
export function jsonError(
  message: string,
  status: number,
  debug?: unknown
): NextResponse {
  const body: { error: string; debug?: unknown } = { error: message };
  if (isDebug() && debug !== undefined) {
    body.debug = debug;
  }
  return NextResponse.json(body, { status });
}

/**
 * Normalizes a Supabase/PostgREST error into a safe object for debug payloads.
 */
export function normalizeSupabaseError(err: unknown): {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
} {
  if (err === null || err === undefined) {
    return {};
  }
  const o = err as Record<string, unknown>;
  return {
    code: typeof o.code === "string" ? o.code : undefined,
    message: typeof o.message === "string" ? o.message : undefined,
    details: typeof o.details === "string" ? o.details : undefined,
    hint: typeof o.hint === "string" ? o.hint : undefined,
  };
}
