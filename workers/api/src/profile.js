import { jsonResponse } from "./http.js"

const CANONICAL_PROFILE = {
  schemaVersion: "1.0.0",
  name: "Junior Carrillo",
  fullName: "José Porfirio Carrillo Echenique",
  title: "Senior Software Engineer",
  company: {
    name: "Wenia Ltd",
    parentGroup: "Grupo Cibest",
    url: "https://www.wenia.com",
    since: "2026-09",
  },
  location: {
    city: "Medellín",
    country: "Colombia",
    timezone: "America/Bogota",
    remote: true,
  },
  languages: ["es-CO", "en-US"],
  experienceYears: "10+",
  specialties: [
    "Payment Infrastructure",
    "Financial Reconciliation",
    "Open Banking",
    "Stablecoin & On-Chain Settlement",
    "Backoffice Platforms",
    "Technical Leadership",
    "Cloud Architecture",
  ],
  trackRecord: [
    {
      period: "2026 — present",
      role: "Senior Software Engineer",
      organization: "Wenia Ltd (Grupo Cibest)",
      highlights: "Digital-asset exchange, COPW stablecoin on Polygon, custody and settlement",
    },
    {
      period: "2024 — 2026",
      role: "Tech Leader — Payments & Finance",
      organization: "Yummy Inc. (YC S21)",
      highlights: "Billing cycle 4 days -> 15 min; 12M invoices/quarter; 2M daily txns; team of 7",
    },
    {
      period: "2023 — 2024",
      role: "Senior Full Stack Developer",
      organization: "Wompi (Bancolombia)",
      highlights: "Colombia's first Open Banking platform; 13M payers; 40K merchants; 99.9% uptime",
    },
    {
      period: "2022 — 2023",
      role: "Developer Lead",
      organization: "Cencosud S.A.",
      highlights: "Accounting & SAP integrations; 2M+ weekly txns reconciled; -60% processing time",
    },
    {
      period: "2021 — 2022",
      role: "Senior Software Engineer",
      organization: "Sky Airline",
      highlights: "Mobile sales microservices supporting 1M+ monthly transactions",
    },
  ],
  links: {
    website: "https://carrillo.app",
    blog: "https://blog.carrillo.app",
    podcast: "https://blog.carrillo.app/podcast",
    podcastRss: "https://api.carrillo.app/podcast.xml",
    jsonFeed: "https://api.carrillo.app/feed.json",
    rss: "https://carrillo.app/rss.xml",
    sitemapIndex: "https://api.carrillo.app/sitemap.xml",
    llms: "https://carrillo.app/llms.txt",
    llmsFull: "https://carrillo.app/llms-full.txt",
    github: "https://github.com/carrilloapps",
    gitlab: "https://gitlab.com/carrilloapps",
    linkedin: "https://linkedin.com/in/carrilloapps",
    x: "https://x.com/carrilloapps",
    email: "mailto:m@carrillo.app",
  },
}

export function handleProfileJson() {
  return jsonResponse(CANONICAL_PROFILE, {
    cacheControl: "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
  })
}
