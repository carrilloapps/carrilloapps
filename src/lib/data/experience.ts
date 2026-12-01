import type { ProjectMetric } from "@/types/project"

export interface ExperienceEntry {
  id: string
  /** Período — "2024 — Presente". */
  period: string
  /** Short form for the axis of the horizontal timeline: "2024". */
  since: string
  role: string
  company: string
  /** Optional brand logo (committed under /public/brands). */
  logo?: string
  /** Headline orientado a outcome — protagonista visual de la entrada. */
  outcome: string
  /** Descripción rica de lo que hiciste / contexto. */
  description: string
  /** Hasta 3 cifras que acompañan la entrada. */
  metrics?: ProjectMetric[]
  /** Stack técnico — se renderiza como línea sutil al pie. */
  technologies: string[]
}

/**
 * The career record, in one place.
 *
 * It used to live inside `experience-section.tsx`, which meant the horizontal
 * timeline on /sobre-mi could not read it without importing a component. Static
 * arrays belong in `src/lib/data` — see the AGENTS.md in this directory — so
 * both the home's compact list and the interactive timeline now render the same
 * source and can never drift apart.
 *
 * Ordered newest first; the timeline reverses it to run left to right.
 */
export const EXPERIENCE: ExperienceEntry[] = [
  {
    // Wenia Ltd is the digital-asset company of Grupo Cibest — the holding that
    // has been the parent of Bancolombia, Nequi, Wompi, Banistmo and Bam since
    // 19 May 2025, and which replaced "Grupo Bancolombia" as the corporate
    // name. Wenia is registered in Bermuda under a BMA class F licence,
    // operated out of Medellín, and distributed through Bancolombia and Nequi.
    //
    // Started 15 September 2026, so the entry describes the ground and what it
    // makes possible, never a result: no delivery claim here can be true yet,
    // and /servicios carries no Wenia evidence for the same reason. The figures
    // are properties of the platform and are labelled as such. The proof of what
    // this person has actually done sits in the four stops below it.
    id: "wenia",
    period: "2026 — Presente",
    since: "2026",
    role: "Senior Software Engineer",
    company: "Wenia Ltd",
    // Knocked out in --ledger-paper (#e8e6e1). The brand navy (#030370) reads
    // at 1.17:1 against the sheet's ground and would be invisible; every other
    // mark on this site is set in paper, so the wordmark follows.
    logo: "/assets/companies/wenia.png",
    outcome: "Criptoactivos con las garantías de un banco",
    description:
      "Senior Software Engineer en la compañía de criptoactivos del Grupo Cibest, la matriz de Bancolombia, Nequi y Wompi. El frente son los servicios detrás del exchange, de COPW —la stablecoin respaldada 1:1 en pesos sobre Polygon— y de la tarjeta que permite gastarla. Es infraestructura de pagos con el cumplimiento que exige una licencia bancaria y la liquidación de una cadena pública, distribuida por la banca más grande de Colombia: el mismo problema de los diez años anteriores sobre un riel nuevo.",
    metrics: [
      { value: "COPW", label: "Stablecoin en COP" },
      { value: "Polygon", label: "Liquidación on-chain" },
      { value: "Cibest", label: "Grupo financiero" },
    ],
    technologies: ["TypeScript", "Node.js", "Blockchain", "Stablecoins", "AWS"],
  },
  {
    id: "yummy",
    period: "2024 — 2026",
    since: "2024",
    role: "Tech Leader",
    company: "Yummy Inc. (YC S21)",
    logo: "/assets/companies/yummy.png",
    outcome: "Pagos de una super-app de LATAM a 2M tx/día",
    description:
      "Conduje un equipo de 7 desarrolladores en el diseño e implementación de herramientas de Pagos y Finanzas, escribiendo código con ellos. Medios de pago y arquitectura de microservicios que mejoraron la confiabilidad del sistema en un 40%.",
    metrics: [
      { value: "7", label: "Team players" },
      { value: "+40%", label: "Confiabilidad" },
      { value: "2M", label: "Tx/día" },
    ],
    technologies: ["Node.js", "React", "Azure", "AWS", "Microservicios"],
  },
  {
    // Recovered verbatim from the pre-redesign /sobre-mi (commit 6402124),
    // which dated it "may. 2023 - mar. 2024" and carried all three figures.
    // Shown as years here only to match the axis format of the other stops.
    id: "wompi",
    period: "2023 — 2024",
    since: "2023",
    role: "Sr. Developer Full Stack",
    company: "Wompi",
    outcome: "Open Banking con 99,9% de disponibilidad",
    description:
      "Participé en el desarrollo de la plataforma de pagos: integraciones con múltiples entidades bancarias y financieras, y mejoras de experiencia en checkout, dashboard y un flujo completo del panel administrativo. Ayudé a rediseñar la arquitectura del backend para soportar transacciones de Open Banking como iniciadores de pago, y trabajé con producto y UX en soluciones de pago que subieron la conversión de los comercios.",
    metrics: [
      { value: "99,9%", label: "Disponibilidad" },
      { value: "−35%", label: "Tiempo de proceso" },
      { value: "+28%", label: "Conversión" },
    ],
    technologies: ["Open Banking", "Pasarelas de pago", "Azure", "AWS", "Backend"],
  },
  {
    id: "cencosud",
    period: "2022 — 2023",
    since: "2022",
    role: "Developer Lead",
    company: "Cencosud S.A.",
    logo: "/assets/companies/cencosud.png",
    outcome: "2M+ transacciones semanales conciliadas con SAP",
    description:
      "Desarrollé herramientas y módulos de contabilidad con integración en SAP que gestionan cerca de 2 millones de transacciones semanales. Optimicé consultas de bases de datos y procesos batch, recortando el tiempo de procesamiento en un 60%.",
    metrics: [
      { value: "2M+", label: "Tx/semana" },
      { value: "−60%", label: "Tiempo" },
      { value: "SAP", label: "Integración" },
    ],
    technologies: ["TypeScript", "Amazon Redshift", "Terraform"],
  },
  {
    id: "sky",
    period: "2021 — 2022",
    since: "2021",
    role: "Sr. Software Engineer",
    company: "Sky Airline",
    logo: "/assets/companies/sky.png",
    outcome: "1M+ transacciones mensuales en mobile",
    description:
      "Construí varios microservicios — entre ellos la gestión de perfiles — y escalé hasta Tech Leader Backup. Junto a mi equipo desarrollé la nueva versión de AppSales mientras se sostenía la versión anterior con más de 1 millón de transacciones mensuales en Android e iOS.",
    metrics: [
      { value: "1M+", label: "Tx/mes mobile" },
      // Was `{ value: "iOS+", label: "Android" }`, which only read correctly
      // when value and label sat side by side. In a term/figure table it came
      // out as "ANDROID → iOS+".
      { value: "iOS · Android", label: "Plataformas" },
      { value: "5+", label: "Microservicios" },
    ],
    technologies: ["React Native", "NestJS", "Firebase", "GCP"],
  },
]
