import { beforeEach, describe, expect, it, vi } from "vitest"

const { loggerError, unstableRethrow } = vi.hoisted(() => ({
  loggerError: vi.fn(),
  unstableRethrow: vi.fn(),
}))

vi.mock("@/lib/logger", () => ({
  logger: {
    error: loggerError,
  },
}))

vi.mock("next/navigation", () => ({
  unstable_rethrow: unstableRethrow,
}))

import { apiError, withErrorHandling } from "./errors"

describe("apiError", () => {
  it("devuelve el código de estado y el cuerpo de error esperado", async () => {
    const response = apiError(404, "NOT_FOUND", "No encontrado")

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "NOT_FOUND",
        message: "No encontrado",
      },
    })
  })
})

describe("withErrorHandling", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    unstableRethrow.mockImplementation(() => {})
  })

  it("deja pasar la respuesta cuando el handler funciona", async () => {
    const handler = withErrorHandling(async () =>
      Response.json({ ok: true }, { status: 200 }),
    )

    const response = await handler()

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ ok: true })
    expect(loggerError).not.toHaveBeenCalled()
  })

  it("captura excepciones, las registra y responde con un 500 genérico", async () => {
    const handler = withErrorHandling(async () => {
      throw new Error("detalle interno que no debe salir")
    })

    const response = await handler()
    const body = (await response.json()) as {
      error: { code: string; message: string }
    }

    expect(response.status).toBe(500)
    expect(body).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Ocurrió un error inesperado. Inténtalo de nuevo.",
      },
    })
    expect(JSON.stringify(body)).not.toContain("detalle interno")
    expect(loggerError).toHaveBeenCalledTimes(1)
    expect(loggerError).toHaveBeenCalledWith(
      "Error no controlado en route handler",
      expect.any(Error),
      { originalError: expect.any(Error) },
    )
  })

  it("reenvía los errores internos de Next sin registrarlos ni responder 500", async () => {
    const internalError = Object.assign(new Error("NEXT_NOT_FOUND"), {
      digest: "NEXT_NOT_FOUND",
    })

    unstableRethrow.mockImplementation((error: unknown) => {
      if (error === internalError) {
        throw error
      }
    })

    const handler = withErrorHandling(async () => {
      throw internalError
    })

    await expect(handler()).rejects.toBe(internalError)
    expect(unstableRethrow).toHaveBeenCalledWith(internalError)
    expect(loggerError).not.toHaveBeenCalled()
  })

  it("normaliza valores que no son Error antes de registrarlos", async () => {
    const handler = withErrorHandling(async () => {
      throw "fallo en texto"
    })

    const response = await handler()

    expect(response.status).toBe(500)
    expect(loggerError).toHaveBeenCalledWith(
      "Error no controlado en route handler",
      expect.any(Error),
      { originalError: "fallo en texto" },
    )
  })
})
