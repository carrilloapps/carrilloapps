import type { APIRoute } from "astro"

import { withEdgeCache } from "@/lib/cf-cache"
import { getSubstackPosts } from "@/lib/substack-service"

export const prerender = false

export const GET: APIRoute = async ({ request }) => {
  return withEdgeCache(request, 1800, async () => {
    try {
      const posts = await getSubstackPosts(4)
      return Response.json({ posts })
    } catch (error) {
      console.error("[latest-posts] Substack feed unreachable:", error)
      return Response.json(
        { posts: [], error: "Upstream feed unavailable." },
        { status: 503, headers: { "Retry-After": "300" } },
      )
    }
  })
}
