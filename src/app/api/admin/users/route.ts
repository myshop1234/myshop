import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import {
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

function escapeIlike(term: string): string {
  return term.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

export async function GET(request: Request) {
  try {
    const user = await getSupabaseUser(request);
    if (!user) return jsonError("Unauthorized", 401);

    const token = getAccessTokenFromRequest(request);
    if (!token) return jsonError("Unauthorized", 401);

    const { createSupabaseServerClient } = await import("@/lib/supabase-server");
    const supabaseAuth = createSupabaseServerClient(token);

    const { data: profile, error: profileError } = await supabaseAuth
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return jsonError("Forbidden", 403, profileError ? normalizeSupabaseError(profileError) : undefined);
    }
    if ((profile.role as string) !== "admin") {
      return jsonError("Forbidden", 403);
    }

    const adminClient = createSupabaseAdmin();

    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim();
    const roleParam = (url.searchParams.get("role") ?? "all").toLowerCase();

    let profilesQuery = adminClient
      .from("profiles")
      .select("id, full_name, role, created_at")
      .order("created_at", { ascending: false })
      .limit(100);

    if (q) {
      const pattern = `%${escapeIlike(q)}%`;
      profilesQuery = profilesQuery.or(`full_name.ilike.${pattern},id.ilike.${pattern}`);
    }
    if (roleParam && roleParam !== "all") {
      const validRoles = ["user", "merchant", "admin"];
      if (validRoles.includes(roleParam)) {
        profilesQuery = profilesQuery.eq("role", roleParam);
      }
    }

    const { data: profileRows, error: profilesError } = await profilesQuery;

    if (profilesError) {
      return jsonError("Failed to fetch users", 500, normalizeSupabaseError(profilesError));
    }

    const profiles = profileRows ?? [];
    const profileIds = profiles.map((p) => p.id);

    if (profileIds.length === 0) {
      return NextResponse.json({ users: [], user_count: 0 });
    }

    const { data: storeRows, error: storesError } = await adminClient
      .from("stores")
      .select("id, owner_id")
      .in("owner_id", profileIds);

    if (storesError) {
      return jsonError("Failed to fetch stores", 500, normalizeSupabaseError(storesError));
    }

    const stores = storeRows ?? [];
    const storesByOwner = new Map<string, number>();
    for (const id of profileIds) {
      storesByOwner.set(id, 0);
    }
    for (const s of stores) {
      const cur = storesByOwner.get(s.owner_id);
      if (cur !== undefined) storesByOwner.set(s.owner_id, cur + 1);
    }

    const storeIds = stores.map((s) => s.id);
    const storeIdToOwner = new Map(stores.map((s) => [s.id, s.owner_id]));

    let ordersByOwner = new Map<string, number>();
    if (storeIds.length > 0) {
      const { data: orderRows, error: ordersError } = await adminClient
        .from("orders")
        .select("store_id")
        .in("store_id", storeIds);

      if (!ordersError && orderRows) {
        for (const id of profileIds) {
          ordersByOwner.set(id, 0);
        }
        for (const row of orderRows) {
          const storeId = (row as { store_id: string }).store_id;
          const ownerId = storeIdToOwner.get(storeId);
          if (ownerId != null) {
            ordersByOwner.set(ownerId, (ordersByOwner.get(ownerId) ?? 0) + 1);
          }
        }
      }
    }

    const result = profiles.map((p) => ({
      id: p.id,
      full_name: (p as { full_name?: string | null }).full_name ?? null,
      role: p.role,
      created_at: p.created_at,
      stores_count: storesByOwner.get(p.id) ?? 0,
      orders_count: ordersByOwner.get(p.id) ?? 0,
    }));

    return NextResponse.json({ user_count: result.length, users: result });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch users", 500, debug);
  }
}
