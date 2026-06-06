"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { LayoutDashboard, Zap, Bell, BarChart3, Settings, LogOut, ChevronRight, Search, Shield, ChevronDown } from "lucide-react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import { motion, AnimatePresence } from "framer-motion"

const NAV = [
  { name:"Dashboard",href:"/dashboard",icon:LayoutDashboard,desc:"Overview"       },
  { name:"Meters",   href:"/meters",   icon:Zap,            desc:"Infrastructure" },
  { name:"Reports",  href:"/reports",  icon:BarChart3,       desc:"Analytics"      },
  { name:"Alerts",   href:"/alerts",   icon:Bell,            desc:"Monitoring"     },
  { name:"Settings", href:"/settings", icon:Settings,        desc:"Configuration"  },
]
const ADMIN_NAV = [{ name:"Admin",href:"/admin",icon:Shield,desc:"Administration" }]

export default function DashboardLayout({ children }: { children:React.ReactNode }) {
  const { user, isLoading, logout: authLogout } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [userOpen,  setUserOpen]  = useState(false)
  const router   = useRouter()
  const pathname = usePathname()
  const { toast }  = useToast()
  const dropRef  = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setUserOpen(false)
    }
    document.addEventListener("mousedown", fn)
    return () => document.removeEventListener("mousedown", fn)
  }, [])

  const logout = async () => {
    await authLogout()
    toast({ title:"Signed out" })
    router.push("/login")
  }

  const isAdmin  = user?.role === "Admin"
  const navItems = [...NAV, ...(isAdmin ? ADMIN_NAV : [])]
  const sw       = collapsed ? 64 : 224
  const userName = user?.name ?? "User"
  const userRole = user?.role ?? "Viewer"
  const initials = userName.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:"transparent" }}>

      {/* ── SIDEBAR ── */}
      <aside style={{
        position:"fixed", inset:"0 auto 0 0", zIndex:50, width:sw,
        background:"rgba(15, 23, 42, 0.4)", backdropFilter:"blur(24px)", WebkitBackdropFilter:"blur(24px)",
        borderRight:"1px solid var(--sb-border)",
        display:"flex", flexDirection:"column",
        transition:"width .22s cubic-bezier(.4,0,.2,1)", overflow:"hidden",
        boxShadow:"10px 0 30px rgba(0,0,0,0.2)"
      }}>

        {/* Brand */}
        <div style={{ height:"3.5rem", padding:"0 0.875rem", display:"flex", alignItems:"center", justifyContent:"space-between", borderBottom:"1px solid var(--sb-border)", flexShrink:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:"0.5rem", minWidth:0, overflow:"hidden" }}>
            <div style={{ width:"1.875rem", height:"1.875rem", borderRadius:"0.4rem", background:"rgba(59,130,246,0.18)", border:"1px solid rgba(59,130,246,0.3)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              <Zap size={13} color="#60A5FA" />
            </div>
            {!collapsed && (
              <div style={{ overflow:"hidden" }}>
                <div style={{ fontFamily:"Sora,sans-serif", fontWeight:700, fontSize:"0.875rem", color:"var(--card-alt)", whiteSpace:"nowrap" }}>Sycon</div>
                <div style={{ fontSize:"0.55rem", color:"var(--text-3)", letterSpacing:"0.1em", textTransform:"uppercase" }}>Energy Platform</div>
              </div>
            )}
          </div>
          <button onClick={() => setCollapsed(!collapsed)} style={{ width:"1.5rem", height:"1.5rem", display:"flex", alignItems:"center", justifyContent:"center", background:"none", border:"none", cursor:"pointer", color:"var(--text-3)", flexShrink:0 }}>
            <ChevronRight size={12} style={{ transform:collapsed?"rotate(0)":"rotate(180deg)", transition:"transform .2s" }} />
          </button>
        </div>

        {/* Nav label */}
        {!collapsed && (
          <div style={{ padding:"1rem 1rem 0.35rem", fontSize:"0.58rem", fontWeight:700, letterSpacing:"0.12em", textTransform:"uppercase", color:"var(--text-2)" }}>Menu</div>
        )}

        {/* Nav items */}
        <nav style={{ flex:1, padding:"0.3rem 0.5rem", display:"flex", flexDirection:"column", gap:2, overflowY:"auto" }}>
          {navItems.map(item => {
            const active = pathname === item.href
            return (
              <Link key={item.name} href={item.href} className={`nav-link${active?" active":""}`}
                style={{ justifyContent:collapsed?"center":undefined, position:"relative" }}
                title={collapsed ? item.name : undefined}>
                <item.icon size={15} style={{ flexShrink:0, opacity:active?1:0.45 }} />
                {!collapsed && (
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:"0.8125rem" }}>{item.name}</div>
                  </div>
                )}
                {!collapsed && active && (
                  <span style={{ width:"5px", height:"5px", borderRadius:"50%", background:"var(--blue-l)", flexShrink:0 }} />
                )}
              </Link>
            )
          })}
        </nav>

        {/* System health */}
        {!collapsed && (
          <div style={{ margin:"0 0.625rem 0.625rem", padding:"0.75rem", background:"rgba(22,163,74,0.08)", border:"1px solid rgba(22,163,74,0.15)", borderRadius:"0.625rem" }}>
            <div style={{ display:"flex", alignItems:"center", gap:"0.4rem", marginBottom:"0.2rem" }}>
              <span style={{ width:"6px", height:"6px", borderRadius:"50%", background:"#22C55E", flexShrink:0 }} className="pulse-dot" />
              <span style={{ fontSize:"0.7rem", fontWeight:600, color:"#22C55E" }}>Systems Online</span>
            </div>
            <div style={{ fontSize:"0.6rem", color:"var(--text-3)" }}>PostgreSQL · Live</div>
          </div>
        )}

        {/* User */}
        <div style={{ borderTop:"1px solid var(--sb-border)", padding:"0.625rem 0.5rem", flexShrink:0 }}>
          {!collapsed && (
            <div style={{ display:"flex", alignItems:"center", gap:"0.5rem", padding:"0.5rem 0.625rem", borderRadius:"0.5rem", background:"rgba(148,163,184,0.05)", marginBottom:"0.3rem" }}>
              <div style={{ width:"1.875rem", height:"1.875rem", borderRadius:"50%", background:"linear-gradient(135deg,rgba(59,130,246,0.3),rgba(99,102,241,0.3))", border:"1px solid rgba(59,130,246,0.3)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"0.7rem", fontWeight:700, color:"#93C5FD", flexShrink:0 }}>
                {initials}
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:"0.78rem", fontWeight:600, color:"var(--border-c)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{userName}</div>
                <div style={{ fontSize:"0.6rem", color:"var(--text-3)", textTransform:"capitalize" }}>{userRole}</div>
              </div>
            </div>
          )}
          <button onClick={logout} className="nav-link" style={{ width:"100%", background:"none", border:"none", cursor:"pointer", justifyContent:collapsed?"center":undefined, color:"var(--red)" }}
            onMouseEnter={e=>(e.currentTarget.style.background="rgba(239,68,68,0.08)")}
            onMouseLeave={e=>(e.currentTarget.style.background="transparent")}>
            <LogOut size={14} />
            {!collapsed && <span style={{ fontSize:"0.8rem" }}>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <div style={{ flex:1, marginLeft:sw, transition:"margin-left .22s cubic-bezier(.4,0,.2,1)", display:"flex", flexDirection:"column", minWidth:0 }}>

        {/* Topbar */}
        <header style={{ height:"4rem", flexShrink:0, position:"sticky", top:0, zIndex:30, background:"rgba(10, 14, 23, 0.45)", backdropFilter:"blur(24px)", WebkitBackdropFilter:"blur(24px)", borderBottom:"1px solid rgba(255,255,255,0.03)", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 2rem", boxShadow:"0 4px 30px rgba(0,0,0,0.15)" }}>

          {/* Breadcrumb */}
          <div style={{ display:"flex", alignItems:"center", gap:"0.375rem" }}>
            <span style={{ fontSize:"0.72rem", color:"var(--text-5)" }}>Sycon</span>
            {pathname.split("/").filter(Boolean).map((seg,i,arr) => (
              <span key={seg} style={{ display:"flex", alignItems:"center", gap:"0.375rem" }}>
                <ChevronRight size={10} color="var(--text-5)" />
                <span style={{ fontSize:"0.75rem", fontWeight:i===arr.length-1?600:400, color:i===arr.length-1?"var(--text)":"var(--text-4)", textTransform:"capitalize" }}>{seg}</span>
              </span>
            ))}
          </div>

          {/* Search */}
          <div style={{ position:"relative" }}>
            <Search size={12} style={{ position:"absolute", left:"0.625rem", top:"50%", transform:"translateY(-50%)", color:"var(--text-4)", pointerEvents:"none" }} />
            <input className="search-input" placeholder="Search meters, reports…" />
          </div>

          {/* Right actions */}
          <div style={{ display:"flex", alignItems:"center", gap:"0.5rem" }}>
            <button className="icon-btn" style={{ position:"relative" }}>
              <Bell size={14} />
              <div className="notif-dot" />
            </button>

            <div ref={dropRef} style={{ position:"relative" }}>
              <button onClick={() => setUserOpen(!userOpen)}
                style={{ width:"2.125rem", height:"2.125rem", borderRadius:"50%", background:"linear-gradient(135deg, rgba(59,130,246,0.15), rgba(139,92,246,0.15))", border:"1.5px solid rgba(59,130,246,0.3)", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", fontSize:"0.75rem", fontWeight:700, color:"var(--blue-l)", transition:"all .2s ease" }}
                onMouseEnter={e=>(e.currentTarget.style.boxShadow="0 0 15px rgba(59,130,246,0.3)")}
                onMouseLeave={e=>(e.currentTarget.style.boxShadow="none")}>
                {initials}
              </button>
              {userOpen && (
                <div style={{ position:"absolute", top:"calc(100% + 0.75rem)", right:0, zIndex:100, background:"rgba(17,24,39,0.85)", backdropFilter:"blur(16px)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:"0.75rem", minWidth:"185px", boxShadow:"0 8px 32px rgba(0,0,0,0.3), 0 2px 8px rgba(0,0,0,0.2)", overflow:"hidden" }}>
                  <div style={{ padding:"0.75rem 1rem", borderBottom:"1px solid rgba(255,255,255,0.05)", background:"rgba(255,255,255,0.02)" }}>
                    <div style={{ fontSize:"0.8rem", fontWeight:600, color:"var(--text)" }}>{userName}</div>
                    <div style={{ fontSize:"0.68rem", color:"var(--text-4)" }}>{userRole}{user?.orgId ? ` · Org ${user.orgId}` : ""}</div>
                  </div>
                  {[{label:"Settings",href:"/settings"},{label:"Alerts",href:"/alerts"}].map(m=>(
                    <Link key={m.label} href={m.href} onClick={()=>setUserOpen(false)}
                      style={{ display:"block", padding:"0.55rem 1rem", fontSize:"0.8rem", color:"var(--text-2)", textDecoration:"none" }}
                      onMouseEnter={e=>(e.currentTarget.style.background="var(--card-alt)")}
                      onMouseLeave={e=>(e.currentTarget.style.background="transparent")}>
                      {m.label}
                    </Link>
                  ))}
                  <div style={{ borderTop:"1px solid rgba(255,255,255,0.05)" }}>
                    <button onClick={logout} style={{ display:"block", width:"100%", textAlign:"left", padding:"0.55rem 1rem", fontSize:"0.8rem", color:"var(--red)", background:"none", border:"none", cursor:"pointer" }}
                      onMouseEnter={e=>(e.currentTarget.style.background="var(--red-bg)")}
                      onMouseLeave={e=>(e.currentTarget.style.background="transparent")}>
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page */}
        <AnimatePresence mode="wait">
          <motion.main
            key={pathname}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            style={{ flex:1, padding:"1.75rem 1.75rem 3rem", overflowX:"hidden" }}
          >
            {children}
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  )
}
