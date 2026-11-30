/**
 * Cloudflare Edge Cache helper for server endpoints.
 *
 * Uses `caches.default` when running in Cloudflare Workers (identical to
 * `workers/api/src/index.js`), and falls back cleanly to direct execution in
 * local Node dev / Vitest where the Cache API is absent.
 */

interface CloudflareCacheStorage {
  default?: Cache
}

function getEdgeCache(): Cache | null {
  const globalCaches = (globalThis as unknown as { caches?: CloudflareCacheStorage }).caches
  return globalCaches?.default ?? null
}

/**
 * Wraps a JSON-producing server handler with Cloudflare Edge caching.
 * Only 2xx responses are cached so transient upstream failures are never pinned.
 */
export async function withEdgeCache(
  request: Request,
  ttlSeconds: number,
  compute: () => Promise<Response>,
  staleWhileRevalidateSeconds = 86400,
): Promise<Response> {
  const cache = getEdgeCache()
  const cacheKey = new Request(request.url, { method: "GET" })

  if (cache) {
    const cached = await cache.match(cacheKey)
    if (cached) return cached
  }

  const response = await compute()

  if (response.ok) {
    const headers = new Headers(response.headers)
    if (!headers.has("Cache-Control")) {
      headers.set(
        "Cache-Control",
        `public, max-age=0, s-maxage=${ttlSeconds}, stale-while-revalidate=${staleWhileRevalidateSeconds}`,
      )
    }
    const cacheable = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })

    if (cache) {
      try {
        await cache.put(cacheKey, cacheable.clone())
      } catch {
        // Ignore cache write failures so the live response still succeeds.
      }
    }
    return cacheable
  }

  return response
}
