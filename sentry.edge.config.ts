// Configuración de Sentry para el runtime de Edge (middleware y rutas edge).
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs"
import { getSentryOptions } from "./src/lib/sentry"

const options = getSentryOptions()

if (options.enabled) {
  Sentry.init(options)
}
