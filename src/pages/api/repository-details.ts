import type { APIRoute } from "astro"

import { withEdgeCache } from "@/lib/cf-cache"
import { isValidRepository } from "@/lib/api-params"
import type { RepositoryDetails } from "@/types/repository"

export const prerender = false

async function fetchGitHubRepoDetails(owner: string, repo: string): Promise<RepositoryDetails> {
  const headers = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "carrillo-app",
  }

  const repoResponse = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers })
  if (!repoResponse.ok) {
    throw new Error(`GitHub API responded with status: ${repoResponse.status}`)
  }
  const repoData = await repoResponse.json()

  let commitsCount = 0
  let latestCommit: RepositoryDetails["latest_commit"] = undefined
  try {
    const commitsResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/commits?per_page=1`,
      { headers },
    )
    if (commitsResponse.ok) {
      const linkHeader = commitsResponse.headers.get("link")
      if (linkHeader) {
        const match = linkHeader.match(/page=(\d+)>; rel="last"/)
        commitsCount = match ? Number.parseInt(match[1], 10) : 1
      } else {
        commitsCount = 1
      }
      const commitData = await commitsResponse.json()
      if (Array.isArray(commitData) && commitData.length > 0) {
        const commit = commitData[0]
        latestCommit = {
          sha: commit.sha.substring(0, 7),
          message: commit.commit.message.split("\n")[0],
          date: commit.commit.author.date,
          html_url: commit.html_url,
        }
      }
    }
  } catch (error) {
    console.warn("Could not fetch commits info:", error)
  }

  let latestRelease: RepositoryDetails["latest_release"] = undefined
  try {
    const releaseResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/releases/latest`,
      { headers },
    )
    if (releaseResponse.ok) {
      const releaseData = await releaseResponse.json()
      latestRelease = {
        tag_name: releaseData.tag_name,
        name: releaseData.name,
        published_at: releaseData.published_at,
        html_url: releaseData.html_url,
      }
    }
  } catch (error) {
    console.warn("Could not fetch latest release:", error)
  }

  return {
    id: repoData.id,
    name: repoData.name,
    description: repoData.description,
    language: repoData.language,
    stars: repoData.stargazers_count,
    forks: repoData.forks_count,
    watchers: repoData.watchers_count,
    updated_at: repoData.updated_at,
    html_url: repoData.html_url,
    commits_count: commitsCount,
    latest_release: latestRelease,
    latest_commit: latestCommit,
  }
}

async function fetchGitLabRepoDetails(projectId: string): Promise<RepositoryDetails> {
  const headers = { "User-Agent": "carrillo-app" }
  const encoded = encodeURIComponent(projectId)

  const projectResponse = await fetch(`https://gitlab.com/api/v4/projects/${encoded}`, { headers })
  if (!projectResponse.ok) {
    throw new Error(`GitLab API responded with status: ${projectResponse.status}`)
  }
  const projectData = await projectResponse.json()

  let commitsCount = 0
  let latestCommit: RepositoryDetails["latest_commit"] = undefined
  try {
    const commitsResponse = await fetch(
      `https://gitlab.com/api/v4/projects/${encoded}/repository/commits?per_page=1`,
      { headers },
    )
    if (commitsResponse.ok) {
      const totalHeader = commitsResponse.headers.get("x-total")
      commitsCount = totalHeader ? Number.parseInt(totalHeader, 10) : 0
      const commitData = await commitsResponse.json()
      if (Array.isArray(commitData) && commitData.length > 0) {
        const commit = commitData[0]
        latestCommit = {
          sha: commit.short_id,
          message: commit.title,
          date: commit.created_at,
          html_url: `${projectData.web_url}/-/commit/${commit.id}`,
        }
      }
    }
  } catch (error) {
    console.warn("Could not fetch commits info:", error)
  }

  let latestRelease: RepositoryDetails["latest_release"] = undefined
  try {
    const tagsResponse = await fetch(
      `https://gitlab.com/api/v4/projects/${encoded}/repository/tags?per_page=1`,
      { headers },
    )
    if (tagsResponse.ok) {
      const tagsData = await tagsResponse.json()
      if (Array.isArray(tagsData) && tagsData.length > 0) {
        const tag = tagsData[0]
        latestRelease = {
          tag_name: tag.name,
          name: tag.name,
          published_at: tag.commit.created_at,
          html_url: `${projectData.web_url}/-/tags/${tag.name}`,
        }
      }
    }
  } catch (error) {
    console.warn("Could not fetch latest tag:", error)
  }

  return {
    id: projectData.id,
    name: projectData.name,
    description: projectData.description,
    language: projectData.default_branch,
    stars: projectData.star_count,
    forks: projectData.forks_count,
    watchers: projectData.star_count,
    updated_at: projectData.last_activity_at,
    html_url: projectData.web_url,
    commits_count: commitsCount,
    latest_release: latestRelease,
    latest_commit: latestCommit,
  }
}

export const GET: APIRoute = async ({ request }) => {
  const { searchParams } = new URL(request.url)
  const platform = searchParams.get("platform") as "github" | "gitlab" | null
  const repository = searchParams.get("repository")

  if (!platform || !repository) {
    return Response.json(
      { error: "Platform and repository parameters are required" },
      { status: 400 },
    )
  }

  if (!isValidRepository(repository)) {
    return Response.json({ error: "Invalid repository." }, { status: 422 })
  }

  if (platform !== "github" && platform !== "gitlab") {
    return Response.json(
      { error: "Unsupported platform. Use 'github' or 'gitlab'" },
      { status: 400 },
    )
  }

  return withEdgeCache(request, 1800, async () => {
    try {
      if (platform === "github") {
        const [owner, repo] = repository.split("/")
        if (!owner || !repo) {
          return Response.json(
            { error: "Invalid repository format. Use 'owner/repo'" },
            { status: 400 },
          )
        }
        return Response.json(await fetchGitHubRepoDetails(owner, repo))
      }

      return Response.json(await fetchGitLabRepoDetails(repository))
    } catch (error) {
      console.error(`Error fetching ${platform} repository details:`, error)
      return Response.json(
        { error: `Failed to fetch repository details from ${platform}` },
        { status: 500 },
      )
    }
  })
}
