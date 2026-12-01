import { jsonResponse, PUBLIC_CORS_HEADERS, SECURITY_HEADERS, escapeXml, withWorkerCache } from "./http.js"

const NPM_PACKAGES = [
  "zefer-cli",
  "bcv-exchange-rate",
  "skill-rules",
  "ai-sync-cli",
  "hfo-cli",
  "@carrilloapps/rux",
]

function formatDownloads(count) {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k`
  return String(count)
}

async function fetchPackageDownloads(pkg) {
  try {
    const encoded = encodeURIComponent(pkg)
    const res = await fetch(`https://api.npmjs.org/downloads/point/last-month/${encoded}`, {
      headers: { "User-Agent": "carrillo-api" },
    })
    if (!res.ok) return { package: pkg, downloads: 0 }
    const data = await res.json()
    return {
      package: pkg,
      downloads: typeof data.downloads === "number" ? data.downloads : 0,
    }
  } catch {
    return { package: pkg, downloads: 0 }
  }
}

export async function getAggregatedNpmDownloads() {
  const packages = await Promise.all(NPM_PACKAGES.map((pkg) => fetchPackageDownloads(pkg)))
  const totalDownloads = packages.reduce((sum, item) => sum + item.downloads, 0)
  return {
    period: "last-month",
    totalDownloads,
    formattedTotal: formatDownloads(totalDownloads),
    packages,
  }
}

/**
 * Aggregated monthly npm downloads across Junior Carrillo's published packages
 * with 6-hour Cloudflare Edge caching.
 */
export async function handleNpmDownloads(request, ctx) {
  return withWorkerCache(request, ctx, "npm-v1", async () => {
    const data = await getAggregatedNpmDownloads()
    return jsonResponse(data, {
      cacheControl: "public, max-age=1800, s-maxage=21600, stale-while-revalidate=86400",
    })
  })
}

/**
 * Dynamic Graphite & Signal SVG badge showing total monthly npm downloads.
 */
export async function handleNpmBadge(request, ctx) {
  return withWorkerCache(request, ctx, "npm-badge-v1", async () => {
    const data = await getAggregatedNpmDownloads()
    const label = "NPM / MO"
    const value = `${data.formattedTotal} downloads`
    const safeLabel = escapeXml(label)
    const safeValue = escapeXml(value)
    const leftWidth = 82
    const rightWidth = Math.max(118, value.length * 6.8 + 22)
    const totalWidth = Math.round(leftWidth + rightWidth)
    const rightCenter = Math.round(leftWidth + rightWidth / 2)

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="28" role="img" aria-label="${safeLabel}: ${safeValue}">
  <title>${safeLabel}: ${safeValue}</title>
  <clipPath id="r"><rect width="${totalWidth}" height="28" rx="4" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftWidth}" height="28" fill="#10b981"/>
    <rect x="${leftWidth}" width="${rightWidth}" height="28" fill="#17202b"/>
  </g>
  <rect x="0.5" y="0.5" width="${totalWidth - 1}" height="27" rx="3.5" fill="none" stroke="#2a3542"/>
  <g text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace" font-size="11" font-weight="600">
    <text x="${Math.round(leftWidth / 2)}" y="18" fill="#0b0c0e">${safeLabel}</text>
    <text x="${rightCenter}" y="18" fill="#f2f4f7" font-weight="500">${safeValue}</text>
  </g>
</svg>`

    return new Response(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=1800, s-maxage=21600, stale-while-revalidate=86400",
        ...PUBLIC_CORS_HEADERS,
        ...SECURITY_HEADERS,
      },
    })
  })
}
