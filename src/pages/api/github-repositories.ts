import type { APIRoute } from "astro"

import { withEdgeCache } from "@/lib/cf-cache"
import { openSourceProjects } from "@/lib/data/open-source"
import {
  matchesSearch,
  parseRepositoryQuery,
  pinnedOnlyResponse,
  repositoriesResponse,
  upstreamUnavailable,
} from "@/lib/repository-api"

export const prerender = false

interface GitHubRepo {
  id: number
  name: string
  description: string | null
  language: string | null
  stargazers_count: number
  forks_count: number
  html_url: string
  updated_at: string
  topics: string[]
  private?: boolean
}

type GitHubFetchResult =
  | { ok: true; repos: GitHubRepo[] }
  | { ok: false; rateLimited: true; retryAfter: number }
  | { ok: false; rateLimited: false; status: number }

function parseRetryAfterSeconds(resetHeader: string | null): number {
  const resetEpoch = resetHeader ? Number.parseInt(resetHeader, 10) : Number.NaN
  if (!Number.isFinite(resetEpoch)) return 300
  const delta = resetEpoch - Math.floor(Date.now() / 1000)
  return Math.min(Math.max(delta, 60), 3600)
}

async function fetchGitHubRepos(username: string): Promise<GitHubFetchResult> {
  const apiUrl = `https://api.github.com/users/${username}/repos?type=public&per_page=100&sort=updated`
  const response = await fetch(apiUrl, {
    headers: {
      Accept: "application/vnd.github.v3+json",
      "User-Agent": "carrillo-app",
    },
  })

  if (
    response.status === 429 ||
    (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0")
  ) {
    return {
      ok: false,
      rateLimited: true,
      retryAfter: parseRetryAfterSeconds(response.headers.get("x-ratelimit-reset")),
    }
  }

  if (!response.ok) {
    return { ok: false, rateLimited: false, status: response.status }
  }

  const repos = (await response.json()) as GitHubRepo[]
  return { ok: true, repos: repos.filter((repo) => !repo.private) }
}

function buildFallbackRepos(username: string): GitHubRepo[] {
  if (username.toLowerCase() !== "carrilloapps") return []
  return openSourceProjects
    .filter((p) => Boolean(p.repoUrl || p.url.startsWith("https://github.com/")))
    .map((project, index) => ({
      id: 900000 + index,
      name: project.name,
      description: project.description,
      language: project.language,
      stargazers_count: 1,
      forks_count: 0,
      html_url: project.repoUrl || project.url,
      updated_at: new Date().toISOString(),
      topics: project.tags,
      private: false,
    }))
}

export const GET: APIRoute = async ({ request }) => {
  const parsed = parseRepositoryQuery(new URL(request.url).searchParams)
  if (!parsed.ok) return parsed.response
  const { username, page, language, search, pinnedOnly, perPage } = parsed.query

  return withEdgeCache(request, 3600, async () => {
    try {
      const result = await fetchGitHubRepos(username)
      let isFallback = false
      let data: GitHubRepo[]

      if (!result.ok) {
        if (result.rateLimited) {
          const fallback = buildFallbackRepos(username)
          if (fallback.length === 0) {
            return Response.json(
              {
                error: "GitHub public API rate limit reached. Please retry shortly.",
                retryAfter: result.retryAfter,
                repositories: [],
                pinnedRepos: [],
                totalCount: 0,
                totalPages: 0,
              },
              {
                status: 429,
                headers: {
                  "Retry-After": String(result.retryAfter),
                  "Cache-Control": "no-store",
                },
              },
            )
          }
          isFallback = true
          data = fallback
        } else {
          return upstreamUnavailable("GitHub")
        }
      } else {
        data = result.repos
      }

      let filteredData = data

      if (language !== "all") {
        filteredData = filteredData.filter(
          (repo: GitHubRepo) =>
            repo.language && repo.language.toLowerCase() === language.toLowerCase(),
        )
      }

      filteredData = filteredData.filter((repo: GitHubRepo) =>
        matchesSearch(repo.name, repo.description, search),
      )

      const pinnedRepos = filteredData
        .filter((repo: GitHubRepo) => repo.stargazers_count > 0)
        .sort((a: GitHubRepo, b: GitHubRepo) => b.stargazers_count - a.stargazers_count)
        .slice(0, 6)

      const startIndex = (page - 1) * perPage
      const endIndex = startIndex + perPage
      const paginatedData = filteredData.slice(startIndex, endIndex)

      const repositories = paginatedData.map((repo: GitHubRepo) => ({
        id: repo.id,
        name: repo.name,
        description: repo.description || "",
        language: repo.language || "Not specified",
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        updated_at: repo.updated_at,
        html_url: repo.html_url,
        pinned: pinnedRepos.some((pinnedRepo: GitHubRepo) => pinnedRepo.id === repo.id),
      }))

      const totalCount = filteredData.length
      const totalPages = Math.ceil(totalCount / perPage)

      const pinnedRepositories = pinnedRepos.map((repo: GitHubRepo) => ({
        id: repo.id,
        name: repo.name,
        description: repo.description || "",
        language: repo.language || "Not specified",
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        updated_at: repo.updated_at,
        html_url: repo.html_url,
        pinned: true,
      }))

      const res = pinnedOnly
        ? pinnedOnlyResponse(pinnedRepositories)
        : repositoriesResponse({
            repositories,
            pinnedRepos: pinnedRepositories,
            totalCount,
            totalPages,
          })

      if (isFallback) {
        res.headers.set("Cache-Control", "public, max-age=60, s-maxage=300")
        res.headers.set("X-Data-Source", "fallback")
      }

      return res
    } catch (error) {
      console.error("Error fetching GitHub repositories:", error)
      return upstreamUnavailable("GitHub")
    }
  })
}
