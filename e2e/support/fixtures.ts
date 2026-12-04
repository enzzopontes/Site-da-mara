import { test as base, expect, type Page, type BrowserContext } from "@playwright/test"

export const MOCK_ORIGIN = "http://127.0.0.1:3199"
export const FAKE_SUPABASE_ORIGIN = "https://e2e-fake.supabase.co"
const APP_ORIGIN = "http://localhost:3100"
/** Nome do cookie de sessão do @supabase/ssr para o host fictício (primeiro label do host). */
export const AUTH_COOKIE = "sb-e2e-fake-auth-token"

export type Scenario = {
  /** Sem `user` = visitante deslogado. */
  user?: { email?: string; fullName?: string; loginMinutesAgo?: number }
  tables?: Record<string, unknown[]>
  validOtp?: string
}

// 1x1 PNG transparente: tiles do OSM e afins nunca vão à internet.
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
)

export type NetLog = { blocked: string[]; tiles: string[]; deleteDataCalls: { body: unknown }[] }

async function installNetworkGuards(context: BrowserContext, net: NetLog) {
  // 1) Catch-all: tudo que NÃO é localhost vira erro (e fica registrado). Registrado primeiro = menor prioridade.
  await context.route(
    (url) => !["localhost", "127.0.0.1"].includes(url.hostname) && url.protocol.startsWith("http"),
    async (route) => {
      const url = new URL(route.request().url())
      if (/tile\.openstreetmap\.org$/.test(url.hostname)) {
        net.tiles.push(url.pathname)
        return route.fulfill({ status: 200, contentType: "image/png", body: PNG_1X1 })
      }
      net.blocked.push(`${route.request().method()} ${url.origin}${url.pathname}`)
      return route.abort("blockedbyclient")
    },
  )

  // 2) Supabase falso: o navegador fala com o mock local (fetch via Node, sem CSP no caminho).
  await context.route(`${FAKE_SUPABASE_ORIGIN}/**`, async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (req.method() === "OPTIONS") {
      return route.fulfill({
        status: 204,
        headers: {
          "access-control-allow-origin": APP_ORIGIN,
          "access-control-allow-credentials": "true",
          "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, prefer, range, accept-profile, content-profile, x-supabase-api-version",
          "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD",
        },
      })
    }
    const response = await route.fetch({ url: `${MOCK_ORIGIN}${url.pathname}${url.search}` })
    await route.fulfill({
      response,
      headers: {
        ...response.headers(),
        "access-control-allow-origin": APP_ORIGIN,
        "access-control-allow-credentials": "true",
        "access-control-expose-headers": "Content-Range, Content-Length",
      },
    })
  })

  // 3) Registro das chamadas à rota de exclusão (a rota REAL roda; o backend é o mock).
  await context.route("**/api/user/delete-data", async (route) => {
    const req = route.request()
    if (req.method() === "POST") {
      let body: unknown = null
      try {
        body = req.postDataJSON()
      } catch {
        body = req.postData()
      }
      net.deleteDataCalls.push({ body })
    }
    await route.continue()
  })
}

export async function applyScenario(context: BrowserContext, scenario: Scenario = {}) {
  const res = await fetch(`${MOCK_ORIGIN}/__e2e/scenario`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(scenario),
  })
  if (!res.ok) throw new Error(`mock supabase indisponível: HTTP ${res.status}`)
  const { session } = (await res.json()) as { session: Record<string, unknown> | null }
  await context.clearCookies()
  if (session) {
    const value = "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url")
    await context.addCookies([
      { name: AUTH_COOKIE, value, domain: "localhost", path: "/", httpOnly: false, secure: false, sameSite: "Lax" },
    ])
  }
  return session
}

export async function mockLog(): Promise<Array<{ method: string; path: string; query: string; write?: boolean; body?: unknown; unknownTable?: boolean }>> {
  const res = await fetch(`${MOCK_ORIGIN}/__e2e/log`)
  return res.json()
}

