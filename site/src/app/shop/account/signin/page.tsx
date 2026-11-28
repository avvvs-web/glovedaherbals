import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentSession, safePath, signInReady } from "@/lib/shop/customer";
import { Icon } from "@/components/shop/ui/Icon";
import { shopUrl } from "@/lib/site";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Why the customer is back on this page, said plainly. Only these known reasons are ever shown. */
const NOTICES: Record<string, { text: string; error?: boolean }> = {
  failed: { text: "That sign-in did not complete. Please try again.", error: true },
  cancelled: { text: "You left before signing in. You can start again whenever you are ready." },
  expired: { text: "You have been signed out. Please sign in again to carry on." },
};

/**
 * Gloveda Herbals' own sign-in page. The customer gives their email here; the next step, the six-digit
 * code that proves the email is theirs, is sent and checked by Shopify, which holds the accounts (there
 * is no password, and this site never sees the code). The same form creates an account for a new email.
 * A customer who is already signed in is taken to where they were going.
 */
export default async function SignInPage({ searchParams }: PageProps<"/shop/account/signin">) {
  const q = await searchParams;
  const to = safePath(typeof q.to === "string" ? q.to : null);
  const found = await currentSession();
  if (found === "expired") redirect(shopUrl(`/account/refresh?to=${encodeURIComponent(to)}`));
  if (found !== "none") redirect(shopUrl(to as `/${string}`));
  const notice = typeof q.notice === "string" ? NOTICES[q.notice] : undefined;

  return (
    <section className="gl-section shop-page gx-auth" aria-labelledby="signin-title">
      <div className="gl-container">
        <div className="gx-auth__frame">
          <div className="gx-auth__main">
            <header className="gx-auth__head">
              <h1 id="signin-title" className="gx-auth__title">
                Sign in
              </h1>
              <p className="gx-auth__lead">Sign in or create your account with your email.</p>
            </header>

            {notice ? (
              <p className={notice.error ? "gl-notice gl-notice--error" : "gl-notice"} role={notice.error ? "alert" : "status"}>
                {notice.text}
              </p>
            ) : null}

            {signInReady ? (
              <SignInForm to={to} privacyHref={shopUrl("/policies/privacy-policy")} />
            ) : (
              <p className="gl-notice" role="status">
                Sign-in could not be reached just now. Please try again in a little while.
              </p>
            )}

            <p className="gx-auth__or">or</p>
            <div className="gx-auth__alt">
              <a className="gl-btn gl-btn--secondary gl-btn--block" href={shopUrl("/collections/all")}>
                Continue as a guest
              </a>
              <p className="gl-small">
                No account is needed to buy, or to{" "}
                <a className="gl-link" href={shopUrl("/track")}>
                  track an order
                </a>
                .
              </p>
            </div>
          </div>

          <aside className="theme-wine gx-auth__side" aria-label="What your account gives you">
            <p className="gx-label">Your Gloveda Herbals</p>
            <p className="gx-auth__sideTitle">Your orders, addresses and wishlist in one place.</p>
            <ul className="gx-auth__perks" role="list">
              <li>
                <Icon name="orders" />
                See every order and follow its delivery
              </li>
              <li>
                <Icon name="check" />
                Keep your delivery addresses ready for checkout
              </li>
              <li>
                <Icon name="heart" />
                Your wishlist, on this device, stays as it is
              </li>
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
