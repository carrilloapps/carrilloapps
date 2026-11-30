import type { APIRoute } from "astro"
import { getSiteUrl } from "@/lib/env"

export const prerender = true

export const GET: APIRoute = () => {
  const baseUrl = getSiteUrl()
  const body = `User-Agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Disallow: /_astro/
Disallow: /private/

Host: ${baseUrl}
Sitemap: ${baseUrl}/sitemap.xml
# AI / LLM discovery: ${baseUrl}/llms.txt and ${baseUrl}/llms-full.txt
`
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  })
}
