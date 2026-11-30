import { getSiteUrl } from "./env"

export const SITE_NAME = "Junior Carrillo"
export const SITE_TWITTER = "@carrilloapps"
export const DEFAULT_LOCALE = "es_CO"

export type OgType = "website" | "article" | "profile" | "book"

export interface RobotsConfig {
  index: boolean
  follow: boolean
  googleBot?: string
}

export interface PageMetadataInput {
  /** Page-specific portion of the title — BaseLayout appends " | Junior Carrillo"
   *  unless `absoluteTitle` is true. */
  title: string
  /** When true, renders `title` verbatim without the site suffix. */
  absoluteTitle?: boolean
  /** SEO description — used for meta description and og/twitter description. */
  description: string
  /** Route path (e.g. "/sobre-mi"). Used to build canonical and OG URL. */
  path: string
  /** Optional OG-specific title (defaults to `title`). */
  ogTitle?: string
  /** Optional OG-specific description (defaults to `description`). */
  ogDescription?: string
  /** Optional route-specific OG image path (defaults to "/opengraph-image.png"). */
  ogImage?: string
  /** Optional OG image alt text (defaults to `ogTitle ?? title`). */
  ogImageAlt?: string
  /** OG type. Defaults to "website". Use "profile" for /sobre-mi. */
  ogType?: OgType
  /** Optional list of keywords. */
  keywords?: string[]
  /** Override robots — useful for legal pages (cookies/privacidad/terminos) that should not be indexed. */
  robots?: RobotsConfig
  /** Additional custom `<meta name="..." content="...">` entries. */
  other?: Record<string, string>
}

export interface ResolvedPageMetadata {
  title: string
  description: string
  canonicalUrl: string
  ogType: OgType
  ogTitle: string
  ogDescription: string
  ogImageUrl: string
  ogImageAlt: string
  keywords: string[]
  robotsContent: string
  googleBotContent: string
  other: Record<string, string>
}

const DEFAULT_ROBOTS: RobotsConfig = {
  index: true,
  follow: true,
  googleBot: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
}

export function buildPageMetadata({
  title,
  absoluteTitle = false,
  description,
  path,
  ogTitle,
  ogDescription,
  ogImage = "/opengraph-image.png",
  ogImageAlt,
  ogType = "website",
  keywords = [],
  robots,
  other = {},
}: PageMetadataInput): ResolvedPageMetadata {
  const siteUrl = getSiteUrl()
  const normalizedPath = path === "/" ? "" : path
  const canonicalUrl = `${siteUrl}${normalizedPath}`
  const resolvedTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`
  const resolvedRobots = robots ?? DEFAULT_ROBOTS
  const robotsContent = `${resolvedRobots.index ? "index" : "noindex"}, ${resolvedRobots.follow ? "follow" : "nofollow"}`
  const googleBotContent =
    resolvedRobots.googleBot ??
    `${robotsContent}, max-image-preview:large${resolvedRobots.index ? ", max-snippet:-1, max-video-preview:-1" : ""}`

  const ogImageUrl = ogImage.startsWith("http") ? ogImage : `${siteUrl}${ogImage}`

  return {
    title: resolvedTitle,
    description,
    canonicalUrl,
    ogType,
    ogTitle: ogTitle ?? title,
    ogDescription: ogDescription ?? description,
    ogImageUrl,
    ogImageAlt: ogImageAlt ?? ogTitle ?? title,
    keywords,
    robotsContent,
    googleBotContent,
    other,
  }
}
