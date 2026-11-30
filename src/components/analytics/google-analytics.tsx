"use client"

import { useEffect, useState, useCallback } from "react"

import { CONSENT_CHANGED_EVENT, hasAnalyticsConsent } from "@/lib/cookie-consent"
import { publicEnv } from "@/lib/env"

function GoogleAnalyticsContent() {
  const [hasConsent, setHasConsent] = useState(false)
  const [scriptsLoaded, setScriptsLoaded] = useState(false)
  const gaId = publicEnv.GA_MEASUREMENT_ID

  const loadGoogleAnalytics = useCallback(() => {
    if (!gaId || typeof window === "undefined") return

    const script = document.createElement("script")
    script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`
    script.async = true
    document.head.appendChild(script)

    window.dataLayer = window.dataLayer || []
    function gtag(...args: unknown[]) {
      window.dataLayer.push(args)
    }
    window.gtag = gtag as typeof window.gtag
    window.gtag("js", new Date())
    window.gtag("config", gaId, {
      page_path: window.location.pathname + window.location.search,
      send_page_view: true,
    })
  }, [gaId])

  useEffect(() => {
    const checkConsent = () => {
      const granted = hasAnalyticsConsent()

      if (granted) {
        if (gaId) {
          ;(window as unknown as Record<string, boolean>)[`ga-disable-${gaId}`] = false
        }
        setHasConsent(true)
        if (!scriptsLoaded) {
          loadGoogleAnalytics()
          setScriptsLoaded(true)
        }
        return
      }

      if (gaId) {
        ;(window as unknown as Record<string, boolean>)[`ga-disable-${gaId}`] = true
      }
      setHasConsent(false)
    }

    checkConsent()

    const handleConsentChange = () => checkConsent()
    window.addEventListener(CONSENT_CHANGED_EVENT, handleConsentChange)

    return () => {
      window.removeEventListener(CONSENT_CHANGED_EVENT, handleConsentChange)
    }
  }, [scriptsLoaded, loadGoogleAnalytics, gaId])

  useEffect(() => {
    if (!gaId || !hasConsent || !scriptsLoaded) return

    const url = window.location.pathname + window.location.search
    if (typeof window.gtag !== "undefined") {
      window.gtag("config", gaId, {
        page_path: url,
      })
    }
  }, [gaId, hasConsent, scriptsLoaded])

  return null
}

export function GoogleAnalytics() {
  return <GoogleAnalyticsContent />
}

declare global {
  interface Window {
    gtag: (
      command: "config" | "event" | "js" | "set",
      targetId: string | Date,
      config?: Record<string, unknown>,
    ) => void
    dataLayer: unknown[]
  }
}
