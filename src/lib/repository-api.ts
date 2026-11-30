import { isValidUsername, parsePage } from "@/lib/api-params"
import type { Repository } from "@/types/repository"

/** Both handlers page by six. */
export const REPOSITORIES_PER_PAGE = 6

export interface RepositoryQuery {
  username: string
  page: number
  language: string
  search: string
  pinnedOnly: boolean
  perPage: number
}

/**
 * Reads and validates the query string shared by both handlers.
 */
export function parseRepositoryQuery(
  searchParams: URLSearchParams,
): { ok: true; query: RepositoryQuery } | { ok: false; response: Response } {
  const username = searchParams.get("username") || "carrilloapps"

  if (!isValidUsername(username)) {
    return {
      ok: false,
      response: Response.json({ error: "Invalid username." }, { status: 422 }),
    }
  }

  return {
    ok: true,
    query: {
      username,
      page: parsePage(searchParams.get("page")),
      language: searchParams.get("language") || "all",
      search: searchParams.get("search") || "",
      pinnedOnly: searchParams.get("pinned_only") === "true",
      perPage: REPOSITORIES_PER_PAGE,
    },
  }
}

/** Case-insensitive match over a repository's name and description. */
export function matchesSearch(name: string, description: string | null, search: string): boolean {
  if (!search) return true
  const needle = search.toLowerCase()
  return name.toLowerCase().includes(needle) || !!description?.toLowerCase().includes(needle)
}

/** The `pinned_only=true` response: the featured set, and nothing paginated. */
export function pinnedOnlyResponse(pinnedRepos: Repository[]): Response {
  return Response.json({ repositories: [], totalCount: 0, totalPages: 0, pinnedRepos })
}

/** The normal response shape, identical across platforms. */
export function repositoriesResponse(params: {
  repositories: Repository[]
  pinnedRepos: Repository[]
  totalCount: number
  totalPages: number
}): Response {
  return Response.json(params)
}

/**
 * What to answer when the upstream API cannot be reached.
 */
export function upstreamUnavailable(platform: "GitHub" | "GitLab"): Response {
  return Response.json(
    {
      repositories: [],
      pinnedRepos: [],
      totalCount: 0,
      totalPages: 0,
      error: `${platform} API unavailable.`,
    },
    { status: 503, headers: { "Retry-After": "120" } },
  )
}
