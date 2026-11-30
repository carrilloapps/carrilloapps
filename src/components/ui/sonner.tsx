"use client"

import type * as React from "react"
import { Toaster as Sonner } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ theme = "dark", ...props }: ToasterProps) => {
  return (
    <Sonner
      theme={theme}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-ink-raised group-[.toaster]:text-paper group-[.toaster]:border-rule-strong group-[.toaster]:shadow-none",
          description: "group-[.toast]:text-paper-dim",
          actionButton: "group-[.toast]:bg-stamp group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-paper-dim",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
