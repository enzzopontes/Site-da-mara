import { test, expect, applyScenario, mockLog, AUTH_COOKIE, loginWithOtpUi } from "./support/fixtures"

const EMAIL = "teste@example.test" // dominio .test: reservado, nunca entrega e-mail

test.describe("login por codigo (OTP) com Supabase mockado", () => {
  test("e-mail -> codigo -> sessao criada e redireciona", async ({ page, context, net }) => {
    await applyScenario(context, {})
    await page.goto("/login?returnUrl=/cardapio")
    await loginWithOtpUi(page, EMAIL)
    expect((await mockLog()).some((e) => e.method === "POST" && e.path === "/auth/v1/otp")).toBe(true)

    // pathname exato: "/login?returnUrl=/cardapio" também casaria com uma regex de URL.
    await expect(page).toHaveURL((url) => url.pathname === "/cardapio")
    const cookies = await context.cookies()
    expect(cookies.some((c) => c.name === AUTH_COOKIE), "cookie de sessao Supabase").toBe(true)
    expect((await mockLog()).some((e) => e.path === "/auth/v1/verify")).toBe(true)
    expect(net.blocked).toEqual([])
  })

  test("codigo errado nao loga", async ({ page, context }) => {
    await applyScenario(context, {})
    await page.goto("/login")
    await loginWithOtpUi(page, EMAIL, "000000")

    await expect(page).toHaveURL(/\/login/)
    expect((await context.cookies()).some((c) => c.name === AUTH_COOKIE)).toBe(false)
  })
})
