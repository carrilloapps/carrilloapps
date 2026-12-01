import { jsonResponse } from "./http.js"

const OPENAPI_SPEC = {
  openapi: "3.1.0",
  info: {
    title: "api.carrillo.app",
    version: "1.0.0",
    summary: "Public Edge API for Junior Carrillo (carrillo.app)",
    description:
      "Cloudflare Workers public API serving the cross-subdomain Sitemap Index, localized Podcast RSS, JSON Feed 1.1, canonical profile data, public GitHub repository proxy, and dynamic SVG badges.",
    contact: {
      name: "Junior Carrillo",
      url: "https://carrillo.app/contacto",
      email: "m@carrillo.app",
    },
  },
  servers: [{ url: "https://api.carrillo.app", description: "Production Edge (Cloudflare Workers)" }],
  paths: {
    "/health": {
      get: {
        summary: "Service health and endpoint directory",
        responses: {
          200: {
            description: "API directory and health status",
            content: { "application/json": { schema: { type: "object" } } },
          },
        },
      },
    },
    "/sitemap.xml": {
      get: {
        summary: "Unified Cross-Subdomain Sitemap Index (carrillo.app + blog.carrillo.app)",
        responses: {
          200: {
            description: "Sitemaps 0.9 XML index",
            content: { "application/xml": { schema: { type: "string" } } },
          },
        },
      },
    },
    "/podcast.xml": {
      get: {
        summary: "Localized Podcast RSS 2.0 feed (Vía La Web)",
        responses: {
          200: {
            description: "RSS 2.0 XML feed",
            content: { "application/xml": { schema: { type: "string" } } },
          },
        },
      },
    },
    "/feed.json": {
      get: {
        summary: "JSON Feed 1.1 of latest articles and podcast episodes",
        responses: {
          200: {
            description: "JSON Feed 1.1 document",
            content: { "application/feed+json": { schema: { type: "object" } } },
          },
        },
      },
    },
    "/profile.json": {
      get: {
        summary: "Canonical machine-readable identity and production track record",
        responses: {
          200: {
            description: "Profile JSON document",
            content: { "application/json": { schema: { type: "object" } } },
          },
        },
      },
    },
    "/v1/github": {
      get: {
        summary: "Public-only GitHub repositories proxy with Edge caching",
        parameters: [
          {
            name: "username",
            in: "query",
            required: false,
            schema: { type: "string", default: "carrilloapps" },
          },
          {
            name: "per_page",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1, maximum: 100, default: 100 },
          },
        ],
        responses: {
          200: {
            description: "Public repositories list",
            content: { "application/json": { schema: { type: "object" } } },
          },
          429: {
            description: "GitHub public API rate limit reached (includes Retry-After header)",
            content: { "application/json": { schema: { type: "object" } } },
          },
        },
      },
    },
    "/badge/latest-post.svg": {
      get: {
        summary: "Dynamic SVG badge showing the latest Substack article title",
        responses: {
          200: {
            description: "SVG badge",
            content: { "image/svg+xml": { schema: { type: "string" } } },
          },
        },
      },
    },
    "/badge/podcast.svg": {
      get: {
        summary: "Dynamic SVG badge showing the latest podcast episode title",
        responses: {
          200: {
            description: "SVG badge",
            content: { "image/svg+xml": { schema: { type: "string" } } },
          },
        },
      },
    },
    "/openapi.json": {
      get: {
        summary: "OpenAPI 3.1.0 specification for api.carrillo.app",
        responses: {
          200: {
            description: "OpenAPI 3.1.0 JSON document",
            content: { "application/json": { schema: { type: "object" } } },
          },
        },
      },
    },
  },
}

export function handleOpenApiJson() {
  return jsonResponse(OPENAPI_SPEC, {
    cacheControl: "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
  })
}
