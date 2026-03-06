import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isValidUUID(s: unknown): s is string {
  return typeof s === "string" && UUID_REGEX.test(s.trim());
}

export async function POST(request: Request) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) return jsonError("Unauthorized", 401);

    const token = getAccessTokenFromRequest(request);
    if (!token) return jsonError("Unauthorized", 401);

    const supabase = createSupabaseServerClient(token);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return jsonError("Forbidden", 403, profileError ? normalizeSupabaseError(profileError) : undefined);
    }
    const role = profile.role as string;
    if (role !== "merchant" && role !== "admin") {
      return jsonError("Forbidden", 403);
    }

    const body = (await request.json().catch(() => ({}))) as {
      storeId?: unknown;
      name?: unknown;
      slug?: unknown;
      description?: unknown;
    };

    const storeId = body.storeId;
    if (!isValidUUID(storeId)) {
      return jsonError("storeId is required and must be a valid UUID", 400);
    }

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id, owner_id, status, name, slug, description")
      .eq("id", (storeId as string).trim())
      .maybeSingle();

    if (storeError) {
      return jsonError("Failed to fetch store", 500, normalizeSupabaseError(storeError));
    }
    if (!store) {
      return jsonError("Store not found", 404);
    }
    if (store.owner_id !== user.id) {
      return jsonError("Forbidden", 403);
    }
    if ((store.status as string) !== "rejected") {
      return jsonError("Store is not rejected; only rejected stores can be resubmitted", 400);
    }

    const updates: { name?: string; slug?: string; description?: string | null; status: string } = {
      status: "pending",
    };

    if (body.name !== undefined) {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (!name) return jsonError("name must be non-empty when provided", 400);
      updates.name = name;
    } else {
      updates.name = store.name as string;
    }

    if (body.slug !== undefined) {
      const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
      if (!slug) return jsonError("slug must be non-empty when provided", 400);
      if (!SLUG_REGEX.test(slug)) {
        return jsonError("slug must be lowercase letters, numbers, and hyphens only", 400);
      }
      const { data: existing } = await supabase
        .from("stores")
        .select("id")
        .eq("slug", slug)
        .neq("id", (storeId as string).trim())
        .maybeSingle();
      if (existing) {
        return jsonError("This store slug is already taken", 400);
      }
      updates.slug = slug;
    } else {
      updates.slug = store.slug as string;
    }

    if (body.description !== undefined) {
      updates.description = body.description === null || body.description === "" ? null : String(body.description).trim();
    } else {
      updates.description = store.description as string | null;
    }

    const { error: updateError } = await supabase
      .from("stores")
      .update(updates)
      .eq("id", (storeId as string).trim());

    if (updateError) {
      return jsonError("Failed to resubmit store", 500, normalizeSupabaseError(updateError));
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to resubmit store", 500, debug);
  }
}
