import { test, expect, applyScenario, mockGeoApis, tilesCenter } from "./support/fixtures"

// Centro de Iacanga - SP (lib/delivery-area.ts).
const IACANGA = { latitude: -21.8928, longitude: -49.0226 }
const SAO_PAULO = { latitude: -23.5505, longitude: -46.6333 }

test.describe("endereco (mobile 375x812)", () => {
  test.beforeEach(async ({ context, page }) => {
    await applyScenario(context, { user: { loginMinutesAgo: 1 } })
    await context.grantPermissions(["geolocation"])
    await mockGeoApis(page)
  })

  test("mapa OSM/Leaflet abre centrado em Iacanga-SP", async ({ page, context, net }) => {
    await context.setGeolocation(IACANGA)
    await page.goto("/selecionar-endereco")
    await page.getByText("Usar localização atual").click()

    await expect(page.locator(".leaflet-container")).toBeVisible()
    await expect.poll(() => net.tiles.length, { message: "tiles OSM pedidos" }).toBeGreaterThan(0)
    const c = tilesCenter(net.tiles)!
    expect(Math.abs(c.lat - IACANGA.latitude)).toBeLessThan(0.05)
    expect(Math.abs(c.lng - IACANGA.longitude)).toBeLessThan(0.05)
    await expect(page.getByRole("button", { name: "Confirmar endereço de entrega" })).toBeEnabled()
    expect(net.blocked, "nada fora do localhost/mocks").toEqual([])
  })

  test("GPS fora da cidade: avisa e mantem o mapa em Iacanga", async ({ page, context, net }) => {
    await context.setGeolocation(SAO_PAULO)
    await page.goto("/selecionar-endereco")
    await page.getByText("Usar localização atual").click()

    await expect(page.getByText("Atendemos apenas Iacanga - SP").first()).toBeVisible()
    await expect(page.locator(".leaflet-container")).toBeVisible()
    await expect.poll(() => net.tiles.length).toBeGreaterThan(0)
    const c = tilesCenter(net.tiles)!
    // Nunca leva o mapa para São Paulo.
    expect(Math.abs(c.lat - IACANGA.latitude)).toBeLessThan(0.05)
    expect(Math.abs(c.lng - IACANGA.longitude)).toBeLessThan(0.05)
  })

  test("ponto fora de Iacanga (geocode devolve outra cidade) e bloqueado", async ({ page, context }) => {
    await context.setGeolocation(IACANGA)
    await page.unroute("**/api/geocode/reverse**")
    await mockGeoApis(page, { reverseCity: "Bauru" })
    await page.goto("/selecionar-endereco")
    await page.getByText("Usar localização atual").click()

    await expect(page.getByRole("alert").filter({ hasText: "Atendemos apenas Iacanga - SP" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Confirmar endereço de entrega" })).toBeDisabled()
  })

  test("formulario manual por CEP (ViaCEP mockado) preenche rua/bairro e bloqueia outra cidade", async ({ page, net }) => {
    await page.goto("/selecionar-endereco")
    await page.getByText("Buscar endereço e número").click()
    await page.getByRole("button", { name: "Digitar endereço manualmente" }).click()

    const cep = page.getByLabel(/CEP/)
    await cep.fill("17180000")
    await expect(page.getByText("CEP encontrado. Confira os dados abaixo.")).toBeVisible()
    await expect(page.getByLabel(/Rua|Logradouro/i).first()).toHaveValue("Rua Teste")

    await cep.fill("")
    await cep.fill("17000000")
    await expect(page.getByText("Esse CEP é de outra cidade. Entregamos apenas em Iacanga - SP.")).toBeVisible()

    await cep.fill("")
    await cep.fill("99999999")
    await expect(page.getByText("CEP não encontrado. Preencha o endereço manualmente.")).toBeVisible()
    expect(net.blocked).toEqual([])
  })
})
