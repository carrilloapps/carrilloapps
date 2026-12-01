import { handleBadge } from "./badges.js"
import { handleWritingCard } from "./cards.js"
import { handleJsonFeed, handlePodcastFeed, handlePostsQuery } from "./feeds.js"
import { handleGitHubRepos } from "./github.js"
import { jsonResponse, PUBLIC_CORS_HEADERS, SECURITY_HEADERS } from "./http.js"
import { runIndexNowSync } from "./indexnow.js"
import { handleNpmBadge, handleNpmDownloads } from "./npm.js"
import { handleOpenApiJson } from "./openapi.js"
import { handleProfileJson } from "./profile.js"
import { handleSitemapIndex } from "./sitemap.js"
import { handleVCard } from "./vcard.js"

function handleRobotsTxt() {
  const body = `User-agent: *
Allow: /sitemap.xml
Allow: /podcast.xml
Allow: /feed.json
Allow: /profile.json
Allow: /openapi.json
Allow: /vcard.vcf
Allow: /badge/
Allow: /card/
Disallow: /

Sitemap: https://api.carrillo.app/sitemap.xml
`
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
      ...SECURITY_HEADERS,
    },
  })
}

function handleDirectory() {
  return jsonResponse(
    {
      status: "ok",
      service: "api.carrillo.app",
      endpoints: {
        health: "https://api.carrillo.app/health",
        sitemapIndex: "https://api.carrillo.app/sitemap.xml",
        robots: "https://api.carrillo.app/robots.txt",
        podcastRss: "https://api.carrillo.app/podcast.xml",
        jsonFeed: "https://api.carrillo.app/feed.json",
        posts: "https://api.carrillo.app/v1/posts",
        profile: "https://api.carrillo.app/profile.json",
        vcard: "https://api.carrillo.app/vcard.vcf",
        openapi: "https://api.carrillo.app/openapi.json",
        githubRepos: "https://api.carrillo.app/v1/github",
        npmDownloads: "https://api.carrillo.app/v1/npm",
        latestPostBadge: "https://api.carrillo.app/badge/latest-post.svg",
        podcastBadge: "https://api.carrillo.app/badge/podcast.svg",
        npmBadge: "https://api.carrillo.app/badge/npm-downloads.svg",
        writingCard: "https://api.carrillo.app/card/writing.svg",
      },
    },
    { cacheControl: "public, max-age=300, s-maxage=3600" },
  )
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: { ...PUBLIC_CORS_HEADERS, ...SECURITY_HEADERS },
      })
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return jsonResponse({ error: "Method Not Allowed" }, { status: 405, cacheControl: "no-store" })
    }

    const { pathname } = new URL(request.url)

    switch (pathname) {
      case "/":
      case "/health":
        return handleDirectory()
      case "/sitemap.xml":
        return handleSitemapIndex(request, ctx)
      case "/robots.txt":
        return handleRobotsTxt()
      case "/podcast.xml":
      case "/podcast.rss":
      case "/podcast":
        return handlePodcastFeed(request, ctx)
      case "/feed.json":
        return handleJsonFeed(request, ctx)
      case "/v1/posts":
        return handlePostsQuery(request, ctx)
      case "/profile.json":
        return handleProfileJson()
      case "/vcard.vcf":
        return handleVCard()
      case "/openapi.json":
        return handleOpenApiJson()
      case "/v1/github":
        return handleGitHubRepos(request, ctx)
      case "/v1/npm":
        return handleNpmDownloads(request, ctx)
      case "/badge/latest-post.svg":
        return handleBadge(request, ctx, "post")
      case "/badge/podcast.svg":
        return handleBadge(request, ctx, "podcast")
      case "/badge/npm-downloads.svg":
        return handleNpmBadge(request, ctx)
      case "/card/writing.svg":
        return handleWritingCard(request, ctx)
      default:
        return jsonResponse({ error: "Not Found" }, { status: 404, cacheControl: "no-store" })
    }
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(
      runIndexNowSync(env).catch((error) => {
        console.error("[indexnow] scheduled sync failed:", error)
      }),
    )
  },
}
