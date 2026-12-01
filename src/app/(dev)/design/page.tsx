import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { DesignShowcase } from "./design-showcase"

export const metadata: Metadata = {
  title: "Sistema de diseño",
}

export default function DesignPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound()
  }

  return <DesignShowcase />
}
