import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, COOKIES, refreshSession, safePath } from "@/lib/shop/customer";
import { shopUrl } from "@/lib/site";

/**
 * The access token lasts about an hour. When it has run out the account page sends the customer through
 * here: a new one is fetched with their refresh token and they land back where they were. If Shopify no
 * longer accepts the refresh token they are signed out here and asked to sign in again, and are taken
 * back to the same place once they have.
 */
export async function GET(request: NextRequest) {
  const to = safePath(request.nextUrl.searchParams.get("to"));
  const session = await refreshSession(request.cookies.get(COOKIES.session)?.value);
  const res = NextResponse.redirect(shopUrl((session ? to : `/account/signin?notice=expired&to=${encodeURIComponent(to)}`) as `/${string}`));
  res.headers.set("Cache-Control", "no-store");
  if (session) {
    res.cookies.set(COOKIES.session, session, cookieOptions.session);
  } else {
    res.cookies.set(COOKIES.session, "", cookieOptions.gone);
    res.cookies.set(COOKIES.id, "", cookieOptions.gone);
  }
  return res;
}
