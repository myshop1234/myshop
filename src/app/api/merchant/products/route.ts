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
  image_url?: string | null;
};

function ensureMerchant(
  user: { id: string } | null,
  token: string | null
): { error?: NextResponse; supabase?: ReturnType<typeof createSupabaseServerClient> } {
  if (!user) return { error: jsonError("Unauthorized", 401) };
  if (!token) return { error: jsonError("Unauthorized", 401) };
  const supabase = createSupabaseServerClient(token);
  return { supabase };
}

async function getMerchantStores(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  userId: string
): Promise<{ error?: NextResponse; storeIds?: string[] }> {
  const { data: stores, error: storesError } = await supabase
    .from("stores")
    .select("id")
    .eq("owner_id", userId);
  if (storesError) {
    return {
      error: jsonError("Failed to fetch stores", 500, normalizeSupabaseError(storesError)),
    };
  }
  const storeIds = (stores ?? []).map((s) => s.id);
  return { storeIds };
}

async function getStoreStatus(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  storeId: string
): Promise<{ error?: NextResponse; status?: string }> {
  const { data: store, error } = await supabase
    .from("stores")
    .select("status")
    .eq("id", storeId)
    .maybeSingle();
  if (error) {
    return { error: jsonError("Failed to fetch store", 500, normalizeSupabaseError(error)) };
  }
  const status = (store as { status?: string } | null)?.status ?? "pending";
  return { status };
}

function validateProductBody(body: {
  storeId?: unknown;
  name?: unknown;
  description?: unknown;
  price?: unknown;
  currency?: unknown;
  product_type?: unknown;
  is_unlimited?: unknown;
  stock?: unknown;
}): { error?: string; payload?: Record<string, unknown> } {
  const storeId = body.storeId;
  if (typeof storeId !== "string" || !storeId.trim()) {
    return { error: "storeId is required" };
  }
  const name = body.name;
  if (typeof name !== "string" || !name.trim()) {
    return { error: "name is required" };
  }
  const price = Number(body.price);
  if (Number.isNaN(price) || price < 0) {
    return { error: "price must be a non-negative number" };
  }
  const currency = body.currency;
  if (typeof currency !== "string" || !currency.trim()) {
    return { error: "currency is required" };
  }
  const product_type = body.product_type;
  if (product_type !== "physical" && product_type !== "digital") {
    return { error: "product_type must be 'physical' or 'digital'" };
  }
  const is_unlimited = body.is_unlimited === true;
  const rawStock = body.stock;

  if (product_type === "physical") {
    if (is_unlimited) {
      return { error: "physical products must have is_unlimited false" };
    }
    const stock = rawStock === undefined || rawStock === null ? undefined : Number(rawStock);
    if (stock === undefined || Number.isNaN(stock) || stock <= 0) {
      return { error: "physical products must have stock > 0" };
    }
  }

  if (is_unlimited) {
    if (rawStock !== undefined && rawStock !== null) {
      return { error: "when is_unlimited is true, stock must be null" };
    }
  } else {
    const stock = rawStock === undefined || rawStock === null ? 0 : Number(rawStock);
    if (Number.isNaN(stock) || stock < 0) {
      return { error: "when is_unlimited is false, stock must be >= 0" };
    }
  }

  const description =
    body.description === undefined || body.description === null
      ? null
      : typeof body.description === "string"
        ? body.description
        : String(body.description);

  const stockValue = is_unlimited ? null : Number(rawStock ?? 0);

  return {
    payload: {
      store_id: storeId,
      name: name.trim(),
      description: description || null,
      price,
      currency: currency.trim(),
      product_type,
      is_unlimited,
      stock: stockValue,
    },
  };
}

export async function GET(request: Request) {
  try {
    const user = await getSupabaseUser(request);
    const token = getAccessTokenFromRequest(request);
    const { error: authError, supabase } = ensureMerchant(user, token);
    if (authError) return authError;
    if (!user || !supabase) return jsonError("Unauthorized", 401);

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

    const { error: storesErr, storeIds } = await getMerchantStores(supabase, user.id);
    if (storesErr) return storesErr;
    if (!storeIds?.length) {
      return NextResponse.json({ products: [] });
    }

    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id, store_id, name, price, currency, is_active, product_type, is_unlimited, stock, created_at, image_url")
      .in("store_id", storeIds)
      .order("created_at", { ascending: false });

    if (productsError) {
      return jsonError("Failed to fetch products", 500, normalizeSupabaseError(productsError));
    }

    const list = (products ?? []).map((p) => ({
      id: p.id,
      store_id: p.store_id,
      name: p.name,
      price: Number(p.price),
      currency: p.currency ?? "USD",
      is_active: Boolean(p.is_active),
      product_type: p.product_type ?? "digital",
      is_unlimited: Boolean(p.is_unlimited),
      stock: (p as ProductRow).stock == null ? null : Number((p as ProductRow).stock),
      created_at: p.created_at,
      image_url: (p as ProductRow & { image_url?: string | null }).image_url ?? null,
    }));

    return NextResponse.json({ products: list });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to fetch products", 500, debug);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSupabaseUser(request);
    const token = getAccessTokenFromRequest(request);
    const { error: authError, supabase } = ensureMerchant(user, token);
    if (authError) return authError;
    if (!user || !supabase) return jsonError("Unauthorized", 401);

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

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonError("Invalid JSON body", 400);
    }

    const validation = validateProductBody(body);
    if (validation.error) {
      return jsonError(validation.error, 400);
    }
    if (!validation.payload) return jsonError("Invalid payload", 400);

    const { storeIds } = await getMerchantStores(supabase, user.id);
    if (!storeIds?.length || !storeIds.includes(validation.payload.store_id as string)) {
      return jsonError("Store not found or access denied", 404);
    }

    const storeId = validation.payload.store_id as string;
    const { error: storeErr, status: storeStatus } = await getStoreStatus(supabase, storeId);
    if (storeErr) return storeErr;
    const storeApproved = storeStatus === "approved";
    const wantsActive = body.is_active === true;
    if (!storeApproved && wantsActive) {
      return jsonError("Store not approved. Cannot publish products.", 400);
    }
    const is_active = storeApproved ? wantsActive : false;

    const { data: inserted, error: insertError } = await supabase
      .from("products")
      .insert({ ...validation.payload, is_active })
      .select("id, store_id, name, price, currency, is_active, product_type, is_unlimited, stock, created_at")
      .single();

    if (insertError) {
      return jsonError("Failed to create product", 500, normalizeSupabaseError(insertError));
    }

    return NextResponse.json({
      product: {
        id: inserted.id,
        store_id: inserted.store_id,
        name: inserted.name,
        price: Number(inserted.price),
        currency: inserted.currency ?? "USD",
        is_active: Boolean(inserted.is_active),
        product_type: inserted.product_type ?? "digital",
        is_unlimited: Boolean(inserted.is_unlimited),
        stock: (inserted as ProductRow).stock == null ? null : Number((inserted as ProductRow).stock),
        created_at: inserted.created_at,
      },
    });
  } catch (err) {
    const debug =
      err instanceof Error ? { message: err.message, stack: err.stack } : String(err);
    return jsonError("Failed to create product", 500, debug);
  }
}
