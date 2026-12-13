import { expect, test } from "@playwright/test"

const privatePaths = ["/diary", "/search", "/stats", "/profile"] as const

for (const path of privatePaths) {
  test(`sin sesión, ${path} redirige al login conservando el destino`, async ({
    page,
  }) => {
    await page.goto(path)

    await expect(page).toHaveURL(/\/login\?next=/)

    const url = new URL(page.url())
    expect(url.pathname).toBe("/login")
    expect(url.searchParams.get("next")).toBe(path)
  })
}

test("un next malicioso se ignora y no muestra el aviso de continuación", async ({
  page,
  baseURL,
}) => {
  await page.goto("/login?next=//evil.example")

  const expectedOrigin = new URL(baseURL ?? "http://localhost:3000").origin
  expect(new URL(page.url()).origin).toBe(expectedOrigin)

  await expect(page.locator('input[name="next"]')).toHaveValue("/diary")
  await expect(
    page.getByText("Inicia sesión para continuar", { exact: true }),
  ).toHaveCount(0)
})

test("conserva un next interno con query y muestra el aviso", async ({
  page,
}) => {
  await page.goto("/login?next=/stats?year=2026")

  await expect(
    page.getByText("Inicia sesión para continuar", { exact: true }),
  ).toBeVisible()
  await expect(page.locator('input[name="next"]')).toHaveValue(
    "/stats?year=2026",
  )
})

test("expone etiquetas accesibles y controles del formulario", async ({
  page,
}) => {
  await page.goto("/login")

  await expect(
    page.getByLabel("Correo electrónico", { exact: true }),
  ).toBeVisible()
  await expect(page.getByLabel("Contraseña", { exact: true })).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Mostrar contraseña" }),
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Iniciar sesión" }),
  ).toBeVisible()
})

test("muestra el resumen al enviar vacío y enfoca el correo", async ({
  page,
}) => {
  await page.goto("/login")

  await page.getByRole("button", { name: "Iniciar sesión" }).click()

  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Revisa los datos del formulario." }),
  ).toBeVisible()
  await expect(page.locator("#email")).toBeFocused()
})

test("las rutas públicas de apoyo siguen disponibles", async ({ page }) => {
  const health = await page.request.get("/api/health")
  expect(health.status()).toBe(200)

  const design = await page.request.get("/design")
  expect(design.status()).toBe(200)

  await page.goto("/register")
  await expect(page.getByRole("button", { name: "Crear cuenta" })).toBeVisible()
})
