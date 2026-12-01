import { PUBLIC_CORS_HEADERS, SECURITY_HEADERS, withWorkerCache } from "./http.js"

const CHILD_SITEMAPS = [
  "https://carrillo.app/sitemap.xml",
  "https://blog.carrillo.app/sitemap.xml",
]

function extractLatestLastmod(xml) {
  const matches = xml.matchAll(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/g)
  let latestMs = -1
  let latestIso = null

  for (const match of matches) {
    const ms = Date.parse(match[1])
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
 * and blog.carrillo.app with 30-minute Cloudflare Edge caching.
 */
export async function handleSitemapIndex(request, ctx) {
  return withWorkerCache(request, ctx, "sitemap-v1", async () => {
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

    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
        ...PUBLIC_CORS_HEADERS,
        ...SECURITY_HEADERS,
      },
    })
  })
}
