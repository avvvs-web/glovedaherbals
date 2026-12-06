import { Icon } from "@/components/shop/ui/Icon";
import { shopUrl } from "@/lib/site";

/**
 * "Gift wrapping available" (client, 2026-12-05). The card says only that wrapping is offered: how a
 * customer asks for it and whether it costs anything are not yet confirmed, so it points to the
 * contact form rather than promising a checkout option or a price.
 */
export function GiftWrapCard() {
  return (
    <aside className="gx-giftwrap" aria-labelledby="giftwrap-title">
      <Icon name="gift" size={28} className="gx-giftwrap__icon" />
      <div className="gx-giftwrap__text">
        <h2 id="giftwrap-title" className="gx-giftwrap__title">
          Gift wrapping available
        </h2>
        <p className="gl-small">Sending Gloveda Herbals to someone? Your order can be gift wrapped.</p>
        <a className="gx-more" href={shopUrl("/help#contact")}>
          Ask us about gift wrapping <Icon name="arrow" size={18} />
        </a>
      </div>
    </aside>
  );
}
