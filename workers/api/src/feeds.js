import { PUBLIC_CORS_HEADERS, SECURITY_HEADERS, withWorkerCache } from "./http.js"

export const BLOG_FEED_URL = "https://blog.carrillo.app/feed"
export const PODCAST_FEED_URL = "https://api.substack.com/feed/podcast/8955345.rss"

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
}

function between(str, open, close) {
  const start = str.indexOf(open)
  if (start === -1) return ""
  const inner = start + open.length
  const end = str.indexOf(close, inner)
  if (end === -1) return ""
  return str.slice(inner, end).trim()
}

function stripCdata(value) {
  return value
    .replace(/^<!\[CDATA\[/, "")
    .replace(/\]\]>$/, "")
    .trim()
}

function decodeEntities(input) {
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, body) => {
    if (body.startsWith("#")) {
      const code =
        body[1] === "x" || body[1] === "X"
          ? Number.parseInt(body.slice(2), 16)
          : Number.parseInt(body.slice(1), 10)
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : match
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match
  })
}

function toPlainText(html, maxLength = 260) {
  const text = decodeEntities(decodeEntities(html).replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim()
  if (text.length <= maxLength) return text
  const cut = text.slice(0, maxLength)
  const lastSpace = cut.lastIndexOf(" ")
  return `${lastSpace > 40 ? cut.slice(0, lastSpace) : cut}…`
}

function extractAttr(tag, attr) {
  const match = tag.match(new RegExp(`\\b${attr}="([^"]*)"`))
  return match?.[1] ?? ""
}

/**
 * Parses items from a Substack RSS feed XML string.
 */
export function parseSubstackRss(xml, limit = 20) {
  const items = []
  let cursor = 0

  while (items.length < limit) {
    const start = xml.indexOf("<item>", cursor)
    if (start === -1) break
    const end = xml.indexOf("</item>", start)
    if (end === -1) break

    const raw = xml.slice(start + 6, end)
    cursor = end + 7

    const title = decodeEntities(stripCdata(between(raw, "<title>", "</title>")))
    const url =
      stripCdata(between(raw, "<link>", "</link>")) ||
      stripCdata(between(raw, "<guid>", "</guid>"))
    const pubDateRaw = between(raw, "<pubDate>", "</pubDate>")
    const description = stripCdata(between(raw, "<description>", "</description>"))
    const enclosureTag = raw.match(/<enclosure\s[^>]*\/?>/)?.[0] ?? ""
    const enclosureUrl = extractAttr(enclosureTag, "url") || null
    const enclosureType = extractAttr(enclosureTag, "type") || null
    const itunesImage = raw.match(/<itunes:image\s+href="([^"]+)"/)?.[1] ?? null

    const parsedDate = pubDateRaw ? new Date(pubDateRaw) : null
    const datePublished =
      parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : null

    items.push({
      id: url || title,
      url: url || "https://blog.carrillo.app/",
      title: title || "Sin título",
      summary: description ? toPlainText(description) : "",
      datePublished,
      image: itunesImage || (enclosureType?.startsWith("image/") ? enclosureUrl : null),
      audioUrl: enclosureType?.startsWith("audio/") ? enclosureUrl : null,
      audioMimeType: enclosureType?.startsWith("audio/") ? enclosureType : null,
    })
  }

  return items
}

export async function fetchRssItems(feedUrl, limit = 20) {
  const res = await fetch(feedUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; CarrilloAppApi/1.0)",
      Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
    },
  })
  if (!res.ok) {
    throw new Error(`Upstream RSS error (${res.status}) for ${feedUrl}`)
  }
  const xml = await res.text()
  return parseSubstackRss(xml, limit)
}

/**
 * Proxies and localizes the Substack Podcast RSS feed with 15-min Edge cache.
 */
export async function handlePodcastFeed(request, ctx) {
  return withWorkerCache(request, ctx, "podcast-v2", async () => {
    try {
      const upstreamRes = await fetch(PODCAST_FEED_URL, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; CarrilloAppPodcastProxy/1.0)",
          Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
      })

      if (!upstreamRes.ok) {
        return new Response(`Error consultando Substack: ${upstreamRes.statusText}`, {
          status: upstreamRes.status,
          headers: SECURITY_HEADERS,
        })
      }

      let xml = await upstreamRes.text()
      xml = xml
        .replaceAll("carrilloapps@substack.com", "m@carrillo.app")
        .replaceAll(PODCAST_FEED_URL, "https://api.carrillo.app/podcast.xml")
        .replaceAll(
          "Get full access to Junior Carrillo at blog.carrillo.app/subscribe",
          "Obtén acceso completo al PodCast (Vía La Web) de Junior Carrillo en blog.carrillo.app/subscribe",
        )
        .replaceAll(
          "Get full access to Junior Carrillo at ",
          "Obtén acceso completo al PodCast (Vía La Web) de Junior Carrillo en ",
        )
        .replaceAll(
          '<br/><br/><a href="https://blog.carrillo.app?utm_medium=podcast">blog.carrillo.app</a>',
          '<br/><br/>Visítame en <a href="https://blog.carrillo.app?utm_medium=podcast">blog.carrillo.app</a>',
        )
        .replaceAll(
          '<br /><br /><a href="https://blog.carrillo.app?utm_medium=podcast">blog.carrillo.app</a>',
          '<br /><br />Visítame en <a href="https://blog.carrillo.app?utm_medium=podcast">blog.carrillo.app</a>',
        )

      return new Response(xml, {
        status: 200,
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "Cache-Control": "public, max-age=900, s-maxage=900, stale-while-revalidate=86400",
          ...PUBLIC_CORS_HEADERS,
          ...SECURITY_HEADERS,
        },
      })
    } catch (error) {
      return new Response(`Error interno: ${error.message}`, {
        status: 502,
        headers: SECURITY_HEADERS,
      })
    }
  })
}

