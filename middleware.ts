// Gatekeeper for pages.
// 1. App features (Learn Gita, Your Plan, Insights, Settings) open only after sign-in; others go to the home/sign-in screen.
// 2. Admin pages need a separate admin password (ADMIN_PASSWORD in Vercel). Without it set, admin pages don't exist (404).
// Public on purpose: home/sign-in, About, Support, Contact, Privacy & Terms (Google and Play Store check these).
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const MEMBERS_ONLY = ["/learn", "/plan", "/insights", "/settings"];

function adminAllowed(req: NextRequest): boolean {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass || pass.length < 16) return false;
  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Basic ")) return false;
  try {
    const [, given] = atob(header.slice(6)).split(/:(.*)/s);
    if (!given || given.length !== pass.length) return false;
    let diff = 0;
    for (let i = 0; i < pass.length; i++) diff |= given.charCodeAt(i) ^ pass.charCodeAt(i);
    return diff === 0;
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  if (path.startsWith("/admin") || path.startsWith("/api/admin")) {
    if (!process.env.ADMIN_PASSWORD) return new NextResponse("Not found", { status: 404 });
    if (!adminAllowed(req)) {
      return new NextResponse("Admin password required", {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="Geeta Marg admin", charset="UTF-8"' },
      });
    }
    return NextResponse.next();
  }

  if (!MEMBERS_ONLY.some((p) => path === p || path.startsWith(p + "/"))) return NextResponse.next();

  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value));
          res = NextResponse.next({ request: req });
          cookiesToSet.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    }
  );
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    url.search = "?signin=1";
    return NextResponse.redirect(url);
  }
  return res;
}

export const config = {
  matcher: ["/learn/:path*", "/plan/:path*", "/insights/:path*", "/settings/:path*", "/admin/:path*", "/api/admin/:path*"],
};
