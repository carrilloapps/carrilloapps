import { BLOG_FEED_URL, fetchRssItems } from "./feeds.js"

const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow"
const SITE_HOST = "carrillo.app"
const FRESH_WINDOW_MS = 3 * 60 * 60 * 1000 // 3 hours (matches 2h cron with overlap)

/**
 * Scheduled Cloudflare Cron handler: checks for newly published Substack posts
 * and notifies IndexNow (Bing, DuckDuckGo, Yandex, ChatGPT Search) to re-crawl
 * carrillo.app and carrillo.app/blog immediately.
 */
export async function runIndexNowSync(env) {
  const key = env?.INDEXNOW_KEY
  if (typeof key !== "string" || key.length < 8) {
    return { skipped: true, reason: "INDEXNOW_KEY not configured" }
  }

  const [latest] = await fetchRssItems(BLOG_FEED_URL, 1)
  if (!latest?.datePublished) {
    return { skipped: true, reason: "No dated posts returned from Substack" }
  }

  const publishedMs = Date.parse(latest.datePublished)
  if (Number.isNaN(publishedMs) || Date.now() - publishedMs > FRESH_WINDOW_MS) {
    return { skipped: true, reason: "No new post within fresh window", latestUrl: latest.url }
  }

  const payload = {
    host: SITE_HOST,
    key,
    keyLocation: `https://${SITE_HOST}/${key}.txt`,
    urlList: [`https://${SITE_HOST}/`, `https://${SITE_HOST}/blog`],
  }

  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "User-Agent": "CarrilloAppIndexNow/1.0",
    },
    body: JSON.stringify(payload),
  })

  return {
    submitted: response.ok,
    status: response.status,
    latestUrl: latest.url,
  }
}