/** Centro (lat/lng) aproximado dos tiles OSM pedidos no zoom mais alto (z/x/y.png). */
export function tilesCenter(tiles: string[]): { lat: number; lng: number; zoom: number } | null {
  const parsed = tiles
    .map((t) => /^\/(\d+)\/(\d+)\/(\d+)\.png$/.exec(t))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => ({ z: Number(m[1]), x: Number(m[2]), y: Number(m[3]) }))
  if (!parsed.length) return null
  const zoom = Math.max(...parsed.map((t) => t.z))
  const top = parsed.filter((t) => t.z === zoom)
  const x = top.reduce((a, t) => a + t.x + 0.5, 0) / top.length
  const y = top.reduce((a, t) => a + t.y + 0.5, 0) / top.length
  const n = 2 ** zoom
  const lng = (x / n) * 360 - 180
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI
  return { lat, lng, zoom }
}

/** Geocode (rota própria) e ViaCEP: respostas fixas, nunca a internet. */
export async function mockGeoApis(page: Page, opts: { reverseCity?: string; reverseState?: string } = {}) {
  const city = opts.reverseCity ?? "Iacanga"
  const state = opts.reverseState ?? "SP"
  await page.route("**/api/geocode/reverse**", (route) =>
    route.fulfill({
      json: {
        street: "Rua Teste", number: "100", neighborhood: "Centro", city, state,
        cep: "17180-000", zipCode: "17180-000", displayName: `Rua Teste, 100, Centro, ${city}`, source: "nominatim",
      },
    }),
  )
  await page.route("**/api/geocode/search**", (route) => route.fulfill({ json: { results: [] } }))
  await page.route("https://viacep.com.br/ws/**", (route) => {
    const cep = route.request().url().match(/ws\/(\d+)\//)?.[1]
    if (cep === "17180000") {
      return route.fulfill({
        json: { cep: "17180-000", logradouro: "Rua Teste", bairro: "Centro", localidade: "Iacanga", uf: "SP" },
      })
    }
    if (cep === "17000000") {
      return route.fulfill({
        json: { cep: "17000-000", logradouro: "Rua Fora", bairro: "Centro", localidade: "Bauru", uf: "SP" },
      })
    }
    return route.fulfill({ json: { erro: true } })
  })
}

export const test = base.extend<{ net: NetLog }>({
  net: async ({ context }, use) => {
    const net: NetLog = { blocked: [], tiles: [], deleteDataCalls: [] }
    await installNetworkGuards(context, net)
    // Consentimento de cookies "só essenciais" (banner não cobre a tela; Pixel/analytics ficam desligados).
    await context.addInitScript(() => {
      try {
        localStorage.setItem(
          "batata_top_cookie_consent_v1",
          JSON.stringify({ status: "essential", analytics: false, marketing: false, updatedAt: new Date().toISOString() }),
        )
      } catch {}
    })
    await applyScenario(context, {})
    await use(net)
  },
  page: async ({ page, net }, use) => {
    void net // garante guards instalados antes de qualquer navegação
    await use(page)
  },
})

export { expect }

/** Login por código (OTP) pela UI. Tolera a hidratação do React (fill antes da hidratação é descartado). */
export async function loginWithOtpUi(page: Page, email: string, code = "123456") {
  const input = page.getByLabel("E-mail", { exact: true })
  await expect(async () => {
    // O valor no DOM não prova hidratação; o botão "Limpar e-mail" só existe com o estado do React preenchido.
    await input.fill("")
    await input.fill(email)
    await expect(page.getByRole("button", { name: "Limpar e-mail" })).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 15_000 })
  await input.press("Enter")
  await expect(page.getByText("Digite o código de 6 dígitos")).toBeVisible()
  await page.getByLabel("Dígito 1 de 6").click()
  await page.keyboard.type(code)
}
