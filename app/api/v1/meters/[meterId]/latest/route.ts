export const dynamic = "force-dynamic"
/**
 * GET /api/v1/meters/[meterId]/latest
 * Most-recent reading for one meter — tenant-guarded.
 */
import { NextResponse } from "next/server"
import { executeQueryOne } from "@/lib/database"
import { requireSession, assertMeterAccess } from "@/lib/auth"

export async function GET(
  request: Request,
  { params }: { params: { meterId: string } },
) {
  const auth = requireSession(request, "Viewer")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  const { meterId } = params
  if (!meterId) return NextResponse.json({ success: false, error: "meterId required" }, { status: 400 })

  try {
    const accessError = await assertMeterAccess(session, meterId, executeQueryOne)
    if (accessError) return accessError

    const reading = await executeQueryOne(`
      SELECT
        mr.*,
        m.name          AS meter_name,
        m.location      AS meter_location,
        m.organization_id,
        mh.status       AS health_status
      FROM meter_readings mr
      INNER JOIN meters       m  ON m.id       = mr.meter_id
      LEFT  JOIN meter_health mh ON mh.meter_id = mr.meter_id
      WHERE mr.meter_id = $1
      ORDER BY mr.ts DESC
      LIMIT 1
    `, [Number(meterId)])

    if (!reading) {
      return NextResponse.json({ success: false, error: "No readings found for this meter" }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: reading })
  } catch (error: any) {
    console.error("[GET /api/v1/meters/latest]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
