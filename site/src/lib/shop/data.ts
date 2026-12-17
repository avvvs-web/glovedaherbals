import "server-only";

/**
 * Shop data, read from the Shopify store's public catalogue endpoints (products.json, collections.json).
 * Shopify stays the source of truth: prices, stock, titles, images and descriptions are never hardcoded.
 * This adapter needs no token. When a Storefront API token is supplied it can be swapped for GraphQL
 * queries behind the same functions (see lib/shopify.ts).
 */
const STORE = (process.env.SHOPIFY_PUBLIC_STORE_URL ?? "https://glovedaherbals.com").replace(/\/$/, "");
/** The store sells in Indian rupees (prices on the live storefront are shown as "Rs."). */
const CURRENCY = process.env.SHOPIFY_CURRENCY ?? "INR";

export type ShopImage = { src: string; width: number; height: number };
export type ShopVariant = { id: number; title: string; price: number; compareAtPrice: number | null; available: boolean };
export type ShopProduct = {
  id: number;
  handle: string;
  title: string;
  /** Plain-text paragraphs from the store's product description. */
  description: string[];
  /** The store's description as Shopify formats it (headings, bold, lists, links), made safe to render. */
  html: string;
  tags: string[];
  images: ShopImage[];
  variants: ShopVariant[];
  available: boolean;
  price: number;
};
export type ShopCollection = { handle: string; title: string; count: number; image?: string };

type RawProduct = {
  id: number;
  title: string;
  handle: string;
  body_html: string | null;
  tags: string[];
  variants: { id: number; title: string; price: string; compare_at_price: string | null; available: boolean }[];
  images: { src: string; width: number; height: number }[];
};

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&amp;/g, "&"); // the store double-encodes some ampersands ("Glow &amp;amp; Repair")

