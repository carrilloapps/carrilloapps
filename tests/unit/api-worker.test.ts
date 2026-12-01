import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import worker from "../../workers/api/src/index.js"
import { parseSubstackRss } from "../../workers/api/src/feeds.js"
import { runIndexNowSync } from "../../workers/api/src/indexnow.js"

function createMockCtx() {
  const promises: Promise<unknown>[] = []
  return {
    waitUntil: (promise: Promise<unknown>) => {
      promises.push(promise)
    },
    flush: () => Promise.all(promises),
  }
}

describe("workers/api (api.carrillo.app)", () => {
  const originalCaches = (globalThis as unknown as { caches?: unknown }).caches

  beforeEach(() => {
    const store = new Map<string, Response>()
    ;(globalThis as unknown as { caches: unknown }).caches = {
      default: {
        match: async (req: Request) => store.get(req.url)?.clone(),
        put: async (req: Request, res: Response) => {
          store.set(req.url, res.clone())
        },
      },
    }
  })

  afterEach(() => {
    vi.restoreAllMocks()
    ;(globalThis as unknown as { caches?: unknown }).caches = originalCaches
  })

  it("serves health directory, profile.json, openapi.json, and robots.txt", async () => {
    const ctx = createMockCtx()

    const healthRes = await worker.fetch(new Request("https://api.carrillo.app/health"), {}, ctx)
    expect(healthRes.status).toBe(200)
    const health = (await healthRes.json()) as { status: string; endpoints: Record<string, string> }
    expect(health.status).toBe("ok")
    expect(health.endpoints.sitemapIndex).toBe("https://api.carrillo.app/sitemap.xml")
    expect(health.endpoints.openapi).toBe("https://api.carrillo.app/openapi.json")

    const profileRes = await worker.fetch(
      new Request("https://api.carrillo.app/profile.json"),
      {},
      ctx,
    )
    expect(profileRes.status).toBe(200)
    const profile = (await profileRes.json()) as { name: string; title: string }
    expect(profile.name).toBe("Junior Carrillo")
    expect(profile.title).toBe("Senior Software Engineer")

    const openApiRes = await worker.fetch(
      new Request("https://api.carrillo.app/openapi.json"),
      {},
      ctx,
    )
    expect(openApiRes.status).toBe(200)
    const spec = (await openApiRes.json()) as { openapi: string; paths: Record<string, unknown> }
    expect(spec.openapi).toBe("3.1.0")
    expect(spec.paths["/sitemap.xml"]).toBeDefined()

    const robotsRes = await worker.fetch(
      new Request("https://api.carrillo.app/robots.txt"),
      {},
      ctx,
    )
    expect(robotsRes.status).toBe(200)
    const robots = await robotsRes.text()
    expect(robots).toContain("Allow: /sitemap.xml")
    expect(robots).toContain("Sitemap: https://api.carrillo.app/sitemap.xml")
  })

  it("rejects unsupported HTTP methods with 405 and unknown paths with 404", async () => {
    const ctx = createMockCtx()
    const postRes = await worker.fetch(
      new Request("https://api.carrillo.app/health", { method: "POST" }),
      {},
      ctx,
    )
    expect(postRes.status).toBe(405)

    const notFoundRes = await worker.fetch(
      new Request("https://api.carrillo.app/does-not-exist"),
      {},
      ctx,
    )
    expect(notFoundRes.status).toBe(404)
  })

  it("parses Substack RSS items cleanly and renders JSON Feed 1.1", async () => {
    const sampleRss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <item>
    <title><![CDATA[ClickHouse para finanzas &amp; pagos]]></title>
    <link>https://blog.carrillo.app/p/clickhouse</link>
    <pubDate>Mon, 09 Nov 2026 20:04:18 GMT</pubDate>
    <description><![CDATA[<p>Cierre fiscal en <strong>producción</strong>.</p>]]></description>
    <enclosure url="https://substackcdn.com/cover.jpg" type="image/jpeg" />
  </item>
</channel></rss>`

    const parsed = parseSubstackRss(sampleRss, 5)
    expect(parsed).toHaveLength(1)
    expect(parsed[0].title).toBe("ClickHouse para finanzas & pagos")
    expect(parsed[0].summary).toBe("Cierre fiscal en producción.")

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(sampleRss, { status: 200 }))
    const ctx = createMockCtx()
    const feedRes = await worker.fetch(new Request("https://api.carrillo.app/feed.json"), {}, ctx)
    expect(feedRes.status).toBe(200)
    expect(feedRes.headers.get("Content-Type")).toContain("application/feed+json")
    const feed = (await feedRes.json()) as { version: string; items: Array<{ title: string }> }
    expect(feed.version).toBe("https://jsonfeed.org/version/1.1")
    expect(feed.items[0].title).toBe("ClickHouse para finanzas & pagos")
  })

  it("returns 429 with Retry-After when GitHub public API rate limit is reached", async () => {
    const resetEpoch = Math.floor(Date.now() / 1000) + 600
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("rate limit exceeded", {
        status: 403,
        headers: {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(resetEpoch),
        },
      }),
    )

    const ctx = createMockCtx()
    const res = await worker.fetch(new Request("https://api.carrillo.app/v1/github"), {}, ctx)
    expect(res.status).toBe(429)
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThanOrEqual(60)
  })

  it("renders dynamic SVG badges with escaped XML", async () => {
    const sampleRss = `<rss><channel><item><title><![CDATA[Pagos & <Arquitectura>]]></title></item></channel></rss>`
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(sampleRss, { status: 200 }))
    const ctx = createMockCtx()
    const res = await worker.fetch(
      new Request("https://api.carrillo.app/badge/latest-post.svg"),
      {},
      ctx,
    )
    expect(res.status).toBe(200)
    expect(res.headers.get("Content-Type")).toContain("image/svg+xml")
    const svg = await res.text()
    expect(svg).toContain("<svg ")
    expect(svg).toContain("Pagos &amp; &lt;Arquitectura&gt;")
  })

  it("submits IndexNow only when a post was published within the fresh window", async () => {
    const freshDate = new Date(Date.now() - 10 * 60 * 1000).toUTCString()
    const freshRss = `<rss><channel><item><title>New Post</title><link>https://blog.carrillo.app/p/new</link><pubDate>${freshDate}</pubDate></item></channel></rss>`
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(freshRss, { status: 200 }))
      .mockResolvedValueOnce(new Response("", { status: 200 }))

    const result = await runIndexNowSync({ INDEXNOW_KEY: "indexnow-test-key-00000000" })
    expect(result.submitted).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it("serves vCard, filterable /v1/posts, writing SVG card, and aggregated /v1/npm", async () => {
    const ctx = createMockCtx()

    const vcardRes = await worker.fetch(new Request("https://api.carrillo.app/vcard.vcf"), {}, ctx)
    expect(vcardRes.status).toBe(200)
    expect(vcardRes.headers.get("Content-Type")).toContain("text/vcard")
    expect(await vcardRes.text()).toContain("FN:Junior Carrillo")

    const sampleRss = `<rss><channel>
      <item><title>Post A</title><link>https://blog.carrillo.app/p/a</link><pubDate>Mon, 09 Nov 2026 20:04:18 GMT</pubDate></item>
      <item><title>Ep 1</title><link>https://blog.carrillo.app/p/ep1</link><pubDate>Tue, 10 Nov 2026 20:04:18 GMT</pubDate><enclosure url="https://cdn.example/ep1.mp3" type="audio/mpeg" /></item>
    </channel></rss>`

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(sampleRss, { status: 200 }))
      .mockResolvedValueOnce(new Response(sampleRss, { status: 200 }))

    const postsRes = await worker.fetch(
      new Request("https://api.carrillo.app/v1/posts?type=podcast&limit=5"),
      {},
      ctx,
    )
    expect(postsRes.status).toBe(200)
    const postsJson = (await postsRes.json()) as { count: number; posts: Array<{ type: string }> }
    expect(postsJson.count).toBe(1)
    expect(postsJson.posts[0].type).toBe("podcast")

    const cardRes = await worker.fetch(
      new Request("https://api.carrillo.app/card/writing.svg"),
      {},
      ctx,
    )
    expect(cardRes.status).toBe(200)
    expect(cardRes.headers.get("Content-Type")).toContain("image/svg+xml")
    expect(await cardRes.text()).toContain("LATEST ON BLOG.CARRILLO.APP")

    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () => new Response(JSON.stringify({ downloads: 250 }), { status: 200 }),
    )
    const npmRes = await worker.fetch(new Request("https://api.carrillo.app/v1/npm"), {}, ctx)
    expect(npmRes.status).toBe(200)
    const npmJson = (await npmRes.json()) as { totalDownloads: number }
    expect(npmJson.totalDownloads).toBe(1500)
  })
})
