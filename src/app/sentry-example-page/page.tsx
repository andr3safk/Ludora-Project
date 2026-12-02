import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SentryExampleClient } from "./sentry-example-client"

export const metadata: Metadata = {
  title: "Ejemplo de Sentry",
}

export default function SentryExamplePage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound()
  }

  return <SentryExampleClient />
}
