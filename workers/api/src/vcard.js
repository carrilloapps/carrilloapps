import { PUBLIC_CORS_HEADERS, SECURITY_HEADERS } from "./http.js"

const VCARD_BODY = [
  "BEGIN:VCARD",
  "VERSION:3.0",
  "N:Carrillo Echenique;José;Porfirio;;",
  "FN:Junior Carrillo",
  "NICKNAME:Junior Carrillo",
  "ORG:Wenia Ltd (Grupo Cibest)",
  "TITLE:Senior Software Engineer",
  "EMAIL;TYPE=INTERNET,WORK:m@carrillo.app",
  "TEL;TYPE=CELL:+573003328389",
  "ADR;TYPE=WORK:;;Medellín;Antioquia;;Colombia",
  "URL:https://carrillo.app",
  "URL;TYPE=BLOG:https://blog.carrillo.app",
  "X-SOCIALPROFILE;TYPE=linkedin:https://linkedin.com/in/carrilloapps",
  "X-SOCIALPROFILE;TYPE=github:https://github.com/carrilloapps",
  "X-SOCIALPROFILE;TYPE=twitter:https://x.com/carrilloapps",
  "NOTE:Senior Software Engineer specializing in payment infrastructure, reconciliation, Open Banking, and stablecoins in LATAM.",
  "END:VCARD",
  "",
].join("\r\n")

export function handleVCard() {
  return new Response(VCARD_BODY, {
    status: 200,
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": 'inline; filename="junior-carrillo.vcf"',
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      ...PUBLIC_CORS_HEADERS,
      ...SECURITY_HEADERS,
    },
  })
}
