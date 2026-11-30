import type { APIRoute } from "astro"
import { renderPageOg } from "@/lib/og"

export const prerender = true

export const GET: APIRoute = async () =>
  renderPageOg({
    eyebrow: "Blog · Escritura técnica",
    title: "Qué se rompió y cómo se arregló",
    subtitle:
      "Incidentes reales de sistemas de pago, decisiones de arquitectura que envejecieron bien o mal, y liderazgo técnico en LATAM.",
    particulars: [
      { term: "Publicación", value: "Substack" },
      { term: "Dominio", value: "blog.carrillo.app" },
      { term: "Idioma", value: "Español" },
      { term: "Suscripción", value: "Gratuita" },
    ],
  })
