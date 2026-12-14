import { describe, expect, it } from "vitest";

import { navItems } from "@/config/navigation";

import { buildLoginRedirect, isAuthOnlyPath, isPrivatePath } from "./routes";

describe("isPrivatePath", () => {
  it("acepta las rutas privadas exactas y sus subrutas", () => {
    for (const pathname of [
      "/diary",
      "/diary/",
      "/diary/subruta",
      "/search",
      "/search?q=zelda",
      "/stats",
      "/stats/2026",
      "/profile",
      "/profile/edit",
    ]) {
      expect(isPrivatePath(pathname)).toBe(true);
    }
  });

  it("ignora query y hash", () => {
    expect(isPrivatePath("/diary?x=1")).toBe(true);
    expect(isPrivatePath("/diary#entradas")).toBe(true);
    expect(isPrivatePath("/diary?x=1#entradas")).toBe(true);
  });

  it("no confunde prefijos parecidos", () => {
    expect(isPrivatePath("/diary-x")).toBe(false);
    expect(isPrivatePath("/diaryx")).toBe(false);
    expect(isPrivatePath("/search-avanzado")).toBe(false);
    expect(isPrivatePath("/profiles")).toBe(false);
    expect(isPrivatePath("/")).toBe(false);
    expect(isPrivatePath("/login")).toBe(false);
  });

  it("distingue mayúsculas porque las rutas de Next las distinguen", () => {
    expect(isPrivatePath("/Diary")).toBe(false);
    expect(isPrivatePath("/SEARCH")).toBe(false);
  });

  it("cubre todos los enlaces de la navegación", () => {
    for (const item of navItems) {
      expect(isPrivatePath(item.href)).toBe(true);
    }
  });
});

describe("isAuthOnlyPath", () => {
  it("acepta solo /login y /register exactos", () => {
    expect(isAuthOnlyPath("/login")).toBe(true);
    expect(isAuthOnlyPath("/register")).toBe(true);
    expect(isAuthOnlyPath("/register/check-email")).toBe(false);
    expect(isAuthOnlyPath("/login/recuperar")).toBe(false);
  });

  it("acepta query y hash", () => {
    expect(isAuthOnlyPath("/login?next=%2Fdiary")).toBe(true);
    expect(isAuthOnlyPath("/register#formulario")).toBe(true);
    expect(isAuthOnlyPath("/login?next=%2Fdiary#formulario")).toBe(true);
  });

  it("distingue mayúsculas", () => {
    expect(isAuthOnlyPath("/Login")).toBe(false);
    expect(isAuthOnlyPath("/Register")).toBe(false);
  });
});

describe("buildLoginRedirect", () => {
  it("construye el login con el destino codificado", () => {
    expect(buildLoginRedirect("/diary")).toBe("/login?next=%2Fdiary");
  });

  it("incluye la query del destino", () => {
    expect(buildLoginRedirect("/diary", "?page=2")).toBe(
      "/login?next=%2Fdiary%3Fpage%3D2",
    );
    expect(buildLoginRedirect("/diary", "page=2")).toBe(
      "/login?next=%2Fdiary%3Fpage%3D2",
    );
    expect(buildLoginRedirect("/search?q=zelda&page=2")).toBe(
      "/login?next=%2Fsearch%3Fq%3Dzelda%26page%3D2",
    );
  });

  it("conserva el hash del destino", () => {
    expect(buildLoginRedirect("/diary#entradas")).toBe(
      "/login?next=%2Fdiary%23entradas",
    );
  });

  it("cae a /diary ante destinos maliciosos", () => {
    for (const pathname of [
      "//evil.com",
      "//evil.com/diary",
      "https://evil.com",
      "javascript:alert(1)",
      "/\\evil.com",
      "/%5cevil.com",
    ]) {
      expect(buildLoginRedirect(pathname)).toBe("/login?next=%2Fdiary");
    }
  });

  it("vuelve a codificar la query del destino sin dejarla cruda", () => {
    expect(buildLoginRedirect("/search?q=pokémon")).toBe(
      "/login?next=%2Fsearch%3Fq%3Dpok%25C3%25A9mon",
    );
  });
});
