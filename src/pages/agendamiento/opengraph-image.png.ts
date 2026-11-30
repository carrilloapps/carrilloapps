import type { APIRoute } from "astro"
import { renderPageOg } from "@/lib/og"

export const prerender = true

export const GET: APIRoute = async () =>
  renderPageOg({
    eyebrow: "Agendamiento",
    title: "Agendar una asesoría",
    subtitle:
      "60 minutos sobre tu arquitectura de pagos: el problema concreto, los riesgos que veo priorizados, y siguientes pasos accionables.",
    particulars: [
      { term: "Duración", value: "60 minutos" },
      { term: "Formato", value: "Videollamada" },
      { term: "Zona", value: "America/Bogotá" },
      { term: "Agenda", value: "Cal.com" },
    ],
  })
