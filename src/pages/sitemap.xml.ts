import type { APIRoute } from "astro"
import { getSiteUrl } from "@/lib/env"
import { SERVICES } from "@/lib/data/services"

export const prerender = true

interface SitemapEntry {
  url: string
  changefreq: string
  priority: string
}

export const GET: APIRoute = () => {
  const baseUrl = getSiteUrl()
  const lastmod = new Date().toISOString()

  const entries: SitemapEntry[] = [
    { url: baseUrl, changefreq: "weekly", priority: "1.0" },
    { url: `${baseUrl}/sobre-mi`, changefreq: "monthly", priority: "0.9" },
    { url: `${baseUrl}/servicios`, changefreq: "weekly", priority: "0.9" },
    ...SERVICES.map((service) => ({
      url: `${baseUrl}/servicios/${service.slug}`,
      changefreq: "monthly",
      priority: "0.8",
    })),
    { url: `${baseUrl}/recursos`, changefreq: "weekly", priority: "0.8" },
    { url: `${baseUrl}/blog`, changefreq: "weekly", priority: "0.8" },
    { url: `${baseUrl}/contacto`, changefreq: "monthly", priority: "0.7" },
    { url: `${baseUrl}/agendamiento`, changefreq: "monthly", priority: "0.7" },
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries
  .map(
    (entry) => `  <url>
    <loc>${entry.url}</loc>
    <xhtml:link rel="alternate" hreflang="es-CO" href="${entry.url}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${entry.url}" />
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>`

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}
