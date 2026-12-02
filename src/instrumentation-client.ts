// Configuración de Sentry en el cliente.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs"
import { getSentryOptions } from "@/lib/sentry"

const options = getSentryOptions()

if (options.enabled) {
  Sentry.init(options)
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
