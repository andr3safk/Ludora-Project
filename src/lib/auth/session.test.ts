import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClient, getClaims, redirect } = vi.hoisted(() => ({
  createClient: vi.fn(),
  getClaims: vi.fn(),
  redirect: vi.fn((destination: string) => {
    throw new Error(`redirect:${destination}`);
  }),
}));

vi.mock("@/lib/supabase/server", () => ({ createClient }));

vi.mock("next/navigation", () => ({ redirect }));

// En los tests no queremos memoización entre casos: `cache` se comporta como
// la identidad, pero la lógica de `getCurrentUser` se ejecuta igual.
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();

  return {
    ...actual,
    cache: (fn: unknown) => fn,
  };
});

import { getCurrentUser, requireUser } from "./session";

function claimsResponse(claims: { sub?: unknown; email?: unknown }) {
  return {
    data: {
      claims,
      header: { alg: "HS256", kid: "test", typ: "JWT" },
      signature: new Uint8Array(),
    },
    error: null,
  };
}

describe("getCurrentUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createClient.mockResolvedValue({ auth: { getClaims } });
  });

  it("devuelve el usuario cuando los claims son válidos", async () => {
    getClaims.mockResolvedValue(
      claimsResponse({ sub: "user-1", email: "player@example.com" }),
    );

    await expect(getCurrentUser()).resolves.toEqual({
      id: "user-1",
      email: "player@example.com",
    });
    expect(getClaims).toHaveBeenCalledTimes(1);
  });

  it("devuelve email null si el claim no es texto", async () => {
    getClaims.mockResolvedValue(claimsResponse({ sub: "user-1", email: 42 }));

    await expect(getCurrentUser()).resolves.toEqual({
      id: "user-1",
      email: null,
    });
  });

  it("trata la ausencia de datos y de error como sin sesión", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });

    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("trata un error de getClaims como sin sesión", async () => {
    getClaims.mockResolvedValue({
      data: null,
      error: new Error("sesión inválida"),
    });

    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("trata una excepción de getClaims como sin sesión", async () => {
    getClaims.mockRejectedValue(new Error("fallo de red"));

    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("trata un fallo al crear el cliente como sin sesión", async () => {
    createClient.mockRejectedValue(new Error("faltan variables de entorno"));

    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("exige un sub no vacío para considerar la sesión válida", async () => {
    getClaims.mockResolvedValue(claimsResponse({ sub: "" }));

    await expect(getCurrentUser()).resolves.toBeNull();

    getClaims.mockResolvedValue(claimsResponse({}));

    await expect(getCurrentUser()).resolves.toBeNull();
  });
});

describe("requireUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createClient.mockResolvedValue({ auth: { getClaims } });
  });

  it("redirige al login con /diary cuando no hay sesión", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });

    await expect(requireUser()).rejects.toThrow(
      "redirect:/login?next=%2Fdiary",
    );
    expect(redirect).toHaveBeenCalledWith("/login?next=%2Fdiary");
  });

  it("conserva un destino interno", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });

    await expect(requireUser("/stats?year=2026")).rejects.toThrow(
      "redirect:/login?next=%2Fstats%3Fyear%3D2026",
    );
    expect(redirect).toHaveBeenCalledWith("/login?next=%2Fstats%3Fyear%3D2026");
  });

  it("usa /diary cuando el destino no es seguro", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });

    await expect(requireUser("//evil.com")).rejects.toThrow(
      "redirect:/login?next=%2Fdiary",
    );
    expect(redirect).toHaveBeenCalledWith("/login?next=%2Fdiary");
  });

  it("no redirige cuando hay sesión", async () => {
    getClaims.mockResolvedValue(
      claimsResponse({ sub: "user-1", email: "player@example.com" }),
    );

    await expect(requireUser("/diary")).resolves.toEqual({
      id: "user-1",
      email: "player@example.com",
    });
    expect(redirect).not.toHaveBeenCalled();
  });
});
