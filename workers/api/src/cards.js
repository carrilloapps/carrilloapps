import { BLOG_FEED_URL, fetchRssItems } from "./feeds.js"
import { escapeXml, PUBLIC_CORS_HEADERS, SECURITY_HEADERS, withWorkerCache } from "./http.js"

function formatShortDate(iso) {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  return `${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

function truncate(text, max = 66) {
  if (text.length <= max) return text
  return `${text.slice(0, max - 1).trimEnd()}…`
}

/**
 * Dynamic Graphite & Signal SVG card listing the latest 4 Substack articles
 * for embedding in GitHub profile READMEs (30-min Edge cache).
 */
export async function handleWritingCard(request, ctx) {
  return withWorkerCache(request, ctx, "writing-card-v1", async () => {
    let posts = []
    try {
      posts = await fetchRssItems(BLOG_FEED_URL, 4)
    } catch {
      posts = []
    }

    const width = 680
    const rowHeight = 34
    const headerHeight = 46
    const footerHeight = 28
    const count = Math.max(posts.length, 1)
    const height = headerHeight + count * rowHeight + footerHeight

    const rows =
      posts.length > 0
        ? posts
            .map((post, idx) => {
              const y = headerHeight + idx * rowHeight + 22
              const tag = post.audioUrl ? "PODCAST" : "POST"
              const tagColor = post.audioUrl ? "#3bc9db" : "#ff4f42"
              const title = escapeXml(truncate(post.title, 62))
              const date = escapeXml(formatShortDate(post.datePublished))
              const divider =
                idx > 0
                  ? `<line x1="20" y1="${headerHeight + idx * rowHeight}" x2="${width - 20}" y2="${headerHeight + idx * rowHeight}" stroke="#232d39" stroke-width="1"/>`
                  : ""

              return `${divider}
  <rect x="20" y="${y - 12}" width="64" height="17" rx="3" fill="${tagColor}" fill-opacity="0.16" stroke="${tagColor}" stroke-opacity="0.45"/>
  <text x="52" y="${y}" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="9.5" font-weight="600" fill="${tagColor}">${tag}</text>
  <text x="96" y="${y}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" font-size="13" font-weight="500" fill="#f2f4f7">${title}</text>
  <text x="${width - 20}" y="${y}" text-anchor="end" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="11" fill="#8b97a6">${date}</text>`
            })
            .join("\n")
        : `<text x="20" y="${headerHeight + 22}" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" font-size="13" fill="#8b97a6">Read all articles at blog.carrillo.app</text>`

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Latest writing on blog.carrillo.app">
  <title>Latest writing on blog.carrillo.app</title>
  <rect width="${width}" height="${height}" rx="8" fill="#101820"/>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="7.5" fill="none" stroke="#263240"/>
  <text x="20" y="29" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="11.5" font-weight="600" letter-spacing="0.08em" fill="#ff4f42">LATEST ON BLOG.CARRILLO.APP</text>
  <text x="${width - 20}" y="29" text-anchor="end" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="10.5" fill="#8b97a6">SUBSTACK · LIVE</text>
  <line x1="20" y1="${headerHeight - 2}" x2="${width - 20}" y2="${headerHeight - 2}" stroke="#263240" stroke-width="1"/>
${rows}
  <text x="20" y="${height - 10}" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="10" fill="#6f7c8c">carrillo.app · api.carrillo.app/card/writing.svg</text>
</svg>`

    return new Response(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
        ...PUBLIC_CORS_HEADERS,
        ...SECURITY_HEADERS,
      },
    })
  })
}
