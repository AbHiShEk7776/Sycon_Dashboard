"use client"

import { Database } from "lucide-react"
import { useDashboardStats } from "@/hooks/use-meter-data"
import { MeterCard } from "@/components/meter-card"
import { motion } from "framer-motion"

export function RealTimeMonitor() {
  const { stats, loading } = useDashboardStats()

  if (loading) return (
    <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:"1rem" }}>
      {[1,2,3,4,5,6].map(i => (
        <div key={i} className="meter-tile">
          <div className="skeleton" style={{ height:"140px", borderRadius:"0.375rem" }} />
        </div>
      ))}
    </div>
  )

  if (!stats?.latestReadings?.length) return (
    <div style={{ textAlign:"center", padding:"3rem", color:"var(--text-4)" }}>
      <Database size={28} style={{ margin:"0 auto 0.75rem", opacity:0.3 }} />
      <p style={{ fontSize:"0.825rem" }}>No meter data. Run the Stage 1 seed script to populate.</p>
    </div>
  )

  return (
    <motion.div 
      initial="hidden" animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.05 } }
      }}
      style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:"1rem" }}
    >
      {stats.latestReadings.map((r: any, i: number) => {
        const avgV = (r.v_rn != null || r.v_yn != null || r.v_bn != null)
          ? (Number(r.v_rn ?? 0) + Number(r.v_yn ?? 0) + Number(r.v_bn ?? 0)) / 3
          : null
        return (
          <motion.div key={i} variants={{ hidden: { opacity: 0, y: 15, scale: 0.98 }, visible: { opacity: 1, y: 0, scale: 1 } }}>
            <MeterCard
              meterId={r.meter_id}
              name={r.meter_name ?? r.meter_id}
              location={r.meter_location}
              power={r.kw_total != null ? Number(r.kw_total) : null}
              energy={null}
              powerFactor={r.pf_total != null ? Number(r.pf_total) : null}
              voltage={avgV}
              status={r.health_status ?? "active"}
            />
          </motion.div>
        )
      })}
    </motion.div>
  )
}
