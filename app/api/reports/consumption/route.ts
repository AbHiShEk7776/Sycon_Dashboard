export const dynamic = "force-dynamic"
/**
 * GET /api/reports/consumption — aggregated consumption for charts (PostgreSQL).
 */
import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { requireSession, tenantScope } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = requireSession(request, "Viewer")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  const { searchParams } = new URL(request.url)
  const meterId  = searchParams.get("meterId")  ?? null
  const period   = searchParams.get("period")   ?? "daily"
  const days     = parseInt(searchParams.get("days") ?? "30")

  let groupExpr: string, labelExpr: string
  switch (period) {
    case "hourly":
      groupExpr = "DATE_TRUNC('hour', mr.ts)"
      labelExpr = "TO_CHAR(DATE_TRUNC('hour', mr.ts), 'YYYY-MM-DD HH24:00')"
      break
    case "weekly":
      groupExpr = "DATE_TRUNC('week', mr.ts)"
      labelExpr = "TO_CHAR(DATE_TRUNC('week', mr.ts), 'IYYY-\"W\"IW')"
      break
    case "monthly":
      groupExpr = "DATE_TRUNC('month', mr.ts)"
      labelExpr = "TO_CHAR(DATE_TRUNC('month', mr.ts), 'YYYY-MM')"
      break
    default:
      groupExpr = "mr.ts::date"
      labelExpr = "mr.ts::date"
  }

  const { clause: orgCl, params: orgP, nextIdx } = tenantScope(session, "m.organization_id", null, 1)
  const params: any[] = [...orgP]
  let pIdx = nextIdx

  const meterCond = meterId ? `AND mr.meter_id = $${pIdx}` : ""
  if (meterId) { params.push(Number(meterId)); pIdx++ }
  params.push(days)

  try {
    const rows = await executeQuery(`
      SELECT
        ${groupExpr}                            AS period,
        ${labelExpr}                            AS label,
        ROUND(AVG(mr.kw_total)::numeric,    4)  AS avg_power,
        ROUND(MAX(mr.kw_total)::numeric,    4)  AS peak_power,
        ROUND(MIN(mr.kw_total)::numeric,    4)  AS min_power,
        ROUND(AVG(mr.pf_total)::numeric,    4)  AS avg_power_factor,
        ROUND(AVG((mr.v_rn+mr.v_yn+mr.v_bn)/3)::numeric, 2) AS avg_voltage,
        COUNT(*)                                AS reading_count
      FROM meter_readings mr
      INNER JOIN meters m ON m.id = mr.meter_id
      WHERE 1=1 ${orgCl} ${meterCond}
        AND mr.ts >= NOW() - INTERVAL '1 day' * $${pIdx}
      GROUP BY ${groupExpr}
      ORDER BY period DESC
      LIMIT 90
    `, params)

    return NextResponse.json({ success: true, data: rows })
  } catch (error: any) {
    console.error("[/api/reports/consumption]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
