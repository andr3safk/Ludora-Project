"use client"

import { useEffect } from "react"
import * as Sentry from "@sentry/nextjs"
import { RouteError } from "@/components/errors/route-error"

type ErrorProps = {
  error: Error & { digest?: string }
  reset?: () => void
  retry?: () => void
}

export default function Error({ error, reset, retry }: ErrorProps) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <RouteError
      error={error}
      onRetry={() => (retry ?? reset)?.()}
      fullPage
    />
  )
}
