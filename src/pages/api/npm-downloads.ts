import type { APIRoute } from "astro"

import { withEdgeCache } from "@/lib/cf-cache"
import { openSourceProjects } from "@/lib/data/open-source"

export const prerender = false

const ALLOWED = new Set(
  openSourceProjects
    .filter((project) => project.registry === "npm")
    .map((project) => project.packageName ?? project.name),
)

interface PackageDownloads {
  month: number | null
  total: number | null
}

async function fetchDownloads(pkg: string): Promise<PackageDownloads> {
  const read = async (range: string): Promise<number | null> => {
    const res = await fetch(`https://api.npmjs.org/downloads/point/${range}/${pkg}`, {
      headers: { Accept: "application/json" },
    })
    if (!res.ok) return null
    const data = (await res.json()) as { downloads?: number }
    return typeof data.downloads === "number" ? data.downloads : null
  }

  const today = new Date().toISOString().slice(0, 10)
  const [month, total] = await Promise.all([read("last-month"), read(`2015-01-01:${today}`)])
  return { month, total }
}

export const GET: APIRoute = async ({ request }) => {
  const { searchParams } = new URL(request.url)
  const requested = (searchParams.get("packages") ?? "")
    .split(",")
    .map((p) => p.trim())
    .filter((p) => ALLOWED.has(p))

  if (requested.length === 0) {
    return Response.json({ error: "No known packages requested." }, { status: 422 })
  }

  return withEdgeCache(request, 3600, async () => {
    const entries = await Promise.all(
      requested.map(async (pkg) => [pkg, await fetchDownloads(pkg)] as const),
    )
    return Response.json({ downloads: Object.fromEntries(entries) })
  })
}
