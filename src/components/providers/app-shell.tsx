"use client"

import type { ReactNode } from "react"

import { Providers } from "@/components/providers/providers"
import { ThemeProvider } from "@/components/providers/theme-provider"
import { MotionPreferencesProvider } from "@/components/providers/motion-preferences-provider"
import { PageLoadingProvider } from "@/components/feedback/page-loading-context"
import { SkipLink } from "@/components/layout/skip-link"
import { GlobalPageLoader } from "@/components/feedback/global-page-loader"
import { ScrollToTop } from "@/components/layout/scroll-to-top"
import { CookieConsent } from "@/components/feedback/cookie-consent"
import { Toaster } from "@/components/ui/sonner"
import { GoogleAnalytics, MicrosoftClarity } from "@/components/analytics"

/**
 * Shared client application shell mounted by every Astro page.
 * Preserves Constitution Article 2: PageLoadingProvider -> DynamicBackground ->
 * SiteHeader -> main -> SiteFooter, plus TanStack Query, nuqs, Toaster, and
 * consent-gated analytics.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
        <MotionPreferencesProvider>
          <PageLoadingProvider>
            <SkipLink />
            <GlobalPageLoader />
            <ScrollToTop />
            {children}
            <CookieConsent />
            <Toaster richColors closeButton position="bottom-right" theme="dark" />
          </PageLoadingProvider>
        </MotionPreferencesProvider>
      </ThemeProvider>
      <GoogleAnalytics />
      <MicrosoftClarity />
    </Providers>
  )
}
