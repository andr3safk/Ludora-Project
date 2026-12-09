import { describe, expect, it } from "vitest";

import { safeNextPath } from "./next-path";

describe("safeNextPath", () => {
  it("acepta rutas internas", () => {
    expect(safeNextPath("/diary")).toBe("/diary");
    expect(safeNextPath("/diary?x=1")).toBe("/diary?x=1");
    expect(safeNextPath("/diary#entradas")).toBe("/diary#entradas");
    expect(safeNextPath("/")).toBe("/");
  });

  it("usa el fallback cuando no hay valor", () => {
    expect(safeNextPath(null)).toBe("/diary");
    expect(safeNextPath(undefined)).toBe("/diary");
    expect(safeNextPath("")).toBe("/diary");
    expect(safeNextPath(null, "/login")).toBe("/login");
  });

  it("rechaza rutas protocol-relative y esquemas externos", () => {
    expect(safeNextPath("//evil.com")).toBe("/diary");
    expect(safeNextPath("//evil.com/ruta")).toBe("/diary");
    expect(safeNextPath("https://x")).toBe("/diary");
    expect(safeNextPath("http://evil.com")).toBe("/diary");
    expect(safeNextPath("javascript:alert(1)")).toBe("/diary");
  });

  it("rechaza barras invertidas y su versión codificada", () => {
    expect(safeNextPath("/\\evil.com")).toBe("/diary");
    expect(safeNextPath("/\\\\evil.com")).toBe("/diary");
    expect(safeNextPath("/%5cevil.com")).toBe("/diary");
    expect(safeNextPath("/%5Cevil.com")).toBe("/diary");
    expect(safeNextPath("/ruta%5c")).toBe("/diary");
  });

  it("rechaza espacios y caracteres de control", () => {
    expect(safeNextPath("/dia rio")).toBe("/diary");
    expect(safeNextPath("/diary\n")).toBe("/diary");
    expect(safeNextPath("/diary\t")).toBe("/diary");
  });
});
