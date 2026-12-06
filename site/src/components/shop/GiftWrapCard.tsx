import { Icon } from "@/components/shop/ui/Icon";
import { Price } from "@/components/shop/ui/Price";
import { shopUrl } from "@/lib/site";

/**
 * "Gift wrapping available" (client, 2026-12-05). When the store has the gift wrapping add-on (see
 * getGiftWrap) the card gives its live price and points to the bag, where it is ticked. Without it,
 * the card points to the contact form and names no price.
 */
export function GiftWrapCard({ priceText }: { priceText: string | null }) {
  return (
    <aside className="gx-giftwrap" aria-labelledby="giftwrap-title">
      <Icon name="gift" size={28} className="gx-giftwrap__icon" />
      <div className="gx-giftwrap__text">
        <h2 id="giftwrap-title" className="gx-giftwrap__title">
          Gift wrapping available
        </h2>
        {priceText ? (
          <p className="gl-small">
            Sending Gloveda Herbals to someone? Add gift wrapping in your bag for <Price>{priceText}</Price>.
          </p>
        ) : (
          <>
            <p className="gl-small">Sending Gloveda Herbals to someone? Your order can be gift wrapped.</p>
            <a className="gx-more" href={shopUrl("/help#contact")}>
              Ask us about gift wrapping <Icon name="arrow" size={18} />
            </a>
          </>
        )}
      </div>
    </aside>
  );
}
