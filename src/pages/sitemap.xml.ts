import type { APIRoute } from "astro"
import { withEdgeCache } from "@/lib/cf-cache"
import { SERVICES } from "@/lib/data/services"
import { getSiteUrl } from "@/lib/env"
import { getSubstackPosts } from "@/lib/substack-service"

export const prerender = false

interface SitemapEntry {
  url: string
  lastmod: string
  changefreq: string
  priority: string
}

function getBuildLastmod(): string {
  return typeof __BUILD_TIMESTAMP__ === "string" && __BUILD_TIMESTAMP__.length > 0
    ? __BUILD_TIMESTAMP__
    : new Date().toISOString()
}

function pickLatestIsoDate(a: string, b: string | null): string {
  if (!b) return a
  const timeA = Date.parse(a)
  const timeB = Date.parse(b)
  if (Number.isNaN(timeB)) return a
  if (Number.isNaN(timeA)) return new Date(timeB).toISOString()
  return timeB > timeA ? new Date(timeB).toISOString() : a
}

export const GET: APIRoute = async ({ request }) => {
  return withEdgeCache(request, 1800, async () => {
    const baseUrl = getSiteUrl()
    const buildLastmod = getBuildLastmod()

    let latestPostDate: string | null = null
    try {
      const [latestPost] = await getSubstackPosts(1)
      latestPostDate = latestPost?.pubDate ?? null
    } catch {
      latestPostDate = null
    }

    const dynamicLastmod = pickLatestIsoDate(buildLastmod, latestPostDate)

    const entries: SitemapEntry[] = [
      { url: baseUrl, lastmod: dynamicLastmod, changefreq: "weekly", priority: "1.0" },
      { url: `${baseUrl}/sobre-mi`, lastmod: buildLastmod, changefreq: "monthly", priority: "0.9" },
      { url: `${baseUrl}/servicios`, lastmod: buildLastmod, changefreq: "weekly", priority: "0.9" },
      ...SERVICES.map((service) => ({
        url: `${baseUrl}/servicios/${service.slug}`,
        lastmod: buildLastmod,
        changefreq: "monthly",
        priority: "0.8",
      })),
      { url: `${baseUrl}/recursos`, lastmod: buildLastmod, changefreq: "weekly", priority: "0.8" },
      { url: `${baseUrl}/blog`, lastmod: dynamicLastmod, changefreq: "weekly", priority: "0.8" },
      { url: `${baseUrl}/contacto`, lastmod: buildLastmod, changefreq: "monthly", priority: "0.7" },
      {
        url: `${baseUrl}/agendamiento`,
        lastmod: buildLastmod,
        changefreq: "monthly",
        priority: "0.7",
      },
    ]

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) => `  <url>
    <loc>${entry.url}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>`

    return new Response(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
      },
    })
  })
}
