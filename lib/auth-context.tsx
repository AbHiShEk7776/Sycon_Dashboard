"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from "react"

interface AuthUser {
  id:      number
  name:    string
  email:   string
  role:    "Admin" | "Manager" | "Viewer"
  orgId:   number | null
  orgIds:  number[]
  isAdmin: boolean
}

interface AuthContextType {
  user:       AuthUser | null
  isLoading:  boolean
  isAuthenticated: boolean
  login:      (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout:     () => Promise<void>
  refetch:    () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  login: async () => ({ success: false }),
  logout: async () => {},
  refetch: async () => {},
})

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser]           = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchMe = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/auth/me")
      if (!res.ok) {
        setUser(null)
        return
      }
      const json = await res.json()
      if (json.success && json.data) {
        setUser(json.data)
      } else {
        setUser(null)
      }
    } catch {
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      const json = await res.json()
      if (json.success && json.data?.user) {
        setUser(json.data.user)
        return { success: true }
      }
      return { success: false, error: json.error ?? "Login failed" }
    } catch (err: any) {
      return { success: false, error: err.message ?? "Network error" }
    }
  }

  const logout = async () => {
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" })
    } catch { /* ignore */ }
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      isAuthenticated: !!user,
      login,
      logout,
      refetch: fetchMe,
    }}>
      {children}
    </AuthContext.Provider>
  )
}
