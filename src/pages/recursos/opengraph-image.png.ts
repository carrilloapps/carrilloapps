import type { APIRoute } from "astro"
import { renderPageOg } from "@/lib/og"

export const prerender = true

export const GET: APIRoute = async () =>
  renderPageOg({
    eyebrow: "Recursos",
    title: "Casos de impacto y repositorios",
    subtitle:
      "Sistemas financieros que diseñé y operé, con las métricas reales detrás, más los repositorios públicos de GitHub y GitLab.",
    particulars: [
      { term: "Fuentes", value: "GitHub · GitLab" },
      { term: "Lenguajes", value: "TS · Go · Python" },
      { term: "Métricas", value: "Reales" },
      { term: "Datos", value: "En vivo" },
    ],
  })