/**
 * JSON Feed 1.1 (https://jsonfeed.org/version/1.1) combining Substack posts
 * and podcast episodes with 30-minute Edge caching.
 */
export async function handleJsonFeed(request, ctx) {
  return withWorkerCache(request, ctx, "feed-json-v1", async () => {
    try {
      const items = await fetchRssItems(BLOG_FEED_URL, 20)
      const feed = {
        version: "https://jsonfeed.org/version/1.1",
        title: "Junior Carrillo — Fintech, pagos y liderazgo técnico",
        home_page_url: "https://carrillo.app",
        feed_url: "https://api.carrillo.app/feed.json",
        description:
          "Artículos y episodios de podcast de Junior Carrillo sobre sistemas de pago, arquitectura de software, fintech y liderazgo técnico en LATAM.",
        icon: "https://carrillo.app/icons/512.png",
        favicon: "https://carrillo.app/favicon-32x32.png",
        language: "es-CO",
        authors: [
          {
            name: "Junior Carrillo",
            url: "https://carrillo.app",
            avatar: "https://carrillo.app/profile.jpg",
          },
        ],
        items: items.map((item) => ({
          id: item.id,
          url: item.url,
          title: item.title,
          summary: item.summary,
          ...(item.datePublished ? { date_published: item.datePublished } : {}),
          ...(item.image ? { image: item.image } : {}),
          ...(item.audioUrl
            ? {
                attachments: [
                  {
                    url: item.audioUrl,
                    mime_type: item.audioMimeType || "audio/mpeg",
                  },
                ],
                tags: ["podcast"],
              }
            : { tags: ["article"] }),
        })),
      }

      return new Response(JSON.stringify(feed, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/feed+json; charset=utf-8",
          "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
          ...PUBLIC_CORS_HEADERS,
          ...SECURITY_HEADERS,
        },
      })
    } catch (error) {
      return new Response(JSON.stringify({ error: `Upstream feed unavailable: ${error.message}` }), {
        status: 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          ...SECURITY_HEADERS,
        },
      })
    }
  })
}

/**
 * Filterable posts JSON endpoint: /v1/posts?type=article|podcast&limit=N
 */
export async function handlePostsQuery(request, ctx) {
  const url = new URL(request.url)
  const typeParam = (url.searchParams.get("type") || "all").toLowerCase()
  const limitRaw = Number.parseInt(url.searchParams.get("limit") || "20", 10)
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 20) : 20

  if (typeParam !== "all" && typeParam !== "article" && typeParam !== "podcast") {
    return new Response(
      JSON.stringify({ error: "Invalid type parameter. Use 'all', 'article', or 'podcast'." }),
      {
        status: 400,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          ...PUBLIC_CORS_HEADERS,
          ...SECURITY_HEADERS,
        },
      },
    )
  }

  return withWorkerCache(request, ctx, "posts-v1", async () => {
    try {
      const items = await fetchRssItems(BLOG_FEED_URL, 20)
      const filtered = items
        .filter((item) => {
          if (typeParam === "podcast") return Boolean(item.audioUrl)
          if (typeParam === "article") return !item.audioUrl
          return true
        })
        .slice(0, limit)
        .map((item) => ({
          id: item.id,
          title: item.title,
          url: item.url,
          type: item.audioUrl ? "podcast" : "article",
          datePublished: item.datePublished,
          summary: item.summary,
          image: item.image,
          audioUrl: item.audioUrl,
        }))

      return new Response(
        JSON.stringify({ type: typeParam, count: filtered.length, posts: filtered }, null, 2),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=86400",
            ...PUBLIC_CORS_HEADERS,
            ...SECURITY_HEADERS,
          },
        },
      )
    } catch (error) {
      return new Response(JSON.stringify({ error: `Upstream feed unavailable: ${error.message}` }), {
        status: 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          ...SECURITY_HEADERS,
        },
      })
    }
  })
}
