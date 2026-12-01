import { test, expect } from "./support/fixtures"

test.describe("home mobile 375x812", () => {
  test("sem overflow horizontal e subtitulo inteiro visivel", async ({ page, net }) => {
    await page.goto("/")
    const subtitle = page.getByText("Batatas • Massas • Omeletes • Saladas • Bebidas")
    await expect(subtitle).toBeVisible()

    // Subtitulo nao pode ficar cortado (line-clamp) nem estourar a largura.
    const box = await subtitle.evaluate((el) => ({
      clipped: el.scrollHeight > el.clientHeight + 1,
      right: el.getBoundingClientRect().right,
      left: el.getBoundingClientRect().left,
    }))
    expect(box.clipped, "subtitulo cortado").toBe(false)
    expect(box.left).toBeGreaterThanOrEqual(0)
    expect(box.right).toBeLessThanOrEqual(375)

    const m = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
      bsw: document.body.scrollWidth,
    }))
    expect(m.cw).toBe(375)
    expect(m.sw, "overflow horizontal no documento").toBeLessThanOrEqual(375)
    expect(m.bsw, "overflow horizontal no body").toBeLessThanOrEqual(375)
    expect(net.blocked, "requisicoes externas inesperadas").toEqual([])
  })
})
