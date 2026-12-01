const CHILD_SITEMAPS = [
  "https://carrillo.app/sitemap.xml",
  "https://blog.carrillo.app/sitemap.xml",
]

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    const { pathname } = url

    // --- ENRUTADOR ---
    if (pathname === "/sitemap.xml") {
      return handleSitemapIndex(request, ctx)
    }

    if (pathname === "/robots.txt") {
      return handleRobotsTxt()
    }

    if (pathname === "/podcast.xml" || pathname === "/podcast.rss" || pathname === "/podcast") {
      return handlePodcastFeed(request, ctx)
    }

    if (pathname === "/" || pathname === "/health") {
      return new Response(JSON.stringify({ status: "ok", service: "api.carrillo.app" }), {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "X-Content-Type-Options": "nosniff",
        },
      })
    }

    return new Response("Not Found", { status: 404 })
  },
}

/**
 * Robots policy for api.carrillo.app: allows search engines to crawl the
 * unified sitemap index and podcast RSS while keeping API root unindexed.
 */
function handleRobotsTxt() {
  const body = `User-agent: *
Allow: /sitemap.xml
Allow: /podcast.xml
Disallow: /

Sitemap: https://api.carrillo.app/sitemap.xml
`
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
      "X-Content-Type-Options": "nosniff",
    },
  })
}

/**
 * Extracts the most recent valid <lastmod> timestamp from a child sitemap XML.
 */
function extractLatestLastmod(xml) {
  const matches = xml.matchAll(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/g)
  let latestMs = -1
  let latestIso = null

  for (const match of matches) {
    const raw = match[1]
    const ms = Date.parse(raw)
    if (!Number.isNaN(ms) && ms > latestMs) {
      latestMs = ms
      latestIso = new Date(ms).toISOString()
    }
  }

  return latestIso
}

async function fetchChildSitemapLastmod(sitemapUrl) {
  try {
    const res = await fetch(sitemapUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; CarrilloAppSitemapIndex/1.0)",
        Accept: "application/xml, text/xml;q=0.9, */*;q=0.8",
      },
    })
    if (!res.ok) return null
    const xml = await res.text()
    return extractLatestLastmod(xml)
  } catch {
    return null
  }
}

/**
 * Dynamic Cross-Subdomain Sitemap Index (Sitemaps 0.9) combining carrillo.app
 * and blog.carrillo.app with Cloudflare Edge caching (30 min + SWR 24 h).
 */
async function handleSitemapIndex(request, ctx) {
  const url = new URL(request.url)
  const cacheKey = new Request(`${url.origin}${url.pathname}?v=1`, { method: "GET" })
  const cache = caches.default

  const cached = await cache.match(cacheKey)
  if (cached) {
    return cached
  }

  const lastmods = await Promise.all(
    CHILD_SITEMAPS.map((sitemapUrl) => fetchChildSitemapLastmod(sitemapUrl)),
  )

  const entries = CHILD_SITEMAPS.map((sitemapUrl, index) => {
    const lastmod = lastmods[index]
    const lastmodLine = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""
    return `  <sitemap>\n    <loc>${sitemapUrl}</loc>${lastmodLine}\n  </sitemap>`
  }).join("\n")

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</sitemapindex>`

  const response = new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
    },
  })

  ctx.waitUntil(cache.put(cacheKey, response.clone()))
  return response
}

/**
 * Proxy con caché en Cloudflare Edge para el podcast feed de Substack
 */
async function handlePodcastFeed(request, ctx) {
  // Clave de caché versionada para invalidar automáticamente tras cambios
  const url = new URL(request.url)
  const cacheKey = new Request(`${url.origin}${url.pathname}?v=2`, request)
  const cache = caches.default

  // 1. Verificar si está en la caché global de Cloudflare Edge
  let response = await cache.match(cacheKey)
  if (response) {
    return response
  }

  const SUBSTACK_FEED = "https://api.substack.com/feed/podcast/8955345.rss"

  try {
    const upstreamRes = await fetch(SUBSTACK_FEED, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; CarrilloAppPodcastProxy/1.0)",
        Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
      },
    })

    if (!upstreamRes.ok) {
      return new Response(`Error consultando Substack: ${upstreamRes.statusText}`, {
        status: upstreamRes.status,
      })
    }

    let xml = await upstreamRes.text()

    // 2. Reemplazar el correo a m@carrillo.app (<itunes:email> y <webMaster>)
    xml = xml.replaceAll("carrilloapps@substack.com", "m@carrillo.app")

    // 3. Ajustar el self-link del feed a api.carrillo.app
    xml = xml.replaceAll(
      "https://api.substack.com/feed/podcast/8955345.rss",
      "https://api.carrillo.app/podcast.xml",
    )

    // 4. Traducir el CTA de suscripción a español manteniendo el enlace dinámico
    xml = xml.replaceAll(
      "Get full access to Junior Carrillo at blog.carrillo.app/subscribe",
      "Obtén acceso completo al PodCast (Vía La Web) de Junior Carrillo en blog.carrillo.app/subscribe",
    )
    xml = xml.replaceAll(
      "Get full access to Junior Carrillo at ",
      "Obtén acceso completo al PodCast (Vía La Web) de Junior Carrillo en ",
    )

    // 5. Agregar "Visítame en" antes del enlace al blog en la descripción del canal
    xml = xml.replaceAll(
      '<br/><br/><a href="https://blog.carrillo.app?utm_medium=podcast">blog.carrillo.app</a>',
      '<br/><br/>Visítame en <a href="https://blog.carrillo.app?utm_medium=podcast">blog.carrillo.app</a>',
    )
    xml = xml.replaceAll(
      '<br /><br /><a href="https://blog.carrillo.app?utm_medium=podcast">blog.carrillo.app</a>',
      '<br /><br />Visítame en <a href="https://blog.carrillo.app?utm_medium=podcast">blog.carrillo.app</a>',
    )

    // 6. Crear respuesta con cabeceras de caché (15 min en edge, revalidación en segundo plano)
    response = new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=900, s-maxage=900, stale-while-revalidate=86400",
        "Access-Control-Allow-Origin": "*",
        "X-Proxied-By": "api.carrillo.app",
      },
    })

    // Guardar en la caché Edge asíncronamente
    ctx.waitUntil(cache.put(cacheKey, response.clone()))

    return response
  } catch (error) {
    return new Response(`Error interno: ${error.message}`, { status: 502 })
  }
}
