"use client";

import { useState } from "react";
import type { Emphasis } from "@/lib/shop/data";
import { Rich } from "./Rich";

export type AboutParagraph = { text: string; heading?: boolean };

/**
 * The store's paragraphs (and its own subheadings), held to a few lines until the reader asks for the
 * rest. Closed, it shows what fits within the limit and clamps the paragraph that crosses it. Short text
 * is shown whole.
 */
export function ReadMore({ paragraphs, marks = [], limit = 340 }: { paragraphs: AboutParagraph[]; marks?: Emphasis[]; limit?: number }) {
  const [open, setOpen] = useState(false);
  const long = paragraphs.map((p) => p.text).join(" ").length > limit;
  const clampLast = long && !open;
  let count = paragraphs.length;
  if (clampLast) {
    let used = 0;
    for (let i = 0; i < paragraphs.length; i++) {
      used += paragraphs[i].text.length;
      if (used > limit) {
        count = i + 1;
        break;
      }
    }
  }
  // A subheading is never the last thing shown: it would head nothing.
  while (count > 1 && count < paragraphs.length && paragraphs[count - 1].heading) count--;
  const shown = paragraphs.slice(0, count);
  return (
    <div className="gx-pdp__about">
      {shown.map((p, i) =>
        p.heading ? (
          <h3 key={i} className="gx-label gx-pdp__aboutHead">
            {p.text}
          </h3>
        ) : (
          <p key={i} className="gl-body" data-clamped={clampLast && i === shown.length - 1 ? "true" : undefined}>
            <Rich text={p.text} marks={marks} />
          </p>
        ),
      )}
      {long ? (
        <button type="button" className="gx-pdp__more" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Read less" : "Read more"}
        </button>
      ) : null}
    </div>
  );
}
