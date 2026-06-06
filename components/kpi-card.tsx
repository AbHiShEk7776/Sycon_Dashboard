"use client"

import type React from "react"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"

interface KpiCardProps {
  label:        string
  value:        string | number
  unit?:        string
  icon:         React.ElementType
  iconColor?:   string
  iconBg?:      string
  delta?:       number
  deltaLabel?:  string
  loading?:     boolean
  description?: string
  onClick?:     () => void
}

export function KpiCard({ label, value, unit, icon: Icon, iconColor = "var(--blue)", iconBg = "var(--blue-pale)", delta, deltaLabel, loading, description, onClick }: KpiCardProps) {
  const up   = (delta ?? 0) > 0
  const down = (delta ?? 0) < 0

  if (loading) return (
    <div className="kpi-card">
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"0.875rem" }}>
        <div className="skeleton" style={{ height:"10px", width:"80px" }} />
        <div className="skeleton" style={{ height:"32px", width:"32px", borderRadius:"0.5rem" }} />
      </div>
      <div className="skeleton" style={{ height:"32px", width:"110px", marginBottom:"0.5rem" }} />
      <div className="skeleton" style={{ height:"10px", width:"70px" }} />
    </div>
  )

  return (
    <div className="kpi-card" onClick={onClick}
      style={{ cursor:onClick?"pointer":undefined }}
      onMouseEnter={e => { if(onClick) e.currentTarget.style.background = "var(--card-hover)" }}
      onMouseLeave={e => { if(onClick) e.currentTarget.style.background = "var(--card-bg)" }}>

      {/* Label + icon */}
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:"0.875rem" }}>
        <span style={{ fontSize:"0.68rem", fontWeight:700, color:"var(--text-3)", textTransform:"uppercase", letterSpacing:"0.08em" }}>
          {label}
        </span>
        <div style={{
          width:"2.125rem", height:"2.125rem", borderRadius:"0.5rem", flexShrink:0,
          background:iconBg, display:"flex", alignItems:"center", justifyContent:"center",
          transition:"transform .2s",
        }}>
          <Icon size={15} color={iconColor} />
        </div>
      </div>

      {/* Value */}
      <div style={{ display:"flex", alignItems:"baseline", gap:"0.3rem", marginBottom:"0.5rem" }}>
        <span style={{ fontFamily:"Sora,sans-serif", fontWeight:700, fontSize:"1.875rem", color:"var(--text)", lineHeight:1, letterSpacing:"-0.025em" }}>
          {value}
        </span>
        {unit && <span style={{ fontSize:"0.78rem", color:"var(--text-4)", fontWeight:400 }}>{unit}</span>}
      </div>

      {/* Delta / description */}
      <div style={{ display:"flex", alignItems:"center", gap:"0.4rem", minHeight:"1.25rem" }}>
        {delta !== undefined && (
          <span style={{
            display:"inline-flex", alignItems:"center", gap:"0.2rem",
            padding:"0.15rem 0.45rem", borderRadius:"0.3rem",
            fontSize:"0.65rem", fontWeight:600,
            background: up?"var(--green-bg)": down?"var(--red-bg)":"var(--card-alt)",
            color:      up?"var(--green)":    down?"var(--red)":"var(--text-3)",
            border:    `1px solid ${up?"var(--green-bd)":down?"var(--red-bd)":"var(--border-c)"}`,
          }}>
            {up ? <TrendingUp size={9}/> : down ? <TrendingDown size={9}/> : <Minus size={9}/>}
            {deltaLabel ?? (up?"Up":down?"Down":"Flat")}
          </span>
        )}
        {description && !delta && (
          <span style={{ fontSize:"0.68rem", color:"var(--text-4)" }}>{description}</span>
        )}
      </div>
    </div>
  )
}