/** Product descriptions arrive as HTML; only their text is used, split into paragraphs. */
function paragraphs(html: string | null): string[] {
  if (!html) return [];
  return decode(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
      .replace(/<\/(p|div|h[1-6]|li|ul|ol|tr)>|<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .split("\n")
    // The store's HTML sometimes runs two sentences together ("Ayurveda.Gloveda"); restore the space.
    .map((l) => l.replace(/\s+/g, " ").replace(/([a-z])\.([A-Z])/g, "$1. $2").trim())
    .filter(Boolean);
}

/**
 * The client's approved copy deck (2026-11-26) rewrites a few paragraphs of the Shopify descriptions.
 * Each rule replaces one paragraph, found by its opening words, and applies only while Shopify still
 * has the old wording: once the description is updated in Shopify, the rule simply stops matching.
 */
const APPROVED: Record<string, { from: RegExp; to: string | string[] }[]> = {
  "gloveda-face-wash": [
    {
      from: /^Designed for care, not correction/,
      to: "A gentle yet thorough cleanse that removes impurities while respecting your skin's natural moisture barrier, keeping it fresh, balanced and comfortable for everyday use.",
    },
  ],
  "gloveda-shampoo": [
    {
      from: /^Formulated for care, not correction/,
      to: "Healthy hair starts with gentle care. This shampoo supports long-term hair health while maintaining softness, strength and natural shine from root to tip.",
    },
  ],
  "gloveda-conditioner": [
    {
      from: /^Gloveda Conditioner is the final step in your hair care ritual/,
      // Shopify has only this paragraph; the approved copy adds what it helps with, how to use it and a closing line.
      to: [
        "Gloveda Conditioner is the final step in your hair care ritual—crafted to protect, nourish, and seal moisture without weighing your hair down. Made for smooth, silky hair, not heavy, coated finishes, it tames frizz and softens every strand with each wash. Thoughtfully formulated to smoothen frizz, soften strands, and leave your hair with a naturally silky finish.",
        "Why you'll love it:",
        "Reduced frizz",
        "Softening strands",
        "A silky, smooth finish",
        "Healthier looking hair",
        "How to use:",
        "After shampooing, gently squeeze out excess water.",
        "Apply to the mid-lengths and ends of your hair.",
        "Leave on for 2 to 3 minutes.",
        "Rinse thoroughly.",
        "Use 2–3 times a week for best results.",
        "Intentional care, refined over generations — made for lifelong hair wellness.",
      ],
    },
  ],
};
const approved = (handle: string, paras: string[]) => {
  const rules = APPROVED[handle];
  return rules ? paras.flatMap((t) => rules.find((r) => r.from.test(t))?.to ?? t) : paras;
};

/**
 * The approved copy rules, applied to the description's HTML: the paragraph (or heading or list item)
 * whose text opens with the old wording is replaced, and everything else keeps Shopify's formatting.
 * A rule with several lines is laid out the way the store writes them: a line ending in a colon is a
 * bold label, and the short lines after it are a list.
 */
const escapeHtml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function linesToHtml(to: string | string[]): string {
  if (typeof to === "string") return `<p>${escapeHtml(to)}</p>`;
  const out: string[] = [];
  let list: string[] = [];
  let ordered = false;
  const flush = () => {
    if (list.length) out.push(`<${ordered ? "ol" : "ul"}>${list.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</${ordered ? "ol" : "ul"}>`);
    list = [];
  };
  let inList = false;
  for (const line of to) {
    if (/:$/.test(line)) {
      flush();
      out.push(`<p><strong>${escapeHtml(line)}</strong></p>`);
      inList = true;
      ordered = /how to use|directions/i.test(line);
    } else if (inList && line.length <= 80) list.push(line);
    else {
      flush();
      inList = false;
      out.push(`<p>${escapeHtml(line)}</p>`);
    }
  }
  flush();
  return out.join("");
}
function approvedHtml(handle: string, html: string): string {
  const rules = APPROVED[handle];
  if (!rules) return html;
  return html.replace(/<(p|h[1-6]|li)\b[^>]*>([\s\S]*?)<\/\1>/g, (block, _tag, inner: string) => {
    const text = decode(inner.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
    const rule = rules.find((r) => r.from.test(text));
    return rule ? linesToHtml(rule.to) : block;
  });
}

/**
 * Shopify's description HTML, kept as the store formatted it but safe to put on the page. Only
 * formatting tags pass (paragraphs, headings, bold, italics, underline, lists, links, quotes, rules,
 * tables, images); every other tag is dropped and its text kept. Attributes are dropped except a link's
 * href (web, mail, phone or on-site only), an image's https source and alt text, table spans, and a
 * text alignment. Scripts, styles, frames and forms go with their contents, and empty paragraphs at
 * the start and end (the editor leaves them) are trimmed.
 */
const ALLOWED = new Set(["p", "br", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "u", "s", "sub", "sup", "ul", "ol", "li", "a", "blockquote", "hr", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "img", "span"]);
const VOID = new Set(["br", "hr", "img"]);
const attr = (attrs: string, name: string) => {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i").exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3] ?? "") : null;
};
const quote = (v: string) => v.replace(/"/g, "&quot;").replace(/</g, "&lt;");
export function safeHtml(html: string | null): string {
  if (!html) return "";
  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed|form|template|svg|math|noscript|textarea|select|button|video|audio)\b[\s\S]*?<\/\1\s*>/gi, "");
  const out = stripped
    .split(/(<[^<>]*>)/)
    .map((part) => {
      const tag = /^<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>$/.exec(part);
      if (!tag) return part.startsWith("<") && part.endsWith(">") ? "" : part.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const [, close, raw, attrs] = tag;
      const name = raw.toLowerCase();
      const keep = name === "b" ? "strong" : name === "i" ? "em" : name;
      if (!ALLOWED.has(name)) return "";
      if (close) return VOID.has(keep) ? "" : `</${keep}>`;
      const kept: string[] = [];
      if (keep === "a") {
        const href = attr(attrs, "href")?.trim();
        if (href && /^(https?:|mailto:|tel:|\/(?!\/)|#)/i.test(href)) {
          kept.push(`href="${quote(href)}"`);
          if (/^https?:/i.test(href)) kept.push('rel="noopener"');
        }
      }
      if (keep === "img") {
        let src = attr(attrs, "src")?.trim() ?? "";
        if (src.startsWith("//")) src = `https:${src}`;
        if (!/^https:\/\//i.test(src)) return "";
        kept.push(`src="${quote(src)}"`, `alt="${quote(attr(attrs, "alt") ?? "")}"`, 'loading="lazy"');
      }
      if (keep === "td" || keep === "th")
        for (const n of ["colspan", "rowspan"]) {
          const v = attr(attrs, n);
          if (v && /^\d{1,2}$/.test(v)) kept.push(`${n}="${v}"`);
        }
      const align = /text-align\s*:\s*(left|right|center|justify)/i.exec(attr(attrs, "style") ?? "");
      if (align && /^(p|h[1-6]|li|td|th)$/.test(keep)) kept.push(`style="text-align:${align[1].toLowerCase()}"`);
      return `<${keep}${kept.length ? ` ${kept.join(" ")}` : ""}>`;
    })
    .join("");
  const empty = /<p>(?:\s|&nbsp;|<br>)*<\/p>/;
  return out
    .replace(new RegExp(`^(?:\\s*${empty.source})+`), "")
    .replace(new RegExp(`(?:${empty.source}\\s*)+$`), "")
    .replace(/<span>([\s\S]*?)<\/span>/g, "$1")
    .trim();
}

const toProduct = (p: RawProduct): ShopProduct => {
  const variants = p.variants.map((v) => ({
    id: v.id,
    title: v.title,
    price: Number(v.price),
    compareAtPrice: v.compare_at_price ? Number(v.compare_at_price) : null,
    available: v.available,
  }));
  return {
    id: p.id,
    handle: p.handle,
    title: p.title,
    description: approved(p.handle, paragraphs(p.body_html)),
    html: approvedHtml(p.handle, safeHtml(p.body_html)),
    tags: p.tags.map(decode),
    images: p.images.map((i) => ({ src: i.src, width: i.width, height: i.height })),
    variants,
    available: variants.some((v) => v.available),
    price: Math.min(...variants.map((v) => v.price)),
  };
};

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${STORE}${path}`, { headers: { Accept: "application/json" }, next: { revalidate: 300 } });
    if (!res.ok) throw new Error(`${res.status} for ${path}`);
    return (await res.json()) as T;
  } catch (err) {
    console.error("[shop] catalogue request failed:", err);
    return null;
  }
}

/**
 * Stock for each variant, from the Storefront API for buyers in India. products.json answers by where
 * the request comes from, and Shopify has told servers outside India (Vercel's build machines, for one)
 * that nothing is for sale (2026-12-08: the whole live shop showed "Sold out"). The Storefront API
 * names the country instead. Null when it is not configured or fails: products.json then decides.
 */
async function indiaStock(): Promise<Map<number, boolean> | null> {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
  const version = process.env.SHOPIFY_STOREFRONT_API_VERSION;
  if (!domain || !token || !version) return null;
  const query = `query Stock @inContext(country: IN) {
    products(first: 250) { nodes { variants(first: 100) { nodes { id availableForSale } } } }
  }`;
  try {
    const res = await fetch(`https://${domain}/api/${version}/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": token },
      body: JSON.stringify({ query }),
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error(`Storefront API ${res.status}`);
    const json = (await res.json()) as { data?: { products: { nodes: { variants: { nodes: { id: string; availableForSale: boolean }[] } }[] } } };
    if (!json.data) throw new Error("Storefront API returned no data");
    const stock = new Map<number, boolean>();
    for (const p of json.data.products.nodes)
      for (const v of p.variants.nodes) stock.set(Number(v.id.split("/").pop()), v.availableForSale);
    return stock;
  } catch (err) {
    console.error("[shop] stock lookup failed:", err);
    return null;
  }
}

/** Raw products with each variant's stock taken from indiaStock where it knows the variant. */
async function withStock(products: RawProduct[]): Promise<RawProduct[]> {
  const stock = await indiaStock();
  if (!stock) return products;
  return products.map((p) => ({ ...p, variants: p.variants.map((v) => ({ ...v, available: stock.get(v.id) ?? v.available })) }));
}

async function getRaw(path: string): Promise<RawProduct[] | null> {
  const data = await get<{ products: RawProduct[] }>(path);
  return data ? withStock(data.products) : null;
}

/** Every product, or null when the store cannot be reached (pages show an explicit error state). */
export async function getProducts(): Promise<ShopProduct[] | null> {
  const products = await getRaw("/products.json?limit=250");
  return products ? products.filter(listed).map(toProduct) : null;
}

/**
 * Gift wrapping (client, 2026-12-06: ₹30) is a product in Shopify with this handle, so that GoKwik's
 * checkout can charge for it. It is an add-on in the bag, never a product in its own right: it is left
 * out of every list, page, search and sitemap here.
 */
const GIFT_WRAP_HANDLE = "gift-wrapping";
const listed = (p: RawProduct) => p.handle !== GIFT_WRAP_HANDLE;

/** The gift wrapping add-on with its live price, or null when the store has none (the bag then offers none). */
export async function getGiftWrap(): Promise<ShopVariant | null> {
  const products = await getRaw("/products.json?limit=250");
  const raw = products?.find((p) => !listed(p));
  const v = raw ? toProduct(raw).variants[0] : undefined;
  return v && v.available ? v : null;
}

export async function getProduct(handle: string): Promise<ShopProduct | null | undefined> {
  const all = await getProducts();
  if (!all) return null; // store unreachable
  return all.find((p) => p.handle === handle); // undefined = no such product
}

export async function getCollections(): Promise<ShopCollection[] | null> {
  const data = await get<{ collections: { handle: string; title: string; products_count: number; image?: { src?: string } | null }[] }>("/collections.json?limit=250");
  return data ? data.collections.map((c) => ({ handle: c.handle, title: decode(c.title), count: c.products_count, image: RANGE_PHOTOS[c.handle] ?? c.image?.src ?? undefined })) : null;
}

/**
 * The photo for each range, chosen by the client on 2026-11-23: the three portraits from the live
 * store's home page (files on the store's own CDN). They take the place of the collection images.
 * If the team sets these as the collection images in Shopify, this list can go and the store alone
 * decides the photos again.
 */
const STORE_FILES = "https://cdn.shopify.com/s/files/1/0804/4308/0946/files";
const RANGE_PHOTOS: Record<string, string> = {
  "skin-care": `${STORE_FILES}/Warm_Portrait_with_Gentle_Smile.png?v=1793694352`,
  "hair-care": `${STORE_FILES}/Luminous_Wavy-Haired_Portrait.png?v=1793694684`,
  "body-care": `${STORE_FILES}/Dewy_Skincare_Glow_in_Soft_Ligh_cropped.png?v=1793694714`,
};

/** Products in a collection, in the store's own order. "all" is the whole catalogue. */
export async function getCollectionProducts(handle: string): Promise<ShopProduct[] | null> {
  if (handle === "all") return getProducts();
  const products = await getRaw(`/collections/${encodeURIComponent(handle)}/products.json?limit=250`);
  return products ? products.filter(listed).map(toProduct) : null;
}

export const formatMoney = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: CURRENCY, maximumFractionDigits: amount % 1 === 0 ? 0 : 2 }).format(amount);

