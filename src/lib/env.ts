/**
 * Environment variables configuration and validation.
 * Centralizes all env access across Astro (import.meta.env), Cloudflare Workers,
 * Node build-time prerendering, and Vitest.
 */

function readEnv(primary: string, fallback?: string): string | undefined {
  const metaEnv =
    typeof import.meta !== "undefined" && import.meta.env
      ? (import.meta.env as Record<string, string | boolean | undefined>)
      : undefined

  const fromMeta = metaEnv?.[primary] ?? (fallback ? metaEnv?.[fallback] : undefined)
  if (typeof fromMeta === "string" && fromMeta.length > 0) return fromMeta

  if (typeof process !== "undefined" && process.env) {
    const fromProcess = process.env[primary] ?? (fallback ? process.env[fallback] : undefined)
    if (typeof fromProcess === "string" && fromProcess.length > 0) return fromProcess
  }

  return undefined
}

// Public environment variables (exposed to the browser)
export const publicEnv = {
  SITE_URL: readEnv("PUBLIC_SITE_URL", "NEXT_PUBLIC_SITE_URL") || "http://localhost:3000",
  BASE_URL:
    readEnv("PUBLIC_BASE_URL", "NEXT_PUBLIC_BASE_URL") ||
    readEnv("PUBLIC_SITE_URL", "NEXT_PUBLIC_SITE_URL") ||
    "http://localhost:3000",
  DISQUS_SHORTNAME:
    readEnv("PUBLIC_DISQUS_SHORTNAME", "NEXT_PUBLIC_DISQUS_SHORTNAME") || "juniorcarrillo",
  // Destination number for all lead forms (WhatsApp deep links). Digits only;
  // the whatsapp helper sanitizes any formatting.
  WHATSAPP_PHONE: readEnv("PUBLIC_WHATSAPP_PHONE", "NEXT_PUBLIC_WHATSAPP_PHONE") || "573003328389",
  // Cloudflare Turnstile site key for the contact form. Empty disables the widget.
  TURNSTILE_SITE_KEY: readEnv("PUBLIC_TURNSTILE_SITE_KEY", "NEXT_PUBLIC_TURNSTILE_SITE_KEY") || "",
  GA_MEASUREMENT_ID: readEnv("PUBLIC_GA_MEASUREMENT_ID", "NEXT_PUBLIC_GA_MEASUREMENT_ID") || "",
  CLARITY_PROJECT_ID: readEnv("PUBLIC_CLARITY_PROJECT_ID", "NEXT_PUBLIC_CLARITY_PROJECT_ID") || "",
} as const

// Private environment variables (server-side only)
export const privateEnv = {
  DISQUS_API_KEY: readEnv("DISQUS_API_KEY"),
  DISQUS_API_SECRET: readEnv("DISQUS_API_SECRET"),
  DISQUS_ACCESS_TOKEN: readEnv("DISQUS_ACCESS_TOKEN"),
} as const

// Runtime environment flags (Cloudflare Workers / Astro)
export const runtimeEnv = {
  IS_CLOUDFLARE: readEnv("CF_PAGES") === "1" || readEnv("CLOUDFLARE") === "1",
  CF_PAGES_URL: readEnv("CF_PAGES_URL"),
  CF_PAGES_BRANCH: readEnv("CF_PAGES_BRANCH"),
} as const

/**
 * Get the base URL for the application.
 * Handles local dev, preview deployments, and production.
 */
export function getBaseUrl(): string {
  if (publicEnv.SITE_URL && publicEnv.SITE_URL !== "http://localhost:3000") {
    return publicEnv.SITE_URL.replace(/\/+$/, "")
  }

  if (runtimeEnv.CF_PAGES_URL) {
    return runtimeEnv.CF_PAGES_URL.replace(/\/+$/, "")
  }

  return "http://localhost:3000"
}

export function getSiteUrl(): string {
  return getBaseUrl()
}

export function isProduction(): boolean {
  const mode = readEnv("MODE", "NODE_ENV")
  return mode === "production"
}

export function isDevelopment(): boolean {
  const mode = readEnv("MODE", "NODE_ENV")
  return mode === "development"
}

export function isPreview(): boolean {
  return Boolean(runtimeEnv.CF_PAGES_BRANCH && runtimeEnv.CF_PAGES_BRANCH !== "main")
}

export function validateEnvironmentVariables(): void {
  const errors: string[] = []

  if (!publicEnv.DISQUS_SHORTNAME) {
    errors.push("PUBLIC_DISQUS_SHORTNAME is required for blog comments")
  }

  if (!privateEnv.DISQUS_API_KEY && isProduction()) {
    console.warn("DISQUS_API_KEY is not set. Advanced Disqus features will be disabled.")
  }

  if (errors.length > 0) {
    throw new Error(`Environment validation failed:\n${errors.join("\n")}`)
  }
}

export const env = {
  ...publicEnv,
  ...privateEnv,
  ...runtimeEnv,
  getBaseUrl,
  getSiteUrl,
  isProduction,
  isDevelopment,
  isPreview,
  validateEnvironmentVariables,
} as const

export type PublicEnv = typeof publicEnv
export type PrivateEnv = typeof privateEnv
export type RuntimeEnv = typeof runtimeEnv
export type Env = typeof env
