/**
 * Reverse geocoding for Iraq: get address description and match to governorate/district.
 * Uses OpenStreetMap Nominatim (1 req/sec, include User-Agent).
 */

export type ReverseGeocodeResult = {
  addressDescription: string;
  governorateId?: string;
  districtId?: string;
};

const USER_AGENT = "MyShopPOS/1.0 (Iraq shipping)";

/** Normalize string for matching: lowercase, trim, remove common suffixes */
function norm(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/\s*(governorate|محافظة|governorate)\s*/gi, "")
    .replace(/\s+/g, " ");
}

/** Nominatim state/county name -> governorate id (Iraq) */
const STATE_TO_GOVERNORATE: Record<string, string> = {
  anbar: "anbar",
  الأنبار: "anbar",
  babil: "babil",
  بابل: "babil",
  baghdad: "baghdad",
  بغداد: "baghdad",
  basra: "basra",
  البصرة: "basra",
  diyala: "diyala",
  ديالى: "diyala",
  karbala: "karbala",
  كربلاء: "karbala",
  dohuk: "dohuk",
  دهوك: "dohuk",
  kirkuk: "kirkuk",
  كركوك: "kirkuk",
  maysan: "maysan",
  ميسان: "maysan",
  muthanna: "muthanna",
  المثنى: "muthanna",
  erbil: "erbil",
  أربيل: "erbil",
  arbil: "erbil",
  najaf: "najaf",
  النجف: "najaf",
  nineveh: "nineveh",
  نينوى: "nineveh",
  mosul: "nineveh",
  الموصل: "nineveh",
  qadisiyyah: "qadisiyyah",
  القادسية: "qadisiyyah",
  qadisiya: "qadisiyyah",
  salahuddin: "salahuddin",
  "صلاح الدين": "salahuddin",
  sulaymaniyah: "sulaymaniyah",
  السليمانية: "sulaymaniyah",
  "dhi qar": "dhi-qar",
  "ذي قار": "dhi-qar",
  wasit: "wasit",
  واسط: "wasit",
  halabja: "halabja",
  حلبجة: "halabja",
};

/** Match state string to governorate id */
function matchGovernorate(stateRaw: string | undefined): string | undefined {
  if (!stateRaw || !stateRaw.trim()) return undefined;
  const n = norm(stateRaw);
  return STATE_TO_GOVERNORATE[n] ?? STATE_TO_GOVERNORATE[n.replace(/\s+/g, "")];
}

/** Match county/city to district within a governorate - we need governorate list */
function matchDistrict(
  countyRaw: string | undefined,
  governorateId: string | undefined,
  governorates: { id: string; nameAr: string; districts: { id: string; nameAr: string }[] }[]
): string | undefined {
  if (!countyRaw || !countyRaw.trim() || !governorateId) return undefined;
  const gov = governorates.find((g) => g.id === governorateId);
  if (!gov) return undefined;
  const n = norm(countyRaw);
  for (const d of gov.districts) {
    const dn = norm(d.nameAr);
    if (dn === n || dn.includes(n) || n.includes(dn)) return d.id;
  }
  return undefined;
}

export type ReverseGeocodeOptions = {
  /** Preferred language for address (Nominatim accept-language). Default "ar". */
  lang?: "ar" | "en";
};

/**
 * Reverse geocode (lat, lng) and return display address + governorate/district if in Iraq.
 * Supports Arabic and English via options.lang.
 */
export async function reverseGeocodeIraq(
  lat: number,
  lng: number,
  governorates: { id: string; nameAr: string; districts: { id: string; nameAr: string }[] }[],
  options: ReverseGeocodeOptions = {}
): Promise<ReverseGeocodeResult> {
  const lang = options.lang ?? "ar";
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("format", "json");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("accept-language", lang === "en" ? "en,ar" : "ar,en");
  url.searchParams.set("zoom", "18"); // most detailed: building/street level for closest meaningful place

  const res = await fetch(url.toString(), {
    headers: { "User-Agent": USER_AGENT },
  });
  if (!res.ok) {
    return { addressDescription: `${lat.toFixed(5)}, ${lng.toFixed(5)}` };
  }
  const data = (await res.json()) as {
    display_name?: string;
    address?: {
      state?: string;
      county?: string;
      city?: string;
      town?: string;
      village?: string;
      suburb?: string;
      neighbourhood?: string;
      quarter?: string;
      road?: string;
      street?: string;
      building?: string;
      house_number?: string;
    };
  };
  const addr = data.address ?? {};
  const state = addr.state ?? addr.county;
  const county = addr.county ?? addr.city ?? addr.town ?? addr.village ?? addr.suburb;
  const governorateId = matchGovernorate(state);
  const districtId = matchDistrict(county ?? state, governorateId, governorates);

  // Build "closest meaningful" description: most specific components first (أقرب نقطة دالة)
  const parts: string[] = [];
  const add = (v: string | undefined) => {
    if (v && v.trim()) parts.push(v.trim());
  };
  add(addr.road ?? addr.street);
  add(addr.building);
  add(addr.house_number);
  add(addr.neighbourhood ?? addr.quarter ?? addr.suburb);
  add(addr.village);
  add(addr.town);
  add(addr.city);
  add(addr.county);
  add(addr.state);
  const separator = lang === "en" ? ", " : "، ";
  const addressDescription =
    parts.length > 0 ? parts.join(separator) : data.display_name?.trim() ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

  return {
    addressDescription,
    governorateId,
    districtId,
  };
}
