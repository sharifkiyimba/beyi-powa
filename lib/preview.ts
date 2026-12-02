import { cacheLife } from "next/cache";

// Link previews (what WhatsApp shows when a phone or shop is shared).
// This runs on the server with only the public key, so it sees exactly what a
// logged-out visitor can see. The result is cached for a few minutes.

export type Preview = { title: string; description: string; image: string | null };

const NOT_FOUND: Preview = {
  title: "BEYI POWA - Kampala's Phone Marketplace",
  description: "Buy and sell genuine phones in Kampala. Verified sellers, honest conditions, direct chat.",
  image: null,
};

async function rest<T>(path: string): Promise<T | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function publicImage(path: string | undefined): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !path) return null;
  return `${url}/storage/v1/object/public/listing-media/${path.split("/").map(encodeURIComponent).join("/")}`;
}

const ugx = (n: number) => "UGX " + n.toLocaleString("en-UG");
const CONDITION: Record<string, string> = { new: "New", clean_piece: "Clean piece", has_issues: "Has issues" };

type ListingRow = {
  title: string;
  retail_price: number;
  condition: string;
  location: string | null;
  status: string;
  seller: { full_name: string | null; shop_name: string | null } | null;
  listing_media: { path: string; kind: string; position: number }[];
};

export async function listingPreview(id: string): Promise<Preview> {
  "use cache";
  cacheLife("minutes");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NOT_FOUND;
  const rows = await rest<ListingRow[]>(
    `listings?id=eq.${id}&select=title,retail_price,condition,location,status,seller:profiles!seller_id(full_name,shop_name),listing_media(path,kind,position)`
  );
  const l = rows?.[0];
  if (!l) return NOT_FOUND;
  const photo = [...l.listing_media].sort((a, b) => a.position - b.position).find((m) => m.kind === "image");
  const seller = l.seller?.shop_name?.trim() || l.seller?.full_name?.trim() || "a seller";
  const parts = [CONDITION[l.condition] ?? l.condition, l.location, `Sold by ${seller}`].filter(Boolean);
  return {
    title: `${l.title} - ${ugx(l.retail_price)}${l.status === "sold" ? " (SOLD)" : ""}`,
    description: parts.join(" | ") + ". On BEYI POWA, Kampala's phone marketplace.",
    image: publicImage(photo?.path),
  };
}

type SellerRow = { full_name: string | null; shop_name: string | null; location: string | null; role: string };

export async function sellerPreview(id: string): Promise<Preview> {
  "use cache";
  cacheLife("minutes");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NOT_FOUND;
  const rows = await rest<SellerRow[]>(`profiles?id=eq.${id}&select=full_name,shop_name,location,role`);
  const s = rows?.[0];
  if (!s) return NOT_FOUND;
  const name = s.shop_name?.trim() || s.full_name?.trim() || "Seller";
  const listings = await rest<{ listing_media: { path: string; kind: string; position: number }[] }[]>(
    `listings?seller_id=eq.${id}&status=eq.available&select=listing_media(path,kind,position)&order=created_at.desc&limit=1`
  );
  const photo = listings?.[0]?.listing_media?.sort((a, b) => a.position - b.position).find((m) => m.kind === "image");
  return {
    title: `${name} on BEYI POWA`,
    description: `Phones for sale${s.location ? ` in ${s.location}` : " in Kampala"}. See prices, conditions and reviews.`,
    image: publicImage(photo?.path),
  };
}
