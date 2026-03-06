import { jsonError, normalizeSupabaseError } from "@/lib/api-errors";
import { NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  getAccessTokenFromRequest,
  getSupabaseUser,
} from "@/lib/supabase-server";

type ProductRow = {
  id: string;
  store_id: string;
  name: string;
  price: number;
  currency: string;
  is_active: boolean;
  product_type: string;
  is_unlimited: boolean;
  stock: number | null;
  created_at: string;
};

function validatePatchBody(body: Record<string, unknown>): { error?: string; payload?: Record<string, unknown> } {
  const payload: Record<string, unknown> = {};

  if (body.name !== undefined) {
    const name = body.name;
    if (typeof name !== "string" || !name.trim()) {
      return { error: "name must be a non-empty string" };
    }
    payload.name = name.trim();
  }
  if (body.description !== undefined) {
    payload.description = body.description === null || body.description === "" ? null : String(body.description);
  }
  if (body.price !== undefined) {
    const price = Number(body.price);
    if (Number.isNaN(price) || price < 0) {
      return { error: "price must be a non-negative number" };
    }
    payload.price = price;
  }
  if (body.currency !== undefined) {
    const currency = body.currency;
    if (typeof currency !== "string" || !currency.trim()) {
      return { error: "currency is required" };
    }
    payload.currency = currency.trim();
  }
  if (body.product_type !== undefined) {
    if (body.product_type !== "physical" && body.product_type !== "digital") {
      return { error: "product_type must be 'physical' or 'digital'" };
    }
    payload.product_type = body.product_type;
  }
  if (body.is_unlimited !== undefined) {
    payload.is_unlimited = body.is_unlimited === true;
  }
  if (body.stock !== undefined) {
    payload.stock = body.stock === null ? null : Number(body.stock);
    if (payload.stock !== null && (Number.isNaN(payload.stock as number) || (payload.stock as number) < 0)) {
      return { error: "stock must be null or a non-negative number" };
    }
  }
  if (body.is_active !== undefined) {
    payload.is_active = body.is_active === true;
  }

  const product_type = (payload.product_type ?? body.product_type) as string | undefined;
  const is_unlimited = payload.is_unlimited !== undefined ? payload.is_unlimited : body.is_unlimited;
  const stock = payload.stock !== undefined ? payload.stock : body.stock;

  if (product_type === "physical" || is_unlimited !== undefined || stock !== undefined) {
    const effectiveType = product_type ?? "digital";
    const effectiveUnlimited = is_unlimited === true;
    const effectiveStock = stock === undefined ? undefined : stock === null ? null : Number(stock);

    if (effectiveType === "physical") {
      if (effectiveUnlimited) {
        return { error: "physical products must have is_unlimited false" };
      }
      if (effectiveStock !== undefined) {
        if (effectiveStock === null || Number.isNaN(effectiveStock) || effectiveStock <= 0) {
          return { error: "physical products must have stock > 0" };
        }
      }
    }
    if (effectiveUnlimited && effectiveStock !== undefined && effectiveStock !== null) {
      return { error: "when is_unlimited is true, stock must be null" };
    }
    if (!effectiveUnlimited && effectiveStock !== undefined && effectiveStock !== null) {
      if (Number.isNaN(effectiveStock) || effectiveStock < 0) {
        return { error: "when is_unlimited is false, stock must be >= 0" };
      }
    }
  }

  return Object.keys(payload).length ? { payload } : { error: "No valid fields to update" };
}

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!id) return jsonError("Product id is required", 400);

    const user = await getSupabaseUser(request);
    const token = getAccessTokenFromRequest(request);
    if (!user) return jsonError("Unauthorized", 401);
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

    const { data: stores } = await supabase.from("stores").select("id").eq("owner_id", user.id);
    const storeIds = (stores ?? []).map((s) => s.id);
    if (!storeIds.length) return jsonError("Store not found", 404);

    const { data: existing, error: fetchError } = await supabase
      .from("products")
      .select("id, store_id")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      return jsonError("Failed to fetch product", 500, normalizeSupabaseError(fetchError));
    }
    if (!existing || !storeIds.includes(existing.store_id)) {
      return jsonError("Product not found", 404);
    }

    const { data: storeRow } = await supabase
      .from("stores")
      .select("status")
      .eq("id", existing.store_id)
      .maybeSingle();
    const storeStatus = (storeRow as { status?: string } | null)?.status ?? "pending";
    const storeApproved = storeStatus === "approved";

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonError("Invalid JSON body", 400);
    }

    const validation = validatePatchBody(body);
    if (validation.error) return jsonError(validation.error, 400);
    if (!validation.payload) return jsonError("No valid fields to update", 400);

    const wantsActive = body.is_active === true;
    if (!storeApproved && wantsActive) {
      return jsonError("Store not approved. Cannot publish products.", 400);
    }
    const payload = { ...validation.payload };
    if (!storeApproved && payload.is_active !== undefined) {
      payload.is_active = false;
    }

    const { data: updated, error: updateError } = await supabase
      .from("products")
      .update(payload)
      .eq("id", id)
      .select("id, store_id, name, price, currency, is_active, product_type, is_unlimited, stock, created_at")
      .single();

    if (updateError) {
      return jsonError("Failed to update product", 500, normalizeSupabaseError(updateError));
    }

    return NextResponse.json({
      product: {
        id: updated.id,
        store_id: updated.store_id,
        name: updated.name,
        price: Number(updated.price),
        currency: updated.currency ?? "USD",
        is_active: Boolean(updated.is_active),
        product_type: updated.product_type ?? "digital",
        is_unlimited: Boolean(updated.is_unlimited),
        stock: (updated as ProductRow).stock == null ? null : Number((updated as ProductRow).stock),
        created_at: updated.created_at,
      },
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to update product", 500, debug);
  }
}
