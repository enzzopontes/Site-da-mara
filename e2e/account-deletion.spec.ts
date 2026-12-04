import { test, expect, applyScenario, mockLog, loginWithOtpUi } from "./support/fixtures"

/**
 * Regressao: usuario de login por codigo (OTP) NAO tem senha. A exclusao de conta nao pode exigir senha.
 * - sessao recente (< 10 min): exclui sem senha;
 * - sessao antiga (> 10 min): exige reautenticacao por CODIGO novo (nao senha) e depois exclui.
 * A rota /api/user/delete-data REAL roda, mas o backend (Supabase) e o mock local: nada real e alterado.
 */
const EMAIL = "teste@example.test"

async function fillAndSubmit(page: import("@playwright/test").Page) {
  await page.goto("/excluir-conta")
  await expect(page.getByLabel(/E-mail ou WhatsApp/)).toHaveValue(EMAIL)
  await page.getByLabel(/Digite EXCLUIR/).fill("EXCLUIR")
  // Campo de senha e opcional e fica vazio (usuario OTP).
  await expect(page.getByLabel(/Tem senha cadastrada/)).toHaveValue("")
  await page.getByRole("button", { name: "Solicitar Exclusão de Conta" }).click()
}

test.describe("exclusao de conta (usuario OTP, sem senha)", () => {
  test("sessao recente (2 min): exclui SEM senha", async ({ page, context, net }) => {
    await applyScenario(context, { user: { email: EMAIL, loginMinutesAgo: 2 } })
    await fillAndSubmit(page)

    await expect(page.getByText("Solicitação recebida com sucesso!")).toBeVisible()
    await expect(page.getByText(/LGPD-EXC-/)).toBeVisible()
    expect(net.deleteDataCalls).toHaveLength(1)
    expect(net.deleteDataCalls[0].body).not.toHaveProperty("password")

    // Anonimizacao aconteceu so no mock (service role fake).
    const writes = (await mockLog()).filter((e) => e.write)
    expect(writes.some((e) => e.path === "/rest/v1/profiles")).toBe(true)
    expect(net.blocked).toEqual([])
  })

  test("sessao antiga (30 min): pede codigo novo (nao senha), depois exclui", async ({ page, context, net }) => {
    await applyScenario(context, { user: { email: EMAIL, loginMinutesAgo: 30 } })
    await fillAndSubmit(page)

    const alert = page.getByRole("main").getByRole("alert")
    await expect(alert).toContainText("entre novamente com o código do e-mail")
    await expect(alert).not.toContainText(/senha/i)
    expect(net.deleteDataCalls[0].body).not.toHaveProperty("password")
    expect((await mockLog()).filter((e) => e.write && e.path === "/rest/v1/profiles")).toHaveLength(0)

    // Reautenticacao: vai ao login por codigo.
    await page.getByRole("button", { name: "Entrar novamente" }).click()
    await expect(page).toHaveURL(/\/login\?returnUrl=\/excluir-conta/)
    await loginWithOtpUi(page, EMAIL)

    // pathname exato: "/login?returnUrl=/excluir-conta" também casaria com uma regex de URL.
    await expect(page).toHaveURL((url) => url.pathname === "/excluir-conta")
    await fillAndSubmit(page)
    await expect(page.getByText("Solicitação recebida com sucesso!")).toBeVisible()
    expect(net.deleteDataCalls).toHaveLength(2)
    expect(net.deleteDataCalls[1].body).not.toHaveProperty("password")
  })

  test("perfil/seguranca: sessao recente exclui sem senha; antiga recebe reauth_required", async ({ page, context, net }) => {
    await applyScenario(context, { user: { email: EMAIL, loginMinutesAgo: 2 } })
    await page.goto("/perfil/seguranca")
    await page.getByPlaceholder('Digite "EXCLUIR" para liberar o botão').fill("EXCLUIR")
    await page.getByRole("button", { name: "Confirmar Exclusão Permanente da Conta" }).click()
    await expect(page.getByText(/Solicitação|protocolo/i).first()).toBeVisible()
    expect(net.deleteDataCalls).toHaveLength(1)
    expect(net.deleteDataCalls[0].body).not.toHaveProperty("password")

    await applyScenario(context, { user: { email: EMAIL, loginMinutesAgo: 30 } })
    await page.goto("/perfil/seguranca")
    await page.getByPlaceholder('Digite "EXCLUIR" para liberar o botão').fill("EXCLUIR")
    await page.getByRole("button", { name: "Confirmar Exclusão Permanente da Conta" }).click()
    await expect(page.getByText(/entre novamente com o código do e-mail/)).toBeVisible()
    expect(net.deleteDataCalls).toHaveLength(2)
  })
})
