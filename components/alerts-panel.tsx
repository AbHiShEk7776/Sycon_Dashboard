"use client"

import { useState } from "react"
import { AlertTriangle, Bell, CheckCircle, Info } from "lucide-react"

interface Alert {
  id: number | string; type: "critical"|"warning"|"info"|"resolved"
  title: string; message?: string; meter?: string; value?: string|number
  timestamp?: string; status?: string
}

interface AlertsPanelProps { alerts: Alert[]; loading?: boolean; compact?: boolean }

const CFG = {
  critical: { icon:AlertTriangle, color:"var(--red)", bg:"rgba(239,68,68,0.08)",  border:"rgba(239,68,68,0.2)",  left:"var(--red)" },
  warning:  { icon:AlertTriangle, color:"var(--amber)", bg:"rgba(245,158,11,0.08)", border:"rgba(245,158,11,0.2)", left:"var(--amber)" },
  info:     { icon:Info,          color:"#60A5FA", bg:"rgba(59,130,246,0.08)", border:"rgba(59,130,246,0.2)", left:"var(--blue)" },
  resolved: { icon:CheckCircle,   color:"#22C55E", bg:"rgba(34,197,94,0.06)",  border:"rgba(34,197,94,0.15)", left:"#22C55E" },
}

export function AlertsPanel({ alerts, loading, compact }: AlertsPanelProps) {
  const [filter, setFilter] = useState<"active"|"resolved"|"all">("active")

  const filtered = alerts.filter(a => {
    if (filter === "active")   return a.status !== "resolved" && a.type !== "resolved"
    if (filter === "resolved") return a.status === "resolved" || a.type === "resolved"
    return true
  })

  const activeCount   = alerts.filter(a => a.status !== "resolved" && a.type !== "resolved").length
  const criticalCount = alerts.filter(a => a.type === "critical").length

  return (
    <div>
      {!compact && (
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"1rem", flexWrap:"wrap", gap:"0.75rem" }}>
          <div style={{ display:"flex", alignItems:"center", gap:"0.75rem" }}>
            <div style={{ display:"flex", alignItems:"center", gap:"0.5rem" }}>
              <Bell size={15} color="var(--blue-l)" />
              <span style={{ fontFamily:"Inter,sans-serif", fontWeight:600, color:"var(--text)", fontSize:"0.875rem" }}>System Alerts</span>
            </div>
            {criticalCount > 0 && (
              <div style={{ display:"flex", alignItems:"center", gap:"0.25rem", padding:"0.15rem 0.5rem", borderRadius:"0.375rem", background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.25)" }}>
                <AlertTriangle size={10} color="var(--red)" />
                <span style={{ fontSize:"0.63rem", fontWeight:700, color:"var(--red)" }}>{criticalCount} critical</span>
              </div>
            )}
          </div>
          <div style={{ display:"flex", gap:"0.3rem" }}>
            {(["active","resolved","all"] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{
                padding:"0.3rem 0.75rem", borderRadius:"0.375rem", fontSize:"0.72rem", fontWeight:500,
                cursor:"pointer", textTransform:"capitalize", transition:"all .15s",
                background: filter === f ? "var(--blue)" : "rgba(148,163,184,0.06)",
                color:      filter === f ? "var(--text)"        : "var(--text-3)",
                border:    `1px solid ${filter === f ? "var(--blue)" : "var(--border-c)"}`,
              }}>{f}</button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ display:"flex", flexDirection:"column", gap:"0.5rem" }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height:"64px", borderRadius:"0.5rem" }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign:"center", padding:compact?"1.5rem":"3rem", color:"var(--text-3)" }}>
          <CheckCircle size={compact?22:32} style={{ margin:"0 auto 0.75rem", opacity:0.25 }} />
          <p style={{ fontSize:"0.825rem" }}>No {filter !== "all" ? filter : ""} alerts</p>
        </div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:compact?"0.375rem":"0.5rem" }}>
          {filtered.map(alert => {
            const cfg = CFG[alert.type] ?? CFG.info
            const Icon = cfg.icon
            return (
              <div key={alert.id} style={{
                display:"flex", alignItems:"flex-start", gap:"0.75rem",
                padding: compact ? "0.65rem 0.875rem" : "0.875rem 1rem",
                borderRadius:"0.5rem",
                background: cfg.bg, border:`1px solid ${cfg.border}`,
                borderLeft:`3px solid ${cfg.left}`,
              }}>
                <Icon size={14} color={cfg.color} style={{ marginTop:"1px", flexShrink:0 }} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:"0.5rem", flexWrap:"wrap" }}>
                    <span style={{ fontSize:"0.8rem", fontWeight:600, color:"var(--text)" }}>{alert.title}</span>
                    <span style={{ fontSize:"0.63rem", color:"var(--text-3)", flexShrink:0 }}>{alert.timestamp ?? ""}</span>
                  </div>
                  {!compact && alert.message && (
                    <p style={{ fontSize:"0.74rem", color:"var(--text-2)", marginTop:"0.2rem", lineHeight:1.45 }}>{alert.message}</p>
                  )}
                  {!compact && (alert.meter || alert.value) && (
                    <div style={{ display:"flex", gap:"1rem", marginTop:"0.3rem" }}>
                      {alert.meter && <span style={{ fontSize:"0.67rem", color:"var(--text-3)" }}>Meter: {alert.meter}</span>}
                      {alert.value && <span style={{ fontSize:"0.67rem", color:"var(--text-3)" }}>Value: {alert.value}</span>}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
