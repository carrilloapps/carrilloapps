import type { APIRoute } from "astro"
import { renderPageOg } from "@/lib/og"

export const prerender = true

export const GET: APIRoute = async () =>
  renderPageOg({
    eyebrow: "Servicios",
    title: "Arquitectura de pagos que aguanta",
    subtitle:
      "Consultoría, auditoría y liderazgo técnico para plataformas financieras: microservicios, conciliación, observabilidad y cumplimiento desde el diseño.",
    particulars: [
      { term: "Formato", value: "Consultoría" },
      { term: "Frentes", value: "Arquitectura" },
      { term: "Volumen", value: "$50B COP/año" },
      { term: "Modalidad", value: "Remoto · LATAM" },
    ],
  })
