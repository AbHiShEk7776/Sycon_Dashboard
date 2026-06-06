export const dynamic = "force-dynamic"
/**
 * GET /api/meters/[meterId]/readings  (legacy compat)
 * Direct DB — PostgreSQL version.
 */
import { NextResponse, type NextRequest } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET(request: NextRequest, { params }: { params: { meterId: string } }) {
  const { meterId } = params
  const { searchParams } = new URL(request.url)
  const limit     = Math.min(1000, parseInt(searchParams.get("limit") ?? "100"))
  const startDate = searchParams.get("startDate")
  const endDate   = searchParams.get("endDate")

  try {
    const conditions = ["meter_id = $1"]
    const qp: any[]  = [Number(meterId)]
    let idx = 2
    if (startDate) { conditions.push(`ts >= $${idx}`); qp.push(startDate); idx++ }
    if (endDate)   { conditions.push(`ts <= $${idx}`); qp.push(endDate);   idx++ }

    const rows = await executeQuery(`
      SELECT id, meter_id, ts,
        v_rn, v_yn, v_bn, v_ry, v_yb, v_br,
        i_r, i_y, i_b,
        pf_r, pf_y, pf_b, pf_total,
        kw_r, kw_y, kw_b, kw_total,
        kvar_r, kvar_y, kvar_b, kvar_total,
        kva_r, kva_y, kva_b, kva_total
      FROM meter_readings
      WHERE ${conditions.join(" AND ")}
      ORDER BY ts DESC LIMIT $${idx}
    `, [...qp, limit])
    return NextResponse.json(rows)
  } catch (error: any) {
    console.error("[/api/meters/readings]", error?.message)
    return NextResponse.json({ error: error?.message }, { status: 500 })
  }
}
