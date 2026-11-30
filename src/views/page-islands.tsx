"use client"

import { AppShell } from "@/components/providers/app-shell"
import Home from "@/views/home-view"
import SobreMi from "@/views/sobre-mi-view"
import ServicesPage from "@/views/servicios-view"
import ServicePage from "@/views/servicio-detail-view"
import Recursos from "@/views/recursos-view"
import BlogPage from "@/views/blog-view"
import Contacto from "@/views/contacto-view"
import Agendamiento from "@/views/agendamiento-view"
import CookiesPage from "@/views/cookies-view"
import PrivacidadPage from "@/views/privacidad-view"
import TerminosPage from "@/views/terminos-view"
import NotFound from "@/views/not-found-view"
import type { SubstackPost } from "@/lib/substack-service"

export function HomeIsland() {
  return (
    <AppShell>
      <Home />
    </AppShell>
  )
}

export function SobreMiIsland() {
  return (
    <AppShell>
      <SobreMi />
    </AppShell>
  )
}

export function ServicesIsland() {
  return (
    <AppShell>
      <ServicesPage />
    </AppShell>
  )
}

export function ServiceDetailIsland({ slug }: { slug: string }) {
  return (
    <AppShell>
      <ServicePage slug={slug} />
    </AppShell>
  )
}

export function RecursosIsland() {
  return (
    <AppShell>
      <Recursos />
    </AppShell>
  )
}

export function BlogIsland({ posts }: { posts: SubstackPost[] }) {
  return (
    <AppShell>
      <BlogPage posts={posts} />
    </AppShell>
  )
}

export function ContactoIsland() {
  return (
    <AppShell>
      <Contacto />
    </AppShell>
  )
}

export function AgendamientoIsland() {
  return (
    <AppShell>
      <Agendamiento />
    </AppShell>
  )
}

export function CookiesIsland() {
  return (
    <AppShell>
      <CookiesPage />
    </AppShell>
  )
}

export function PrivacidadIsland() {
  return (
    <AppShell>
      <PrivacidadPage />
    </AppShell>
  )
}

export function TerminosIsland() {
  return (
    <AppShell>
      <TerminosPage />
    </AppShell>
  )
}

export function NotFoundIsland() {
  return (
    <AppShell>
      <NotFound />
    </AppShell>
  )
}