/**
 * Where checkout happens: the Shopify store's own address. The store takes payment through GoKwik only
 * (Shopify's own checkout has no payment provider, checked 2026-11-28), and GoKwik's checkout opens on
 * the store's pages, so the shop hands the bag over there (see app/shop/checkout/route.ts). If the
 * store's primary domain changes, set SHOPIFY_CHECKOUT_ORIGIN to it.
 */
export const CHECKOUT_ORIGIN = (process.env.SHOPIFY_CHECKOUT_ORIGIN ?? STORE).replace(/\/$/, "");

/**
 * The shop's hero banners. They belong to the store, not to this site: once the Storefront API token is
 * connected this function reads the banner entries the team manages in Shopify, so a change there shows
 * here without a deploy. Until then it returns the banners that are live on the store today (files on
 * the store's own CDN). All five are shown: the client approved the two with results wording
 * ("Visible result in 2 weeks", the before-and-after) on 2026-11-23. `hold` remains available for any
 * future banner that should wait for sign-off; held banners show only in development.
 */
export type ShopBanner = { id: string; alt: string; href: string; desktop: string; mobile: string; hold?: boolean };
const FILES = "https://cdn.shopify.com/s/files/1/0804/4308/0946/files";
const LIVE_BANNERS: ShopBanner[] = [
  { id: "hair", alt: "The best combo for your hair: Gloveda Hair Oil, Pure Nature Shampoo and Conditioner.", href: "/products/hair-care-combo", desktop: `${FILES}/Banner_02_copy_1_1.webp`, mobile: `${FILES}/Mobile_banner_1_copy_5.webp` },
  { id: "morning", alt: "Your complete morning reset: Gloveda Massage Oil, Face Wash and Moisturizer.", href: "/products/budget-combo", desktop: `${FILES}/Banner_03_copy.webp`, mobile: `${FILES}/Mobile_banner_3_copy_1.webp` },
  { id: "body", alt: "A three-step body ritual: Gloveda Shower Gel, Body Mask and Moisturizer.", href: "/collections/body-care", desktop: `${FILES}/Banner_04_copy.webp`, mobile: `${FILES}/Mobile_banner_4_copy_2_1.webp` },
  { id: "kumkumadi", alt: "Gloveda Kumkumadi Thailam.", href: "/products/gloveda-kumkumadi-thailam", desktop: `${FILES}/Banner_01_a_copy_1_1.webp`, mobile: `${FILES}/Mobile_banner_2_copy_4.webp` },
  { id: "massage-oil", alt: "Gloveda Massage Oil.", href: "/products/gloveda-massage-oil", desktop: `${FILES}/Banner_05_a_copy.webp`, mobile: `${FILES}/Mobile_banner_5_copy_1.webp` },
];
export async function getBanners(): Promise<ShopBanner[]> {
  return LIVE_BANNERS.filter((b) => !b.hold || process.env.NODE_ENV === "development");
}
