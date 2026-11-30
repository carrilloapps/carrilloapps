"use client"

import type { AriaRole, ReactNode } from "react"

interface AnimatedSectionProps {
  children: ReactNode
  delay?: number
  className?: string
  id?: string
  backgroundImage?: string
  imagePosition?: "left" | "right" | "top" | "bottom" | "center"
  imageOpacity?: number
  role?: AriaRole
  "aria-labelledby"?: string
  "aria-label"?: string
  "aria-describedby"?: string
}

export function AnimatedSection({
  children,
  className = "",
  id,
  backgroundImage,
  imagePosition = "right",
  imageOpacity = 0.2,
  role,
  "aria-labelledby": ariaLabelledby,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedby,
}: AnimatedSectionProps) {
  return (
    <section
      className={`${className} relative`}
      id={id}
      role={role}
      aria-labelledby={ariaLabelledby}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedby}
    >
      {backgroundImage && (
        <div className="absolute inset-0 -z-10 overflow-hidden" style={{ opacity: imageOpacity }}>
          <div
            className={`absolute ${
              imagePosition === "left"
                ? "top-0 bottom-0 left-0 w-1/2"
                : imagePosition === "right"
                  ? "top-0 right-0 bottom-0 w-1/2"
                  : imagePosition === "top"
                    ? "top-0 right-0 left-0 h-1/2"
                    : imagePosition === "bottom"
                      ? "right-0 bottom-0 left-0 h-1/2"
                      : "inset-0"
            }`}
          >
            <img
              src={backgroundImage}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-ink via-transparent to-ink opacity-80" />
          </div>
        </div>
      )}
      {children}
    </section>
  )
}
