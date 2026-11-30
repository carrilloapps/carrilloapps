import type { APIRoute } from "astro"

import { withEdgeCache } from "@/lib/cf-cache"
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
}

async function fetchGitHubRepos(username: string): Promise<GitHubRepo[]> {
  const apiUrl = `https://api.github.com/users/${username}/repos?per_page=100&sort=updated`
  const response = await fetch(apiUrl, {
    headers: {
      Accept: "application/vnd.github.v3+json",
      "User-Agent": "carrillo-app",
    },
  })

  if (!response.ok) {
    throw new Error(`GitHub API responded with status: ${response.status}`)
  }

  return response.json()
}

export const GET: APIRoute = async ({ request }) => {
  const parsed = parseRepositoryQuery(new URL(request.url).searchParams)
  if (!parsed.ok) return parsed.response
  const { username, page, language, search, pinnedOnly, perPage } = parsed.query

  return withEdgeCache(request, 3600, async () => {
    try {
      const data = await fetchGitHubRepos(username)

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

      if (pinnedOnly) return pinnedOnlyResponse(pinnedRepositories)

      return repositoriesResponse({
        repositories,
        pinnedRepos: pinnedRepositories,
        totalCount,
        totalPages,
      })
    } catch (error) {
      console.error("Error fetching GitHub repositories:", error)
      return upstreamUnavailable("GitHub")
    }
  })
}
