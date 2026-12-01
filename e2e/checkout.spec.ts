import { test, expect, applyScenario, mockGeoApis } from "./support/fixtures"

test("carrinho -> checkout ate a tela de pagamento, sem pagar", async ({ page, context, net }) => {
  await applyScenario(context, { user: { loginMinutesAgo: 1 } })
  await mockGeoApis(page)
  const mpCalls: string[] = []
  const orderWrites: string[] = []
  page.on("request", (r) => {
    if (r.url().includes("/api/mercadopago/")) mpCalls.push(r.url())
    if (/\/rest\/v1\/(rpc\/create_order|orders)/.test(r.url()) && r.method() !== "GET") orderWrites.push(r.url())
  })

  await page.goto("/cardapio")
  await page.getByRole("button", { name: /adicionar Calabresa Especial E2E/ }).first().click()
  await page.getByRole("button", { name: /^Adicionar\s+R\$ 27,99/ }).click()
  await page.getByText("Ver sacola").first().click()

  await expect(page).toHaveURL(/\/checkout/)
  await expect(page.getByText("ITENS NO SEU PEDIDO (1)")).toBeVisible()
  await expect(page.getByText("Calabresa Especial E2E").first()).toBeVisible()
  await page.getByRole("button", { name: "Continuar para Entrega" }).click()

  await expect(page.getByText("Etapa 2 de 3: Entrega")).toBeVisible()
  await page.getByPlaceholder("17180-000").fill("17180000")
  await expect(page.getByPlaceholder("Nome da rua")).toHaveValue("Rua Teste")
  await page.getByPlaceholder("123").fill("100")
  await page.getByPlaceholder(/\(\d\d\)|DDD|99999/).first().fill("14999990000")
  await page.getByRole("button", { name: "Ir para Pagamento" }).click()

  await expect(page.getByText("Etapa 3 de 3")).toBeVisible()
  await expect(page.getByText(/Pix/i).first()).toBeVisible()
  // Nada foi pago nem criado.
  expect(mpCalls, "nenhuma chamada ao Mercado Pago").toEqual([])
  expect(orderWrites, "nenhum pedido criado").toEqual([])
  expect(net.blocked).toEqual([])
})
