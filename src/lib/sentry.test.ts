import { describe, expect, it } from "vitest"
import type { ErrorEvent } from "@sentry/nextjs"
import { scrubSentryEvent } from "./sentry"

describe("scrubSentryEvent", () => {
  it("elimina cookies, autorización, query strings y variables de entorno", () => {
    const event = {
      request: {
        url: "https://ludora.app/diary?token=secreto&usuario=1",
        cookies: { session: "secreto" },
        query_string: "token=secreto",
        env: { DATABASE_URL: "postgres://secreto" },
        headers: {
          Authorization: "Bearer secreto",
          Cookie: "session=secreto",
          Accept: "text/html",
        },
        data: {
          password: "secreto",
          title: "Entrada",
        },
      },
      user: { email: "persona@example.com" },
      extra: {
        apiKey: "secreto",
        profile: { accessToken: "secreto" },
      },
    } as unknown as ErrorEvent

    const scrubbed = scrubSentryEvent(event)

    expect(scrubbed.request?.url).toBe("https://ludora.app/diary")
    expect(scrubbed.request?.cookies).toBeUndefined()
    expect(scrubbed.request?.query_string).toBeUndefined()
    expect(scrubbed.request?.env).toBeUndefined()
    expect(scrubbed.request?.headers).toEqual({ Accept: "text/html" })
    expect(scrubbed.request?.data).toEqual({
      password: "[REDACTED]",
      title: "Entrada",
    })
    expect(scrubbed.user).toBeUndefined()
    expect(scrubbed.extra).toEqual({
      apiKey: "[REDACTED]",
      profile: { accessToken: "[REDACTED]" },
    })
    expect(JSON.stringify(scrubbed)).not.toContain("secreto")
  })
})
