import type { APIRoute, GetStaticPaths } from "astro"
import { renderPageOg } from "@/lib/og"
import { SERVICES, getService } from "@/lib/data/services"

export const prerender = true

export const getStaticPaths: GetStaticPaths = () =>
  SERVICES.map((service) => ({ params: { slug: service.slug } }))

export const GET: APIRoute = async ({ params }) => {
  const service = getService(params.slug ?? "")

  return renderPageOg({
    eyebrow: `Servicios · ${service?.title ?? ""}`.trim(),
    title: service?.heading ?? "Servicios",
    subtitle: service?.summary,
    particulars: service?.particulars,
  })
}
