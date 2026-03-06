import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import {
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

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

    const { data: profileRows, error: profilesError } = await adminClient
      .from("profiles")
      .select("id, full_name, role, created_at")
      .eq("role", "merchant")
      .order("created_at", { ascending: false })
      .limit(100);

    if (profilesError) {
      return jsonError("Failed to fetch merchants", 500, normalizeSupabaseError(profilesError));
    }

    const merchants = profileRows ?? [];

    if (merchants.length === 0) {
      return NextResponse.json({ merchants: [], merchant_count: 0 });
    }

    const merchantIds = merchants.map((p) => p.id);

    const { data: storeRows, error: storesError } = await adminClient
      .from("stores")
      .select("id, owner_id, status")
      .in("owner_id", merchantIds);

    if (storesError) {
      return jsonError("Failed to fetch stores", 500, normalizeSupabaseError(storesError));
    }

    const stores = storeRows ?? [];
    const storeIds = stores.map((s) => s.id);
    const storesByOwner = new Map<string, { total: number; approved: number }>();
    for (const id of merchantIds) {
      storesByOwner.set(id, { total: 0, approved: 0 });
    }
    for (const s of stores) {
      const cur = storesByOwner.get(s.owner_id);
      if (cur) {
        cur.total += 1;
        if (s.status === "approved") cur.approved += 1;
      }
    }

    let productCountByStore = new Map<string, number>();
    if (storeIds.length > 0) {
      const { data: productRows, error: productsError } = await adminClient
        .from("products")
        .select("store_id")
        .in("store_id", storeIds);

      if (!productsError && productRows) {
        for (const row of productRows) {
          const sid = (row as { store_id: string }).store_id;
          productCountByStore.set(sid, (productCountByStore.get(sid) ?? 0) + 1);
        }
      }
    }

    const storeIdToOwner = new Map(stores.map((s) => [s.id, s.owner_id]));
    const productsByOwner = new Map<string, number>();
    for (const id of merchantIds) {
      productsByOwner.set(id, 0);
    }
    for (const [storeId, count] of productCountByStore) {
      const ownerId = storeIdToOwner.get(storeId);
      if (ownerId != null) {
        productsByOwner.set(ownerId, (productsByOwner.get(ownerId) ?? 0) + count);
      }
    }

    const result = merchants.map((p) => {
      const storeCounts = storesByOwner.get(p.id) ?? { total: 0, approved: 0 };
      return {
        id: p.id,
        full_name: (p as { full_name?: string | null }).full_name ?? null,
        role: p.role,
        created_at: p.created_at,
        stores_count: storeCounts.total,
        approved_stores_count: storeCounts.approved,
        products_count: productsByOwner.get(p.id) ?? 0,
      };
    });

    return NextResponse.json({ merchant_count: result.length, merchants: result });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch merchants", 500, debug);
  }
}
