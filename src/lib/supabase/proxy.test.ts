import type { CookieMethodsServer } from "@supabase/ssr";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type ServerClientOptions = {
  cookies: CookieMethodsServer;
};

const { createServerClient, getClaims } = vi.hoisted(() => ({
  createServerClient: vi.fn(),
  getClaims: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({ createServerClient }));

import { updateSession } from "./proxy";

const VALID_CLAIMS = {
  data: {
    claims: { sub: "user-1", email: "player@example.com" },
    header: { alg: "HS256", kid: "test", typ: "JWT" },
    signature: new Uint8Array(),
  },
  error: null,
};

let cookieMethods: CookieMethodsServer | null = null;

function stubSupabaseEnv() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
}

function stubEmptySupabaseEnv() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
}

function createRequest(path: string): NextRequest {
  return new NextRequest(new URL(path, "https://ludora.example.com"));
}

function expectRedirect(response: Response, destination: string) {
  const location = response.headers.get("location");

  expect(location).not.toBeNull();

  const url = new URL(location ?? "");

  expect(`${url.pathname}${url.search}`).toBe(destination);
  expect(response.status).toBe(307);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
}

function expectNoRedirect(response: Response) {
  expect(response.headers.get("location")).toBeNull();
  expect(response.status).toBe(200);
}

beforeEach(() => {
  vi.clearAllMocks();
  cookieMethods = null;
  createServerClient.mockImplementation(
    (_url: string, _key: string, options: ServerClientOptions) => {
      cookieMethods = options.cookies;

      return { auth: { getClaims } };
    },
  );
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("updateSession sin variables públicas", () => {
  it("redirige al login una ruta privada y conserva ruta y query", async () => {
    stubEmptySupabaseEnv();

    const response = await updateSession(createRequest("/diary?x=1"));

    expectRedirect(response, "/login?next=%2Fdiary%3Fx%3D1");
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it("deja pasar una ruta pública", async () => {
    stubEmptySupabaseEnv();

    const response = await updateSession(createRequest("/"));

    expectNoRedirect(response);
    expect(createServerClient).not.toHaveBeenCalled();
  });
});

describe("updateSession con variables públicas", () => {
  beforeEach(() => {
    stubSupabaseEnv();
  });

  it("redirige al diario y copia las cookies refrescadas si ya hay sesión", async () => {
    getClaims.mockImplementation(async () => {
      await cookieMethods?.setAll?.(
        [
          {
            name: "sb-test-auth-token",
            value: "session-token",
            options: { path: "/" },
          },
        ],
        {
          "cache-control": "private, no-store",
          expires: "0",
          pragma: "no-cache",
        },
      );

      return VALID_CLAIMS;
    });

    const response = await updateSession(createRequest("/login"));

    expectRedirect(response, "/diary");
    expect(response.cookies.get("sb-test-auth-token")?.value).toBe(
      "session-token",
    );
    expect(response.headers.get("expires")).toBe("0");
    expect(response.headers.get("pragma")).toBe("no-cache");
    expect(createServerClient).toHaveBeenCalledWith(
      "https://test.supabase.co",
      "sb_publishable_test",
      expect.any(Object),
    );
  });

  it("redirige al login una ruta privada sin sesión y conserva ruta y query", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });

    const response = await updateSession(createRequest("/stats/2026?tab=mes"));

    expectRedirect(response, "/login?next=%2Fstats%2F2026%3Ftab%3Dmes");
  });

  it("redirige al login si getClaims lanza una excepción", async () => {
    getClaims.mockRejectedValue(new Error("fallo de red"));

    const response = await updateSession(createRequest("/diary"));

    expectRedirect(response, "/login?next=%2Fdiary");
  });

  it("redirige al login si getClaims devuelve error", async () => {
    getClaims.mockResolvedValue({
      data: null,
      error: { message: "sesión inválida" },
    });

    const response = await updateSession(createRequest("/diary"));

    expectRedirect(response, "/login?next=%2Fdiary");
  });

  it("deja pasar una ruta privada con sesión y evita el caché", async () => {
    getClaims.mockResolvedValue(VALID_CLAIMS);

    const response = await updateSession(createRequest("/diary"));

    expectNoRedirect(response);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(getClaims).toHaveBeenCalledTimes(1);
  });

  it("deja pasar una ruta pública sin sesión", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });

    const response = await updateSession(createRequest("/"));

    expectNoRedirect(response);
    expect(response.headers.get("cache-control")).toBeNull();
  });
});
