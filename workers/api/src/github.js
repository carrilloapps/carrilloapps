import { jsonResponse, withWorkerCache } from "./http.js"

const USERNAME_PATTERN = /^[a-zA-Z0-9-]{1,39}$/

function parseRetryAfterSeconds(resetHeader) {
  const resetEpoch = resetHeader ? Number.parseInt(resetHeader, 10) : Number.NaN
  if (!Number.isFinite(resetEpoch)) return 300
  const delta = resetEpoch - Math.floor(Date.now() / 1000)
  return Math.min(Math.max(delta, 60), 3600)
}

/**
 * Public-only GitHub repositories proxy with 1-hour Edge caching.
 * Never uses private tokens; handles GitHub public rate limits (403/429)
 * gracefully with 429 + Retry-After derived from X-RateLimit-Reset.
 */
export async function handleGitHubRepos(request, ctx) {
  const url = new URL(request.url)
  const username = url.searchParams.get("username") || "carrilloapps"
  const perPageRaw = Number.parseInt(url.searchParams.get("per_page") || "100", 10)
  const perPage = Number.isFinite(perPageRaw) ? Math.min(Math.max(perPageRaw, 1), 100) : 100

  if (!USERNAME_PATTERN.test(username)) {
    return jsonResponse(
      { error: "Invalid GitHub username." },
      { status: 400, cacheControl: "no-store" },
    )
  }

  return withWorkerCache(request, ctx, "github-v1", async () => {
    try {
      const apiUrl = `https://api.github.com/users/${username}/repos?type=public&per_page=${perPage}&sort=updated`
      const upstreamRes = await fetch(apiUrl, {
        headers: {
          Accept: "application/vnd.github.v3+json",
          "User-Agent": "carrillo-api",
        },
      })

      if (
        upstreamRes.status === 429 ||
        (upstreamRes.status === 403 && upstreamRes.headers.get("x-ratelimit-remaining") === "0")
      ) {
        const retryAfter = parseRetryAfterSeconds(upstreamRes.headers.get("x-ratelimit-reset"))
        const res = jsonResponse(
          {
            error: "GitHub public API rate limit reached. Please retry shortly.",
            retryAfter,
            username,
            count: 0,
            repositories: [],
          },
          { status: 429, cacheControl: "no-store" },
        )
        res.headers.set("Retry-After", String(retryAfter))
        return res
      }

      if (!upstreamRes.ok) {
        return jsonResponse(
          { error: `GitHub API responded with ${upstreamRes.status}` },
          { status: 503, cacheControl: "no-store" },
        )
      }

      const rawRepos = await upstreamRes.json()
      const repositories = rawRepos
        .filter((repo) => !repo.private)
        .map((repo) => ({
          id: repo.id,
          name: repo.name,
          description: repo.description || "",
          language: repo.language || "Not specified",
          stars: repo.stargazers_count,
          forks: repo.forks_count,
          updated_at: repo.updated_at,
          html_url: repo.html_url,
          topics: Array.isArray(repo.topics) ? repo.topics : [],
        }))

      return jsonResponse(
        { username, count: repositories.length, repositories },
        { cacheControl: "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" },
      )
    } catch (error) {
      return jsonResponse(
        { error: `GitHub upstream unreachable: ${error.message}` },
        { status: 503, cacheControl: "no-store" },
      )
    }
  })
}
