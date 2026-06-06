/**
 * Auth headers hook — now uses cookie-based auth.
 * Cookies are sent automatically, so no explicit headers needed.
 * Kept for backward compatibility with hooks that call getAuthHeaders().
 */
"use client"

export function getAuthHeaders(): Record<string, string> {
  // With cookie-based JWT auth, the browser sends the cookie automatically.
  // No additional headers needed.
  return {}
}
