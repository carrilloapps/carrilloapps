import satori from "satori"
import { Resvg } from "@resvg/resvg-js"

import { getSiteUrl } from "@/lib/env"

export const ogSize = { width: 1200, height: 630 }
export const ogContentType = "image/png"

/* -------------------------------------------------------------------------- */
/*  Graphite & Signal ledger palette — synced 1:1 with src/styles/globals.css */
/* -------------------------------------------------------------------------- */

const INK = "#101820"
const INK_RAISED = "#17202b"
const PAPER = "#d9d9d6"
const PAPER_DIM = "#a7adb5"
const PAPER_FAINT = "#8d959f"
const RULE = "#29323d"
const RULE_STRONG = "#3b4654"
const STAMP = "#ff4f42"
const SUPPORT = "#3bc9db"

/* -------------------------------------------------------------------------- */
/*  Typefaces                                                                 */
/* -------------------------------------------------------------------------- */

async function loadFonts() {
  const faces: { name: string; file: string; weight: 400 | 600 }[] = [
    { name: "Archivo", file: "archivo-600.ttf", weight: 600 },
    { name: "JetBrains Mono", file: "jetbrains-mono-400.ttf", weight: 400 },
  ]

  try {
    const { readFile } = await import("node:fs/promises")
    const { join } = await import("node:path")
    const dir = join(process.cwd(), "src", "lib", "fonts")

    return await Promise.all(
      faces.map(async (face) => ({
        name: face.name,
        data: await readFile(join(dir, face.file)),
        weight: face.weight,
        style: "normal" as const,
      })),
    )
  } catch {
    return undefined
  }
}

/* -------------------------------------------------------------------------- */
/*  Marks                                                                     */
/* -------------------------------------------------------------------------- */

function BrandCell({ size = 68 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      <rect width="64" height="64" fill={INK_RAISED} />
      <rect
        x="0.5"
        y="0.5"
        width="63"
        height="63"
        fill="none"
        stroke={RULE_STRONG}
        strokeWidth="1"
      />
      <path
        d="M 16 16 L 28 28 L 16 40"
        fill="none"
        stroke={PAPER}
        strokeWidth="7"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <rect x="35" y="32" width="15" height="7" fill={PAPER} />
      <rect x="0" y="56" width="64" height="8" fill={STAMP} />
    </svg>
  )
}

function Wordmark({ size }: { size: number }) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: "Archivo",
        fontSize: size,
        fontWeight: 600,
        letterSpacing: "-0.03em",
        color: PAPER,
      }}
    >
      carrillo
      <span style={{ color: PAPER_FAINT }}>.app</span>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  The card                                                                  */
/* -------------------------------------------------------------------------- */

interface Particular {
  term: string
  value: string
}

interface OgPageOptions {
  /** Section head under the wordmark — the ledger's column label. */
  eyebrow?: string
  /** Main page title. */
  title: string
  /** Supporting line under the title. */
  subtitle?: string
  /** Up to four ruled particulars cells along the foot. */
  particulars?: Particular[]
}

/**
 * A 1200×630 Graphite & Signal settlement-ledger social card.
 */
export async function renderPageOg({ eyebrow, title, subtitle, particulars = [] }: OgPageOptions) {
  const host = getSiteUrl().replace(/^https?:\/\//, "")
  const fonts = await loadFonts()
  const sans = fonts ? "Archivo" : "system-ui, sans-serif"
  const mono = fonts ? "JetBrains Mono" : "ui-monospace, monospace"
  const cells = particulars.slice(0, 4)

  const titleSize = title.length > 32 ? 60 : title.length > 18 ? 72 : 98

  const label = {
    fontFamily: mono,
    fontSize: 14,
    letterSpacing: "0.16em",
    textTransform: "uppercase" as const,
    color: PAPER_FAINT,
  }

  const svg = await satori(
    <div
      style={{
        width: ogSize.width,
        height: ogSize.height,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: INK,
        color: PAPER,
        fontFamily: sans,
        padding: "44px 56px 44px 68px",
        position: "relative",
      }}
    >
      {/* Background ruled ledger grid + left validation-stamp margin rule */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          left: 0,
          width: ogSize.width,
          height: ogSize.height,
        }}
      >
        {[2, 3, 4, 5, 6, 7].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              top: 0,
              left: ogSize.width * i * 0.125,
              width: 1,
              height: ogSize.height,
              background: RULE,
              opacity: 0.75,
            }}
          />
        ))}
        {/* Top accent hairline */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: ogSize.width,
            height: 4,
            background: STAMP,
          }}
        />
        {/* Margin rule */}
        <div
          style={{
            position: "absolute",
            top: 4,
            left: 40,
            width: 2,
            height: ogSize.height - 4,
            background: STAMP,
            opacity: 0.7,
          }}
        />
      </div>

      {/* Masthead */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: `1px solid ${RULE_STRONG}`,
          paddingBottom: 22,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <BrandCell size={66} />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <Wordmark size={30} />
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  width: 8,
                  height: 8,
                  background: STAMP,
                }}
              />
              <div style={{ ...label, letterSpacing: "0.14em", color: PAPER_DIM }}>
                {eyebrow ?? "Senior Software Engineer · Pagos e infraestructura"}
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "8px 14px",
            background: INK_RAISED,
            border: `1px solid ${RULE_STRONG}`,
            borderRadius: 6,
          }}
        >
          <div style={{ width: 6, height: 6, borderRadius: 9999, background: SUPPORT }} />
          <div style={{ ...label, color: PAPER, letterSpacing: "0.1em", fontSize: 13 }}>{host}</div>
        </div>
      </div>

      {/* Main statement entry */}
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div
          style={{
            fontFamily: sans,
            fontSize: titleSize,
            fontWeight: 600,
            lineHeight: 0.94,
            letterSpacing: "-0.04em",
            color: PAPER,
            maxWidth: 1040,
          }}
        >
          {title}
        </div>

        {subtitle ? (
          <div
            style={{
              fontFamily: sans,
              fontSize: 25,
              lineHeight: 1.42,
              color: PAPER_DIM,
              maxWidth: 940,
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>

      {/* Particulars strip */}
      {cells.length ? (
        <div
          style={{
            display: "flex",
            background: INK_RAISED,
            border: `1px solid ${RULE_STRONG}`,
            borderTop: `2px solid ${RULE_STRONG}`,
            borderRadius: 10,
          }}
        >
          {cells.map((cell, i) => (
            <div
              key={cell.term}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 7,
                flexGrow: 1,
                flexBasis: 0,
                padding: "18px 22px",
                borderLeft: i > 0 ? `1px solid ${RULE}` : "none",
              }}
            >
              <div style={label}>{cell.term}</div>
              <div style={{ fontFamily: sans, fontSize: 21, fontWeight: 600, color: PAPER }}>
                {cell.value}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>,
    { ...ogSize, fonts: fonts ?? [] },
  )

  const png = new Resvg(svg, {
    fitTo: { mode: "width", value: ogSize.width },
  })
    .render()
    .asPng()

  return new Response(new Uint8Array(png), {
    status: 200,
    headers: {
      "Content-Type": ogContentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  })
}
