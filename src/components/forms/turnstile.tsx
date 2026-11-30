"use client"

import { useEffect, useId, useRef, useState } from "react"

import { publicEnv } from "@/lib/env"
import { Eyebrow } from "@/components/ui/eyebrow"

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string
          theme?: "light" | "dark" | "auto"
          language?: string
          callback: (token: string) => void
          "expired-callback"?: () => void
          "error-callback"?: () => void
        },
      ) => string
      remove: (id: string) => void
      reset: (id?: string) => void
    }
  }
}

interface TurnstileProps {
  /** Fires with the token, or with "" when it expires or fails. */
  onVerify: (token: string) => void
  className?: string
}

const TURNSTILE_SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

export function Turnstile({ onVerify, className = "" }: TurnstileProps) {
  const siteKey = publicEnv.TURNSTILE_SITE_KEY
  const [ready, setReady] = useState(
    () => typeof window !== "undefined" && Boolean(window.turnstile),
  )
  const hostRef = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)
  const reactId = useId()

  useEffect(() => {
    if (!siteKey || ready || typeof document === "undefined") return

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`,
    )
    if (existing) {
      if (window.turnstile) {
        setReady(true)
        return
      }
      const onLoad = () => setReady(true)
      existing.addEventListener("load", onLoad)
      return () => existing.removeEventListener("load", onLoad)
    }

    const script = document.createElement("script")
    script.src = TURNSTILE_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.addEventListener("load", () => setReady(true), { once: true })
    document.head.appendChild(script)
  }, [siteKey, ready])

  useEffect(() => {
    if (!siteKey || !ready || !hostRef.current || widgetId.current) return

    widgetId.current =
      window.turnstile?.render(hostRef.current, {
        sitekey: siteKey,
        theme: "dark",
        language: "es",
        callback: (token) => onVerify(token),
        "expired-callback": () => onVerify(""),
        "error-callback": () => onVerify(""),
      }) ?? null

    return () => {
      if (widgetId.current) window.turnstile?.remove(widgetId.current)
      widgetId.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteKey, ready])

  if (!siteKey) return null

  return (
    <div className={className}>
      <Eyebrow as="p">Verificación</Eyebrow>
      <div ref={hostRef} id={`turnstile-${reactId}`} className="mt-3" />
    </div>
  )
}

/** True when the captcha is configured, so a form can require its token. */
export const isTurnstileEnabled = () => !!publicEnv.TURNSTILE_SITE_KEY
