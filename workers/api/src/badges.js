import { BLOG_FEED_URL, PODCAST_FEED_URL, fetchRssItems } from "./feeds.js"
import { escapeXml, PUBLIC_CORS_HEADERS, SECURITY_HEADERS, withWorkerCache } from "./http.js"

const BADGE_COLORS = {
  bgLeft: "#101820",
  bgRight: "#17202b",
  accentPost: "#ff4f42",
  accentPodcast: "#3bc9db",
  textPrimary: "#f2f4f7",
  textDark: "#0b0c0e",
  border: "#2a3542",
}

function truncateLabel(text, maxChars = 48) {
  if (text.length <= maxChars) return text
  return `${text.slice(0, maxChars - 1).trimEnd()}…`
}

function renderSvgBadge(label, value, accentColor) {
  const safeLabel = escapeXml(label)
  const safeValue = escapeXml(truncateLabel(value))

  const leftWidth = Math.max(82, label.length * 7 + 22)
  const rightWidth = Math.max(120, Math.min(420, truncateLabel(value).length * 6.4 + 24))
  const totalWidth = Math.round(leftWidth + rightWidth)
  const leftCenter = Math.round(leftWidth / 2)
  const rightCenter = Math.round(leftWidth + rightWidth / 2)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="28" role="img" aria-label="${safeLabel}: ${safeValue}">
  <title>${safeLabel}: ${safeValue}</title>
  <clipPath id="r"><rect width="${totalWidth}" height="28" rx="4" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftWidth}" height="28" fill="${accentColor}"/>
    <rect x="${leftWidth}" width="${rightWidth}" height="28" fill="${BADGE_COLORS.bgRight}"/>
  </g>
  <rect x="0.5" y="0.5" width="${totalWidth - 1}" height="27" rx="3.5" fill="none" stroke="${BADGE_COLORS.border}"/>
  <g text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="11" font-weight="600">
    <text x="${leftCenter}" y="18" fill="${BADGE_COLORS.textDark}">${safeLabel}</text>
    <text x="${rightCenter}" y="18" fill="${BADGE_COLORS.textPrimary}" font-weight="500">${safeValue}</text>
  </g>
</svg>`
}

export async function handleBadge(request, ctx, type) {
  return withWorkerCache(request, ctx, `badge-${type}-v1`, async () => {
    const isPodcast = type === "podcast"
    const feedUrl = isPodcast ? PODCAST_FEED_URL : BLOG_FEED_URL
    const label = isPodcast ? "PODCAST" : "BLOG"
    const accent = isPodcast ? BADGE_COLORS.accentPodcast : BADGE_COLORS.accentPost

    let title = isPodcast ? "Vía La Web — blog.carrillo.app" : "blog.carrillo.app"
    try {
      const [latest] = await fetchRssItems(feedUrl, 1)
      if (latest?.title) title = latest.title
    } catch {
      // Fall back to static label when upstream feed is temporarily unreachable.
    }

    const svg = renderSvgBadge(label, title, accent)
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
