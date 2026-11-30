"use client"

import { useEffect } from "react"

/**
 * Scroll reset on initial navigation when no hash anchor is present.
 */
export function ScrollToTop() {
  useEffect(() => {
    if (window.location.hash) return
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "smooth" })
    })
  }, [])

  return null
}
