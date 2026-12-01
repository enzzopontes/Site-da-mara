import { test, expect } from "./support/fixtures"

test("cardapio carrega produtos e imagens (Supabase mockado)", async ({ page, net }) => {
  await page.goto("/cardapio")
  for (const name of ["Calabresa Especial E2E", "Batata Hotdog E2E", "Coca-Cola 2L E2E"]) {
    await expect(page.getByText(name).first()).toBeVisible()
  }
  await expect(page.getByText("R$ 27,99").first()).toBeVisible()

  // Imagens dos produtos realmente decodificadas (naturalWidth > 0), nenhuma quebrada.
  const imgs = page.locator("img[alt$='E2E']")
  await expect(imgs).toHaveCount(3)
  await expect
    .poll(() => imgs.evaluateAll((els) => els.every((e) => (e as HTMLImageElement).complete && (e as HTMLImageElement).naturalWidth > 0)))
    .toBe(true)

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
  expect(net.blocked).toEqual([])
})
