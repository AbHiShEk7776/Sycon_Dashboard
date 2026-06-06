export const dynamic = "force-dynamic"
/**
 * POST /api/v1/auth/logout
 * Clear auth cookie + log audit
 */
import { NextResponse } from "next/server"
import { executeWrite } from "@/lib/database"
import { extractSession, logAudit, COOKIE_NAME } from "@/lib/auth"

export async function POST(request: Request) {
  try {
    const session = extractSession(request)

    if (session.userId > 0) {
      const ip = request.headers.get("x-forwarded-for") ?? "unknown"
      await logAudit(executeWrite, session.userId, "logout", "auth", `Logout`, ip)
    }

    const response = NextResponse.json({ success: true })

    response.cookies.set(COOKIE_NAME, "", {
      httpOnly: true,
      secure:   process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge:   0,
      path:     "/",
    })

    return response
  } catch (error: any) {
    console.error("[POST /api/v1/auth/logout]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
