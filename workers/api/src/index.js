import { handleBadge } from "./badges.js"
import { handleJsonFeed, handlePodcastFeed } from "./feeds.js"
import { handleGitHubRepos } from "./github.js"
import { jsonResponse, PUBLIC_CORS_HEADERS, SECURITY_HEADERS } from "./http.js"
import { runIndexNowSync } from "./indexnow.js"
import { handleOpenApiJson } from "./openapi.js"
import { handleProfileJson } from "./profile.js"
import { handleSitemapIndex } from "./sitemap.js"

function handleRobotsTxt() {
  const body = `User-agent: *
Allow: /sitemap.xml
Allow: /podcast.xml
Allow: /feed.json
Allow: /profile.json
Allow: /openapi.json
Allow: /badge/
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
        profile: "https://api.carrillo.app/profile.json",
        openapi: "https://api.carrillo.app/openapi.json",
        githubRepos: "https://api.carrillo.app/v1/github",
        latestPostBadge: "https://api.carrillo.app/badge/latest-post.svg",
        podcastBadge: "https://api.carrillo.app/badge/podcast.svg",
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
      case "/profile.json":
        return handleProfileJson()
      case "/openapi.json":
        return handleOpenApiJson()
      case "/v1/github":
        return handleGitHubRepos(request, ctx)
      case "/badge/latest-post.svg":
        return handleBadge(request, ctx, "post")
      case "/badge/podcast.svg":
        return handleBadge(request, ctx, "podcast")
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
