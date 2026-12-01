import "server-only"

import * as Sentry from "@sentry/nextjs"
import { redactSensitiveValue } from "./redaction"

export type LogLevel = "debug" | "info" | "warn" | "error"
export type LogContext = Record<string, unknown>

type LogEntry = {
  level: LogLevel
  message: string
  timestamp: string
  context?: unknown
}

function isProduction() {
  return process.env.NODE_ENV === "production"
}

function serializeError(error: unknown): unknown {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    }
  }

  return error
}

function write(level: LogLevel, message: string, context?: LogContext) {
  const entry: LogEntry = {
    level,
    message,
    timestamp: new Date().toISOString(),
  }

  if (context !== undefined) {
    entry.context = redactSensitiveValue(context)
  }

  if (isProduction()) {
    const line = JSON.stringify(entry)

    switch (level) {
      case "debug":
        console.debug(line)
        break
      case "warn":
        console.warn(line)
        break
      case "error":
        console.error(line)
        break
      default:
        console.info(line)
    }

    return
  }

  const details =
    entry.context === undefined ? "" : ` ${JSON.stringify(entry.context)}`
  const line = `[${entry.timestamp}] ${level.toUpperCase()} ${message}${details}`

  switch (level) {
    case "debug":
      console.debug(line)
      break
    case "warn":
      console.warn(line)
      break
    case "error":
      console.error(line)
      break
    default:
      console.info(line)
  }
}

function error(message: string, errorValue?: unknown, context?: LogContext) {
  const mergedContext: LogContext = {
    ...(context ?? {}),
  }

  if (errorValue !== undefined) {
    mergedContext.error = serializeError(errorValue)
  }

  write(
    "error",
    message,
    Object.keys(mergedContext).length > 0 ? mergedContext : undefined,
  )

  if (errorValue instanceof Error) {
    Sentry.captureException(errorValue, {
      extra:
        context === undefined
          ? undefined
          : (redactSensitiveValue(context) as Record<string, unknown>),
    })
  }
}

export const logger = {
  debug(message: string, context?: LogContext) {
    write("debug", message, context)
  },
  info(message: string, context?: LogContext) {
    write("info", message, context)
  },
  warn(message: string, context?: LogContext) {
    write("warn", message, context)
  },
  error,
}
