import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, COOKIES, finishSignIn, readPending, same } from "@/lib/shop/customer";
import { shopUrl } from "@/lib/site";

/**
 * Where Shopify sends the customer back after they sign in. The code in the address is only accepted
 * if it answers the attempt this browser started (the state matches), and is then exchanged for the
 * customer's tokens. Anything else returns to the sign-in page, which says plainly what happened and
 * keeps the place the customer was going to.
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const pending = readPending(request.cookies.get(COOKIES.auth)?.value);
  const leave = (res: NextResponse) => {
    res.cookies.set(COOKIES.auth, "", cookieOptions.gone);
    res.headers.set("Cache-Control", "no-store");
    return res;
  };
  const back = (notice: "failed" | "cancelled") =>
    leave(NextResponse.redirect(shopUrl(`/account/signin?notice=${notice}${pending ? `&to=${encodeURIComponent(pending.to)}` : ""}`)));

  // Shopify reports a sign-in the customer backed out of as an error rather than a code.
  if (q.get("error")) return back(q.get("error") === "access_denied" ? "cancelled" : "failed");
  const code = q.get("code");
  if (!pending || !code || !same(q.get("state"), pending.state)) return back("failed");
  const done = await finishSignIn(code, pending);
  if (!done) return back("failed");

  const res = leave(NextResponse.redirect(shopUrl(pending.to as `/${string}`)));
  res.cookies.set(COOKIES.session, done.session, cookieOptions.session);
  res.cookies.set(COOKIES.id, done.id, cookieOptions.session);
  return res;
}
