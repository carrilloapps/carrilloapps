import type { APIRoute } from "astro"

import { withEdgeCache } from "@/lib/cf-cache"
import { getSiteUrl } from "@/lib/env"
import { getSubstackPosts, SUBSTACK_FEED_MAX } from "@/lib/substack-service"

export const prerender = false

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function inferImageMimeType(url: string): string {
  const cleanUrl = url.split("?")[0]?.toLowerCase() ?? ""
  if (cleanUrl.endsWith(".png")) return "image/png"
  if (cleanUrl.endsWith(".webp")) return "image/webp"
  return "image/jpeg"
}

export const GET: APIRoute = async ({ request }) => {
  return withEdgeCache(request, 1800, async () => {
    const site = getSiteUrl()
    const posts = await getSubstackPosts(SUBSTACK_FEED_MAX)

    const items = posts
      .map(
        (post) => `    <item>
      <title>${esc(post.title)}</title>
      <link>${esc(post.url)}</link>
      <guid isPermaLink="true">${esc(post.url)}</guid>
      <pubDate>${new Date(post.pubDate).toUTCString()}</pubDate>${
        post.excerpt ? `\n      <description>${esc(post.excerpt)}</description>` : ""
      }${
        post.thumbnail
          ? `\n      <enclosure url="${esc(post.thumbnail)}" length="0" type="${inferImageMimeType(post.thumbnail)}" />`
          : ""
      }
    </item>`,
      )
      .join("\n")

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Junior Carrillo — Fintech, pagos y liderazgo técnico</title>
    <link>${site}</link>
    <atom:link href="${site}/rss.xml" rel="self" type="application/rss+xml" />
    <description>Artículos de Junior Carrillo sobre desarrollo de software, fintech, sistemas de pago y liderazgo técnico.</description>
    <language>es-CO</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`

    return new Response(xml, {
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, max-age=0, s-maxage=1800, stale-while-revalidate=86400",
      },
    })
  })
}
