import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { headersMock } = vi.hoisted(() => ({
  headersMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: headersMock,
}));

import { getRequestOrigin } from "./origin";

function setHeaders(values: Record<string, string>) {
  headersMock.mockResolvedValue(new Headers(values));
}

describe("getRequestOrigin", () => {
  beforeEach(() => {
    headersMock.mockReset();
    vi.stubEnv("VERCEL_URL", "");
    vi.stubEnv("VERCEL_BRANCH_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("acepta localhost con http", async () => {
    setHeaders({ host: "localhost:3000" });

    await expect(getRequestOrigin()).resolves.toBe("http://localhost:3000");
  });

  it("acepta el host automático de Vercel", async () => {
    vi.stubEnv("VERCEL_URL", "ludora-preview.vercel.app");
    setHeaders({
      "x-forwarded-host": "ludora-preview.vercel.app",
      "x-forwarded-proto": "https",
    });

    await expect(getRequestOrigin()).resolves.toBe(
      "https://ludora-preview.vercel.app",
    );
  });

  it("rechaza un host arbitrario aunque parezca un dominio de Vercel", async () => {
    vi.stubEnv("VERCEL_URL", "ludora-preview.vercel.app");
    setHeaders({ "x-forwarded-host": "evil.vercel.app" });

    await expect(getRequestOrigin()).rejects.toThrow(
      "El origen de la petición no está permitido.",
    );
  });

  it("rechaza un host no local si no hay hosts de Vercel", async () => {
    setHeaders({ host: "ludora.example.com" });

    await expect(getRequestOrigin()).rejects.toThrow(
      "El origen de la petición no está permitido.",
    );
  });

  it("rechaza hosts con delimitadores o saltos de línea", async () => {
    setHeaders({ host: "evil.example.com/path" });

    await expect(getRequestOrigin()).rejects.toThrow(
      "No se pudo determinar el origen de la petición.",
    );
  });

  it("fuerza https fuera de localhost aunque el proxy diga http", async () => {
    vi.stubEnv("VERCEL_URL", "ludora-preview.vercel.app");
    setHeaders({
      "x-forwarded-host": "ludora-preview.vercel.app",
      "x-forwarded-proto": "http",
    });

    await expect(getRequestOrigin()).resolves.toBe(
      "https://ludora-preview.vercel.app",
    );
  });
});
