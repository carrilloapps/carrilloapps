"use client"

import type { ReactNode } from "react"

export interface ThemeProviderProps {
  children: ReactNode
  attribute?: string
  defaultTheme?: string
  enableSystem?: boolean
  disableTransitionOnChange?: boolean
}

/**
 * The settlement ledger is a single dark surface (`#101820`) with no light mode.
 * `BaseLayout.astro` sets `class="dark"` on `<html>` statically, so this
 * provider is a lightweight passthrough that keeps the existing component contract.
 */
export function ThemeProvider({ children }: ThemeProviderProps) {
  return <>{children}</>
}
