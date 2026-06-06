"use client"

import { ReactNode } from "react"

interface ChartCardProps {
  title:       string
  subtitle?:   string
  action?:     ReactNode
  children:    ReactNode
  loading?:    boolean
  height?:     string | number
}

export function ChartCard({ title, subtitle, action, children, loading, height = 280 }: ChartCardProps) {
  return (
    <div className="sycon-card" style={{ padding:"1.375rem" }}>
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:"1.25rem", gap:"1rem" }}>
        <div>
          <div style={{ fontFamily:"Inter, sans-serif", fontWeight:600, fontSize:"0.875rem", color:"var(--text)", marginBottom:"0.2rem" }}>{title}</div>
          {subtitle && <div style={{ fontSize:"0.7rem", color:"var(--text-3)" }}>{subtitle}</div>}
        </div>
        {action && <div style={{ flexShrink:0 }}>{action}</div>}
      </div>
      {loading ? (
        <div className="skeleton" style={{ height, borderRadius:"0.5rem" }} />
      ) : (
        <div style={{ height }}>{children}</div>
      )}
    </div>
  )
}
