import { expect, test } from "@playwright/test";

test.describe("registro", () => {
  test("expone etiquetas accesibles para los tres campos", async ({
    page,
  }) => {
    await page.goto("/register");

    await expect(
      page.getByLabel("Correo electrónico", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByLabel("Nombre de usuario", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByLabel("Contraseña", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Mostrar contraseña" }),
    ).toBeVisible();
  });

  test("muestra errores al enviar vacío y enfoca el primer campo inválido", async ({
    page,
  }) => {
    await page.goto("/register");

    await page.getByRole("button", { name: "Crear cuenta" }).click();

    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Revisa los datos del formulario." }),
    ).toBeVisible();
    await expect(page.locator("#email")).toBeFocused();
  });

  test("el enlace de confirmación sin parámetros lleva a verification-failed", async ({
    page,
  }) => {
    await page.goto("/auth/confirm");

    await expect(page).toHaveURL(/\/verification-failed$/);
    await expect(
      page.getByText(
        "El enlace no es válido o ya expiró. Si ya verificaste tu correo, inicia sesión",
      ),
    ).toBeVisible();
  });

  test("un next malicioso no saca del sitio", async ({ page, baseURL }) => {
    await page.goto("/auth/confirm?next=//evil.example");

    await expect(page).toHaveURL(/\/verification-failed$/);

    const currentOrigin = new URL(page.url()).origin;
    const expectedOrigin = new URL(
      baseURL ?? "http://localhost:3000",
    ).origin;

    expect(currentOrigin).toBe(expectedOrigin);
  });
});
