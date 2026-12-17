"use client";

import { useState } from "react";

/**
 * The product's description exactly as the store formats it in Shopify (headings, bold, lists, links),
 * from HTML already made safe on the server (safeHtml in lib/shop/data). A long description is held to
 * a few lines until the reader asks for the rest; all of it is in the page either way.
 */
export function Description({ html, long }: { html: string; long: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="gx-desc" data-clamped={long && !open ? "true" : undefined}>
      <div className="gx-desc__body" dangerouslySetInnerHTML={{ __html: html }} />
      {long ? (
        <button type="button" className="gx-pdp__more" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Read less" : "Read more"}
        </button>
      ) : null}
    </div>
  );
}
