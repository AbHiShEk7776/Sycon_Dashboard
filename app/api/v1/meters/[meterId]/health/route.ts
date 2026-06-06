export const dynamic = "force-dynamic"
/**
 * GET   /api/v1/meters/[meterId]/health  — health record + live stats
 * PATCH /api/v1/meters/[meterId]/health  — update health notes
 */
import { NextResponse } from "next/server"
import { executeQueryOne, executeQuery, executeWrite } from "@/lib/database"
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

    const health = await executeQueryOne(`
      SELECT
        mh.*,
        m.name            AS meter_name,
        m.location        AS meter_location,
        m.organization_id,
        m.status          AS meter_status,
        o.name            AS org_name,
        (SELECT COUNT(*) FROM meter_readings
         WHERE meter_id = mh.meter_id
           AND ts >= NOW() - INTERVAL '24 hours')  AS readings_24h,
        (SELECT COUNT(*) FROM alarms
         WHERE meter_id = mh.meter_id AND status = 'active') AS open_alarms
      FROM meter_health mh
      INNER JOIN meters        m ON m.id  = mh.meter_id
      LEFT  JOIN organizations o ON o.id  = m.organization_id
      WHERE mh.meter_id = $1
    `, [Number(meterId)])

    if (!health) {
      return NextResponse.json({ success: false, error: "Health record not found" }, { status: 404 })
    }
    return NextResponse.json({ success: true, data: health })
  } catch (error: any) {
    console.error("[GET /api/v1/meters/health]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { meterId: string } },
) {
  const auth = requireSession(request, "Manager")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  const { meterId } = params
  if (!meterId) return NextResponse.json({ success: false, error: "meterId required" }, { status: 400 })

  try {
    const accessError = await assertMeterAccess(session, meterId, executeQueryOne)
    if (accessError) return accessError

    const body    = await request.json()
    const allowed = ["status", "last_seen"]
    const sets: string[] = []
    const vals: any[]    = []
    let paramIdx = 1

    for (const key of allowed) {
      if (body[key] !== undefined) {
        sets.push(`${key} = $${paramIdx}`)
        vals.push(body[key])
        paramIdx++
      }
    }
    if (!sets.length) {
      return NextResponse.json({ success: false, error: "No valid fields to update" }, { status: 400 })
    }
    vals.push(Number(meterId))

    await executeWrite(
      `UPDATE meter_health SET ${sets.join(", ")} WHERE meter_id = $${paramIdx}`,
      vals,
    )
    return NextResponse.json({
      success: true,
      data: { meterId: Number(meterId), updated: sets.map(s => s.split(" =")[0]) },
    })
  } catch (error: any) {
    console.error("[PATCH /api/v1/meters/health]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
