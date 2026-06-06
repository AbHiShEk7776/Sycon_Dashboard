import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const AUTH_REQUIRED = process.env.NEXT_PUBLIC_AUTH_REQUIRED === "true"
const COOKIE_NAME = "sycon_auth_token"

// Routes that don't require authentication
const PUBLIC_PATHS = [
  "/login",
  "/api/v1/auth/login",
  "/api/v1/auth/logout",
]

// API routes that should pass through (auth checked in route handler)
const API_PREFIX = "/api/"

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Skip auth check if not required
  if (!AUTH_REQUIRED) {
    return NextResponse.next()
  }

  // Allow public paths
  if (PUBLIC_PATHS.some(p => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  // Allow static assets and Next.js internals
  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next()
  }

  // For API routes, let the route handler check auth
  if (pathname.startsWith(API_PREFIX)) {
    return NextResponse.next()
  }

  // Check for auth cookie on page routes
  const token = request.cookies.get(COOKIE_NAME)?.value
  if (!token) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("redirect", pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
}
