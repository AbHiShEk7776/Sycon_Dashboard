export const dynamic = "force-dynamic"
/**
 * GET /api/meters/[meterId]/latest  (legacy compat)
 * Direct DB — PostgreSQL version.
 */
import { NextResponse, type NextRequest } from "next/server"
import { executeQueryOne } from "@/lib/database"

export async function GET(_req: NextRequest, { params }: { params: { meterId: string } }) {
  const { meterId } = params
  if (!meterId) return NextResponse.json({ error: "meterId required" }, { status: 400 })
  try {
    const row = await executeQueryOne(`
      SELECT mr.*, m.name AS meter_name, m.location AS meter_location,
        m.organization_id,
        mh.status AS health_status
      FROM meter_readings mr
      INNER JOIN meters m ON m.id = mr.meter_id
      LEFT JOIN meter_health mh ON mh.meter_id = mr.meter_id
      WHERE mr.meter_id = $1
      ORDER BY mr.ts DESC LIMIT 1
    `, [Number(meterId)])
    if (!row) return NextResponse.json({ error: "No readings found" }, { status: 404 })
    return NextResponse.json(row)
  } catch (error: any) {
    console.error("[/api/meters/latest]", error?.message)
    return NextResponse.json({ error: error?.message }, { status: 500 })
  }
}
