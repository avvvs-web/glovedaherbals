import { Fragment, type ReactNode } from "react";
import type { Emphasis } from "@/lib/shop/data";

/**
 * A line of a product description with the store's own bold and italic phrases set as they are in
 * Shopify. A phrase that is the whole line is left plain: such lines (an opening or closing line, a
 * heading) already have their own type style on the page.
 */
export function Rich({ text, marks }: { text: string; marks: Emphasis[] }) {
  const bare = (s: string) => s.replace(/[\s.:!?]+$/, "");
  const usable = marks.filter((m) => bare(m.text) && bare(m.text) !== bare(text)).sort((a, b) => b.text.length - a.text.length);
  if (!usable.length) return <>{text}</>;

  const parts: ReactNode[] = [];
  let rest = text;
  let key = 0;
  while (rest) {
    // The earliest phrase in what is left (the longest one when two start at the same place).
    let best: { at: number; mark: Emphasis } | null = null;
    for (const mark of usable) {
      const at = rest.indexOf(mark.text);
      if (at >= 0 && (!best || at < best.at)) best = { at, mark };
    }
    if (!best) {
      parts.push(rest);
      break;
    }
    if (best.at) parts.push(rest.slice(0, best.at));
    const Tag = best.mark.italic ? "em" : "strong";
    parts.push(
      <Tag key={key++} className="gx-rich">
        {best.mark.text}
      </Tag>,
    );
    rest = rest.slice(best.at + best.mark.text.length);
  }
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>{p}</Fragment>
      ))}
    </>
  );
}
