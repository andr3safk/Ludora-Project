import { withSentryConfig } from "@sentry/nextjs/config"
import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

const sentryBuildEnabled = Boolean(
  process.env.SENTRY_AUTH_TOKEN &&
    process.env.SENTRY_ORG &&
    process.env.SENTRY_PROJECT,
)

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,

  // Solo se suben source maps si hay token, organización y proyecto.
  // En CI (sin token) el build sigue funcionando y no se sube nada.
  sourcemaps: {
    disable: !sentryBuildEnabled,
  },

  // Los logs del plugin solo interesan en CI cuando la subida está activa.
  silent: !sentryBuildEnabled || !process.env.CI,

  widenClientFileUpload: sentryBuildEnabled,
  telemetry: false,
})
