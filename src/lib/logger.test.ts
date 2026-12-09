import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { captureException } = vi.hoisted(() => ({
  captureException: vi.fn(),
}))

vi.mock("@sentry/nextjs", () => ({
  captureException,
}))

import { logger } from "./logger"

const sensitiveMarker = "valor-que-no-debe-aparecer"

describe("logger", () => {
  let infoSpy: ReturnType<typeof vi.spyOn>
  let warnSpy: ReturnType<typeof vi.spyOn>
  let errorSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.clearAllMocks()
    infoSpy = vi.spyOn(console, "info").mockImplementation(() => {})
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
  })

  afterEach(() => {
    infoSpy.mockRestore()
    warnSpy.mockRestore()
    errorSpy.mockRestore()
    vi.unstubAllEnvs()
  })

  it("redacta claves sensibles anidadas sin distinguir mayúsculas", () => {
    vi.stubEnv("NODE_ENV", "production")

    logger.info("entrada creada", {
      user: {
        password: sensitiveMarker,
        Authorization: `Bearer ${sensitiveMarker}`,
      },
      config: {
        apiKey: sensitiveMarker,
        connection: { database_url: sensitiveMarker },
      },
    })

    const line = infoSpy.mock.calls[0]?.[0] as string
    const entry = JSON.parse(line)

    expect(entry.level).toBe("info")
    expect(entry.message).toBe("entrada creada")
    expect(entry.timestamp).toEqual(expect.any(String))
    expect(entry.context).toEqual({
      user: {
        password: "[REDACTED]",
        Authorization: "[REDACTED]",
      },
      config: {
        apiKey: "[REDACTED]",
        connection: { database_url: "[REDACTED]" },
      },
    })
    expect(line).not.toContain(sensitiveMarker)
  })

  it("escribe una línea JSON por log en producción", () => {
    vi.stubEnv("NODE_ENV", "production")

    logger.warn("aviso de producción", { token: sensitiveMarker })

    expect(warnSpy).toHaveBeenCalledTimes(1)

    const line = warnSpy.mock.calls[0]?.[0] as string

    expect(line).not.toContain("\n")
    expect(JSON.parse(line)).toEqual({
      level: "warn",
      message: "aviso de producción",
      timestamp: expect.any(String),
      context: { token: "[REDACTED]" },
    })
    expect(line).not.toContain(sensitiveMarker)
  })

  it("usa un formato legible en local", () => {
    vi.stubEnv("NODE_ENV", "development")

    logger.warn("aviso local", { cookie: sensitiveMarker })

    const line = warnSpy.mock.calls[0]?.[0] as string

    expect(line).toContain("WARN aviso local")
    expect(line).toContain("[REDACTED]")
    expect(line).not.toContain(sensitiveMarker)
  })

  it("evita referencias circulares al serializar el contexto", () => {
    vi.stubEnv("NODE_ENV", "production")

    const context: Record<string, unknown> = { name: "prueba" }
    context.self = context

    logger.info("contexto circular", context)

    const entry = JSON.parse(infoSpy.mock.calls[0]?.[0] as string)

    expect(entry.context).toEqual({
      name: "prueba",
      self: "[Circular]",
    })
  })

  it("reporta a Sentry solo cuando recibe un Error", () => {
    vi.stubEnv("NODE_ENV", "production")

    const error = new Error("fallo de prueba")

    logger.error("operación fallida", error, {
      token: sensitiveMarker,
      userId: "usuario-1",
    })

    expect(captureException).toHaveBeenCalledWith(error, {
      extra: {
        token: "[REDACTED]",
        userId: "usuario-1",
      },
    })

    const line = errorSpy.mock.calls[0]?.[0] as string

    expect(line).not.toContain(sensitiveMarker)
    expect(JSON.parse(line).context).toMatchObject({
      token: "[REDACTED]",
      userId: "usuario-1",
      error: {
        name: "Error",
        message: "fallo de prueba",
      },
    })
  })

  it("redacta email, password y token_hash sin dejar rastro del valor", () => {
    vi.stubEnv("NODE_ENV", "production")

    logger.info("registro recibido", {
      email: sensitiveMarker,
      password: sensitiveMarker,
      token_hash: sensitiveMarker,
    })

    const line = infoSpy.mock.calls[0]?.[0] as string
    const entry = JSON.parse(line)

    expect(entry.context).toEqual({
      email: "[REDACTED]",
      password: "[REDACTED]",
      token_hash: "[REDACTED]",
    })
    expect(line).not.toContain(sensitiveMarker)
  })
})
