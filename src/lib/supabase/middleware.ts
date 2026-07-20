import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieToSet = { name: string; value: string; options: CookieOptions };

// Validates the session once per request (getUser), refreshes the session cookie,
// gates auth, and forwards the verified user id to server components via a header
// so pages don't have to hit the auth server a second time.
export async function updateSession(request: NextRequest) {
  // Start from the incoming headers, but strip any client-supplied identity header
  // so it can never be spoofed — only middleware may set it.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete("x-user-id");

  // Collect any refreshed auth cookies; applied to the final response at the end.
  const cookiesSet: CookieToSet[] = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(toSet: CookieToSet[]) {
          toSet.forEach((c) => {
            request.cookies.set(c.name, c.value);
            cookiesSet.push(c);
          });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) requestHeaders.set("x-user-id", user.id);

  const path = request.nextUrl.pathname;
  const isPublic = path === "/login" || path.startsWith("/_next") || path.startsWith("/favicon");

  const applyCookies = (res: NextResponse) => {
    cookiesSet.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
    return res;
  };

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return applyCookies(NextResponse.redirect(url));
  }

  if (user && path === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return applyCookies(NextResponse.redirect(url));
  }

  return applyCookies(NextResponse.next({ request: { headers: requestHeaders } }));
}
