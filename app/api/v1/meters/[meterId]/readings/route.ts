export const dynamic = "force-dynamic"
/**
 * GET /api/v1/meters/[meterId]/readings
 * Paginated raw or hourly-aggregated readings — tenant-guarded.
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
  const page      = Math.max(1, parseInt(searchParams.get("page")  ?? "1"))
  const limit     = Math.min(1000, parseInt(searchParams.get("limit") ?? "100"))
  const offset    = (page - 1) * limit
  const startDate = searchParams.get("startDate")
  const endDate   = searchParams.get("endDate")
  const period    = searchParams.get("period") ?? "raw"

  try {
    const accessError = await assertMeterAccess(session, meterId, executeQueryOne)
    if (accessError) return accessError

    const conditions: string[] = ["meter_id = $1"]
    const baseParams: any[]    = [Number(meterId)]
    let paramIdx = 2

    if (startDate) { conditions.push(`ts >= $${paramIdx}`); baseParams.push(startDate); paramIdx++ }
    if (endDate)   { conditions.push(`ts <= $${paramIdx}`); baseParams.push(endDate);   paramIdx++ }
    const where = conditions.join(" AND ")

    if (period === "hourly") {
      const rows = await executeQuery(`
        SELECT
          TO_CHAR(DATE_TRUNC('hour', ts), 'YYYY-MM-DD HH24:00:00') AS hour,
          ROUND(AVG(v_rn)::numeric, 2)      AS avg_v_rn,
          ROUND(AVG(v_yn)::numeric, 2)      AS avg_v_yn,
          ROUND(AVG(v_bn)::numeric, 2)      AS avg_v_bn,
          ROUND(AVG(i_r)::numeric, 4)       AS avg_i_r,
          ROUND(AVG(i_y)::numeric, 4)       AS avg_i_y,
          ROUND(AVG(i_b)::numeric, 4)       AS avg_i_b,
          ROUND(AVG(pf_total)::numeric, 4)  AS avg_pf_total,
          ROUND(AVG(kw_total)::numeric, 4)  AS avg_kw_total,
          ROUND(MAX(kw_total)::numeric, 4)  AS peak_kw_total,
          ROUND(AVG(kva_total)::numeric, 4) AS avg_kva_total,
          ROUND(AVG(kvar_total)::numeric, 4) AS avg_kvar_total,
          COUNT(*)                           AS reading_count
        FROM meter_readings
        WHERE ${where}
        GROUP BY DATE_TRUNC('hour', ts)
        ORDER BY hour DESC
        LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
      `, [...baseParams, limit, offset])

      const [countRow] = await executeQuery<{ cnt: number }>(`
        SELECT COUNT(DISTINCT DATE_TRUNC('hour', ts)) AS cnt
        FROM meter_readings WHERE ${where}
      `, baseParams)

      return NextResponse.json({
        success: true,
        data:    rows,
        meta:    { page, limit, total: Number(countRow?.cnt ?? 0), period: "hourly" },
      })
    }

    // Raw readings
    const rows = await executeQuery(`
      SELECT id, meter_id, ts,
        v_rn, v_yn, v_bn, v_ry, v_yb, v_br,
        i_r, i_y, i_b,
        pf_r, pf_y, pf_b, pf_total,
        kw_r, kw_y, kw_b, kw_total,
        kvar_r, kvar_y, kvar_b, kvar_total,
        kva_r, kva_y, kva_b, kva_total
      FROM meter_readings
      WHERE ${where}
      ORDER BY ts DESC
      LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
    `, [...baseParams, limit, offset])

    const [countRow] = await executeQuery<{ cnt: number }>(`
      SELECT COUNT(*) AS cnt FROM meter_readings WHERE ${where}
    `, baseParams)

    return NextResponse.json({
      success: true,
      data:    rows,
      meta:    { page, limit, total: Number(countRow?.cnt ?? 0), period: "raw" },
    })
  } catch (error: any) {
    console.error("[GET /api/v1/meters/readings]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
