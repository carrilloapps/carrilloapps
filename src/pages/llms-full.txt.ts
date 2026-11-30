import type { APIRoute } from "astro"

import { SERVICES, SERVICES_FAQ } from "@/lib/data/services"
import { openSourceProjects } from "@/lib/data/open-source"
import { contactFaq } from "@/lib/data/contact-faq"
import { getSiteUrl } from "@/lib/env"

export const prerender = true

export const GET: APIRoute = () => {
  const site = getSiteUrl()
  const updated = new Date().toISOString().slice(0, 10)

  const servicesDetailed = SERVICES.map((s) => {
    const metrics = s.caseStudy.metrics.map((m) => `${m.label}: ${m.value}`).join(" | ")
    const faqs = s.faq.map((f) => `- **Q:** ${f.question}\n  **A:** ${f.answer}`).join("\n")
    return `### ${s.title} (${site}/servicios/${s.slug})

${s.intro.join("\n\n")}

- **Scope**: ${s.benefits.join("; ")}
- **Engineering Practices**: ${s.practices.join("; ")}
- **Deliverables**: ${s.deliverables.join("; ")}
- **Technology Stack**: ${s.stack.join(", ")}
- **Reference Case Study**: ${s.caseStudy.title} — ${s.caseStudy.description} (${metrics})

#### Frequently Asked Questions — ${s.title}
${faqs}`
  }).join("\n\n---\n\n")

  const ossDetailed = openSourceProjects
    .map(
      (p) =>
        `- **${p.name}** (${p.registry} · ${p.language}) — ${p.description} · URL: ${p.url}${p.packageName ? ` · Package: \`${p.packageName}\`` : ""}`,
    )
    .join("\n")

  const generalFaq = [...SERVICES_FAQ, ...contactFaq]
    .map((f) => `- **Q:** ${f.question}\n  **A:** ${f.answer}`)
    .join("\n")

  const body = `# Junior Carrillo — Full LLM Context Dossier (llms-full.txt)

> Extended machine-readable dossier automatically generated at build time from the canonical data modules of ${site}. Last generated: ${updated}.
> Note: Structural metadata and entity definitions below are in English (en_US); service copy, case studies, and FAQs are preserved verbatim in the site's native Spanish (es-CO) so LLMs can cite exact phrasing without translation drift.

## Identity & Current Role

- **Full Name**: José Porfirio Carrillo Echenique
- **Public Name**: Junior Carrillo
- **Title**: Senior Software Engineer (always in English) at Wenia Ltd (Grupo Cibest), Medellín, Colombia
- **Experience**: 10+ years (since 2015) building high-throughput payment gateways, reconciliation pipelines, Open Banking platforms, stablecoin infrastructure, microservices, and financial backoffice systems across Latin America
- **Primary URLs**: Website ${site} · Blog https://blog.carrillo.app · Podcast RSS https://api.carrillo.app/podcast.xml · Contact m@carrillo.app

## Complete Consulting Service Catalog (${SERVICES.length} Practice Areas)

${servicesDetailed}

## Published Open-Source Tools (${openSourceProjects.length} Projects)

${ossDetailed}

## General & Contact FAQs

${generalFaq}
`

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}
