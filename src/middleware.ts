import { defineMiddleware } from "astro:middleware"

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://static.cloudflareinsights.com https://challenges.cloudflare.com https://www.googletagmanager.com https://www.google-analytics.com https://*.clarity.ms https://*.disqus.com https://*.disquscdn.com https://app.cal.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://*.disquscdn.com",
  "img-src 'self' data: blob: https: https://substack.com https://*.substack.com https://www.google-analytics.com https://www.googletagmanager.com https://*.disqus.com https://*.disquscdn.com https://referrer.disqus.com",
  "font-src 'self' data: https://fonts.gstatic.com https://*.disquscdn.com",
  "connect-src 'self' https://substack.com https://*.substack.com https://api.github.com https://gitlab.com https://*.cloudflareinsights.com https://www.google-analytics.com https://analytics.google.com https://*.clarity.ms https://*.disqus.com https://*.disquscdn.com https://app.cal.com https://api.cal.com",
  "frame-src 'self' https://challenges.cloudflare.com https://disqus.com https://*.disqus.com https://app.cal.com https://cal.com",
  "media-src 'self' https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ")

export const onRequest = defineMiddleware(async (context, next) => {
  const url = new URL(context.request.url)
  if (url.hostname === "www.carrillo.app") {
    url.protocol = "https:"
    url.hostname = "carrillo.app"
    return Response.redirect(url.toString(), 301)
  }

  const response = await next()
  const headers = new Headers(response.headers)

  if (!headers.has("Content-Security-Policy")) {
    headers.set("Content-Security-Policy", CSP_HEADER)
  }
  if (!headers.has("Strict-Transport-Security")) {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload")
  }
  if (!headers.has("X-Frame-Options")) {
    headers.set("X-Frame-Options", "DENY")
  }
  if (!headers.has("X-Content-Type-Options")) {
    headers.set("X-Content-Type-Options", "nosniff")
  }
  if (!headers.has("Referrer-Policy")) {
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  }
  if (!headers.has("Permissions-Policy")) {
    headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), interest-cohort=(), browsing-topics=(), payment=(), usb=(), serial=(), bluetooth=()",
    )
  }
  if (!headers.has("X-XSS-Protection")) {
    headers.set("X-XSS-Protection", "0")
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
})
