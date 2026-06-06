"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/**
 * Root page — simply redirects:
 *   • Authenticated → /dashboard
 *   • Unauthenticated → /login (handled by middleware)
 */
export default function RootPage() {
  const router = useRouter()
  useEffect(() => {
    router.replace("/dashboard")
  }, [router])

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#0a0e1a",
    }}>
      <div style={{
        width: "24px", height: "24px",
        border: "2.5px solid rgba(59,130,246,0.15)",
        borderTopColor: "#3B82F6",
        borderRadius: "50%",
        animation: "spin 0.6s linear infinite",
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
