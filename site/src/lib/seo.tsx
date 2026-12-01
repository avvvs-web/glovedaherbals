import { COMPANY } from "@/content/policies";
import { BRAND, SHOP_BASE, shopUrl, social } from "@/lib/site";

/**
 * Structured data (JSON-LD) for search engines and AI answer engines. Only verified values: the brand,
 * its parent institution and founding year (approved claims, 2026-11-22), the published contact details,
 * and live catalogue data passed in by each page. No ratings, prices or claims are invented here.
 */

/** Absolute address: structured data must not use relative URLs. */
export const abs = (url: string) => (/^https?:\/\//.test(url) ? url : `${SHOP_BASE}${url.startsWith("/") ? "" : "/"}${url}`);

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/**
 * Shortens text for a meta description without cutting a word in half: it ends at the last full sentence
 * that fits, or failing that at the last whole word, followed by an ellipsis.
 */
export function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const head = t.slice(0, max);
  const sentence = head.match(/^.*[.!?](?=\s|$)/);
  if (sentence && sentence[0].length >= max * 0.6) return sentence[0];
  return `${head.slice(0, max - 1).replace(/[\s,;:–—-]+\S*$/, "")}…`;
}

/** The share image for pages without one of their own. A page that sets openGraph replaces the layout's, so it must list this again. */
export const DEFAULT_OG_IMAGE = { url: "/media/og-1200x630.jpg", width: 1200, height: 630, alt: "Gloveda Herbals products in a row at dusk." };

export const ORG_ID = `${SHOP_BASE}/#org`;

/** Organization + WebSite (with site search), on every page from the root layout. */
export function SiteJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: BRAND,
        alternateName: "Gloveda",
        url: `${SHOP_BASE}/`,
        logo: `${SHOP_BASE}/brand/logo-primary-on-light.png`,
        description: "Ayurvedic skincare and hair care formulated by Ayurvedic doctors and made in small batches, from Arya Vaidya Vilasini Vaidya Sala, established in 1921.",
        sameAs: social.map((s) => s.url),
        parentOrganization: { "@type": "Organization", name: COMPANY.name, foundingDate: "1921", address: { "@type": "PostalAddress", streetAddress: "Taluk Road, Puthiyara PO", addressLocality: "Kozhikode", addressRegion: "Kerala", postalCode: "673004", addressCountry: "IN" } },
        contactPoint: [{ "@type": "ContactPoint", contactType: "customer service", email: COMPANY.email, telephone: COMPANY.phone.replace(/\s/g, ""), areaServed: "IN", availableLanguage: ["en"] }],
      },
      {
        "@type": "WebSite",
        "@id": `${SHOP_BASE}/#website`,
        name: BRAND,
        url: `${SHOP_BASE}/`,
        inLanguage: "en-IN",
        publisher: { "@id": ORG_ID },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${abs(shopUrl("/search"))}?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
  return <JsonLd data={data} />;
}

/** A trail of [name, href] pairs, the last being the page itself. */
export const breadcrumbs = (trail: [string, string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(href) })),
});

/** An ordered list of pages (products in a collection, articles in the Journal). */
export const itemList = (name: string, items: { name: string; url: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name,
  numberOfItems: items.length,
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: abs(it.url) })),
});
