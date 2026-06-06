export const dynamic = "force-dynamic"
/**
 * GET /api/v1/auth/me
 * Return current user info from JWT
 */
import { NextResponse } from "next/server"
import { extractSession } from "@/lib/auth"

export async function GET(request: Request) {
  const session = extractSession(request)

  if (session.userId === -1) {
    return NextResponse.json(
      { success: false, error: "Not authenticated" },
      { status: 401 },
    )
  }

  return NextResponse.json({
    success: true,
    data: {
      id:      session.userId,
      name:    session.name,
      email:   session.email,
      role:    session.role,
      orgId:   session.orgId,
      orgIds:  session.orgIds,
      isAdmin: session.isAdmin,
    },
  })
}
