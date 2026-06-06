"use client"

import { Zap, Wifi, TrendingUp } from "lucide-react"
import { Line, LineChart, ResponsiveContainer, Area, AreaChart } from "recharts"
import { fmt } from "@/lib/format"

interface MeterCardProps {
  meterId:      string
  name?:        string
  location?:    string
  power?:       number | null
  energy?:      number | null
  powerFactor?: number | null
  voltage?:     number | null
  status?:      string
  sparkData?:   { v: number }[]
  selected?:    boolean
  onClick?:     () => void
}

function PFRing({ pf }: { pf: number }) {
  const good  = pf >= 0.9; const fair = pf >= 0.8
  const color = good?"var(--green)":fair?"var(--amber)":"var(--red)"
  const bg    = good?"var(--green-bg)":fair?"var(--amber-bg)":"var(--red-bg)"
  const bd    = good?"var(--green-bd)":fair?"var(--amber-bd)":"var(--red-bd)"
  const label = good?"Excellent":fair?"Fair":"Poor"
  return (
    <div style={{ display:"inline-flex", alignItems:"center", gap:"0.3rem", padding:"0.2rem 0.55rem", borderRadius:"0.375rem", background:bg, border:`1px solid ${bd}` }}>
      <div style={{ width:"5px", height:"5px", borderRadius:"50%", background:color, flexShrink:0 }} />
      <span style={{ fontSize:"0.62rem", fontWeight:600, color }}>{label}</span>
      <span style={{ fontSize:"0.62rem", color, fontFamily:"DM Mono,monospace", opacity:0.85 }}>· {fmt(pf,2)}</span>
    </div>
  )
}

export function MeterCard({ meterId, name, location, power, energy, powerFactor, voltage, status, sparkData, selected, onClick }: MeterCardProps) {
  const isActive = !status || ["active","Active","healthy"].includes(status)
  const hasPF    = powerFactor != null && !isNaN(Number(powerFactor))
  const spark    = sparkData ?? Array.from({length:24},(_,i) => ({ v: Math.sin(i/4)*16+52+Math.random()*8 }))

  return (
    <div className="meter-tile" onClick={onClick}
      style={{
        cursor:onClick?"pointer":undefined,
        outline:selected?"2px solid var(--blue)":"none",
        outlineOffset:"2px",
      }}>

      {/* Header */}
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:"1rem" }}>
        <div style={{ display:"flex", alignItems:"center", gap:"0.5rem", minWidth:0 }}>
          <div style={{
            width:"2rem", height:"2rem", borderRadius:"0.5rem", flexShrink:0,
            background: isActive?"var(--blue-pale)":"var(--card-alt)",
            border:`1.5px solid ${isActive?"var(--blue-xl)":"var(--border-c)"}`,
            display:"flex", alignItems:"center", justifyContent:"center",
            transition:"all .2s",
          }}>
            <Zap size={12} color={isActive?"var(--blue)":"var(--text-4)"} />
          </div>
          <div style={{ minWidth:0 }}>
            <div style={{ fontSize:"0.82rem", fontWeight:600, color:"var(--text)", lineHeight:1.2, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", maxWidth:"140px" }}>
              {name || meterId}
            </div>
            {location && <div style={{ fontSize:"0.63rem", color:"var(--text-4)", marginTop:"1px" }}>{location}</div>}
          </div>
        </div>
        {/* Live badge */}
        <span style={{
          display:"inline-flex", alignItems:"center", gap:"0.25rem",
          padding:"0.2rem 0.55rem", borderRadius:"0.375rem",
          fontSize:"0.62rem", fontWeight:600, flexShrink:0,
          background:  isActive?"var(--green-bg)":"var(--card-alt)",
          color:       isActive?"var(--green)":"var(--text-4)",
          border:     `1px solid ${isActive?"var(--green-bd)":"var(--border-c)"}`,
        }}>
          <span style={{ width:"4px", height:"4px", borderRadius:"50%", background:isActive?"#22C55E":"var(--text-5)" }} className={isActive?"pulse-dot":""} />
          {isActive?"Live":"Offline"}
        </span>
      </div>

      {/* Primary metric — big power number */}
      <div style={{ marginBottom:"0.875rem", padding:"0.875rem 1rem", background:"var(--blue-pale)", borderRadius:"0.625rem", border:"1px solid var(--blue-xl)" }}>
        <div style={{ fontSize:"0.6rem", fontWeight:700, color:"var(--blue)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:"0.25rem" }}>Active Power</div>
        <div style={{ fontFamily:"Sora,sans-serif", fontWeight:700, fontSize:"1.5rem", color:"var(--text)", letterSpacing:"-0.02em", lineHeight:1 }}>
          {fmt(power, 2)}<span style={{ fontSize:"0.8rem", fontWeight:400, color:"var(--text-3)", marginLeft:"0.25rem" }}>kW</span>
        </div>
      </div>

      {/* Secondary metrics grid */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0.45rem", marginBottom:"0.875rem" }}>
        {[
          { l:"Voltage", v:fmt(voltage, 0, " V") },
          { l:"Energy",  v:fmt(energy,  1, " kWh") },
        ].map(m => (
          <div key={m.l} className="metric-tile">
            <div style={{ fontSize:"0.58rem", color:"var(--text-4)", textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:"0.18rem" }}>{m.l}</div>
            <div style={{ fontFamily:"DM Mono,monospace", fontWeight:500, fontSize:"0.82rem", color:"var(--text)" }}>{m.v}</div>
          </div>
        ))}
      </div>

      {hasPF && <div style={{ marginBottom:"0.75rem" }}><PFRing pf={Number(powerFactor)} /></div>}

      {/* Sparkline */}
      <div style={{ height:"36px", margin:"0 -0.25rem" }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={spark} margin={{top:2,right:0,left:0,bottom:0}}>
            <defs>
              <linearGradient id={`sg-${meterId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor={isActive?"var(--blue)":"var(--text-5)"} stopOpacity={0.15} />
                <stop offset="100%" stopColor={isActive?"var(--blue)":"var(--text-5)"} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="v"
              stroke={isActive?"var(--blue)":"var(--text-5)"} strokeWidth={1.5}
              fill={`url(#sg-${meterId})`} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
