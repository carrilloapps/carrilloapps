/**
 * Shared HTTP, Edge Cache, and XML/SVG escaping helpers for api.carrillo.app.
 */

export const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Proxied-By": "api.carrillo.app",
}

export const PUBLIC_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
}

export function buildCacheKey(request, version = "v1") {
  const url = new URL(request.url)
  url.searchParams.sort()
  const separator = url.search ? "&" : "?"
  return new Request(`${url.origin}${url.pathname}${url.search}${separator}_cv=${version}`, {
    method: "GET",
  })
}

export async function withWorkerCache(request, ctx, version, compute) {
  const cache = caches.default
  const cacheKey = buildCacheKey(request, version)

  const cached = await cache.match(cacheKey)
  if (cached) {
    return cached
  }

  const response = await compute()
  if (response.ok) {
    ctx.waitUntil(cache.put(cacheKey, response.clone()))
  }
  return response
}

export function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
}

export function jsonResponse(payload, options = {}) {
  const { status = 200, cacheControl = "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400" } =
    options
  return new Response(JSON.stringify(payload, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cacheControl,
      ...PUBLIC_CORS_HEADERS,
      ...SECURITY_HEADERS,
    },
  })
}
