import { defineConfig } from "astro/config"
import cloudflare from "@astrojs/cloudflare"
import react from "@astrojs/react"
import tailwindcss from "@tailwindcss/vite"

const siteUrl = process.env.PUBLIC_SITE_URL || "https://carrillo.app"

export default defineConfig({
  site: siteUrl,
  output: "static",
  trailingSlash: "never",
  build: {
    format: "file",
  },
  session: false,
  adapter: cloudflare({
    imageService: "compile",
    prerenderEnvironment: "node",
  }),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      // React 19 on Cloudflare Workers requires react-dom/server.edge in SSR.
      alias: import.meta.env?.PROD
        ? {
            "react-dom/server": "react-dom/server.edge",
          }
        : undefined,
    },
  },
})
