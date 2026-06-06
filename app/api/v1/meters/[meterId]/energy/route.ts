export const dynamic = "force-dynamic"
/**
 * GET /api/v1/meters/[meterId]/energy
 * Energy readings (cumulative + delta) — tenant-guarded.
 */
import { NextResponse } from "next/server"
import { executeQuery, executeQueryOne } from "@/lib/database"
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

  const { searchParams } = new URL(request.url)
  const period    = searchParams.get("period")    ?? "15min"
  const startDate = searchParams.get("startDate")
  const endDate   = searchParams.get("endDate")
  const limit     = Math.min(1000, parseInt(searchParams.get("limit") ?? "200"))

  try {
    const accessError = await assertMeterAccess(session, meterId, executeQueryOne)
    if (accessError) return accessError

    const conditions: string[] = ["meter_id = $1"]
    const baseParams: any[]    = [Number(meterId)]
    let paramIdx = 2

    if (startDate) { conditions.push(`ts >= $${paramIdx}`); baseParams.push(startDate); paramIdx++ }
    if (endDate)   { conditions.push(`ts <= $${paramIdx}`); baseParams.push(endDate);   paramIdx++ }
    const where = conditions.join(" AND ")

    let groupExpr: string
    if (period === "hourly") {
      groupExpr = "DATE_TRUNC('hour', ts)"
    } else if (period === "daily") {
      groupExpr = "DATE_TRUNC('day', ts)"
    } else {
      groupExpr = "ts"
    }

    const rows = await executeQuery(`
      SELECT
        ${groupExpr}                        AS period_start,
        ROUND(SUM(kwh_import)::numeric, 4)  AS total_kwh,
        ROUND(MAX(kwh_import)::numeric, 4)  AS cumulative_kwh,
        ROUND(SUM(kvah)::numeric, 4)        AS total_kvah,
        COUNT(*)                             AS data_points
      FROM energy_readings
      WHERE ${where}
      GROUP BY ${groupExpr}
      ORDER BY period_start DESC
      LIMIT $${paramIdx}
    `, [...baseParams, limit])

    const [summary] = await executeQuery<{
      total_kwh: number; first_ts: Date; last_ts: Date
    }>(`
      SELECT
        ROUND(SUM(kwh_import)::numeric, 4) AS total_kwh,
        MIN(ts)                            AS first_ts,
        MAX(ts)                            AS last_ts
      FROM energy_readings WHERE ${where}
    `, baseParams)

    return NextResponse.json({
      success: true,
      data:    rows,
      summary: summary ?? null,
      meta:    { meterId: Number(meterId), period },
    })
  } catch (error: any) {
    console.error("[GET /api/v1/meters/energy]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
