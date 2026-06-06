export const dynamic = "force-dynamic"
import { NextResponse, type NextRequest } from "next/server"
import { executeQuery, executeQueryOne } from "@/lib/database"
import { requireSession, assertMeterAccess } from "@/lib/auth"
import { fmt } from "@/lib/format"

export async function GET(request: NextRequest) {
  const auth = requireSession(request, "Manager")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  const { searchParams } = new URL(request.url)
  const meterId   = searchParams.get("meterId")
  const startDate = searchParams.get("startDate")
  const endDate   = searchParams.get("endDate")
  const limit     = Math.min(10000, parseInt(searchParams.get("limit") ?? "10000"))

  if (!meterId) return NextResponse.json({ success: false, error: "meterId required" }, { status: 400 })

  try {
    const accessError = await assertMeterAccess(session, meterId, executeQueryOne)
    if (accessError) return accessError

    const conditions = ["meter_id = $1"]
    const params: any[] = [Number(meterId)]
    let idx = 2
    if (startDate && endDate) {
      conditions.push(`ts BETWEEN $${idx} AND $${idx + 1}`)
      params.push(startDate, endDate)
      idx += 2
    }

    const rows = await executeQuery(`
      SELECT meter_id, ts,
        v_rn, v_yn, v_bn,
        i_r, i_y, i_b,
        pf_total, kw_total, kva_total,
        kvar_total
      FROM meter_readings
      WHERE ${conditions.join(" AND ")} ORDER BY ts DESC LIMIT $${idx}
    `, [...params, limit])

    const headers = [
      "Meter ID","Timestamp",
      "Voltage R-N (V)","Voltage Y-N (V)","Voltage B-N (V)",
      "Current R (A)","Current Y (A)","Current B (A)",
      "Power Factor","Active Power (kW)","Apparent Power (kVA)",
      "Reactive Power (kVAR)",
    ]

    let csv = headers.join(",") + "\n"
    for (const r of rows as any[]) {
      csv += [
        r.meter_id,
        r.ts instanceof Date ? r.ts.toISOString() : r.ts,
        fmt(r.v_rn, 2), fmt(r.v_yn, 2), fmt(r.v_bn, 2),
        fmt(r.i_r, 4), fmt(r.i_y, 4), fmt(r.i_b, 4),
        fmt(r.pf_total, 4), fmt(r.kw_total, 4),
        fmt(r.kva_total, 4), fmt(r.kvar_total, 4),
      ].join(",") + "\n"
    }

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="sycon_${meterId}_${new Date().toISOString().split("T")[0]}.csv"`,
      },
    })
  } catch (error: any) {
    console.error("[/api/export/csv]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
