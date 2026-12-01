import type { APIRoute } from "astro"
import { getSiteUrl } from "@/lib/env"

export const prerender = true

export const GET: APIRoute = () => {
  const baseUrl = getSiteUrl()
  const body = `User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Disallow: /private/

Sitemap: ${baseUrl}/sitemap.xml
Sitemap: https://api.carrillo.app/sitemap.xml
# AI / LLM discovery: ${baseUrl}/llms.txt and ${baseUrl}/llms-full.txt
`
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  })
}
