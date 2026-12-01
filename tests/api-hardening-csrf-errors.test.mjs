import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { assertSameOriginForCookieAuth } from "../lib/security-csrf.ts"
import { getClientIp } from "../lib/client-ip.ts"

function makeReq(headers = {}, host = "batatatopiacanga.com.br") {
  const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]))
  return { headers: { get: (n) => lower[n.toLowerCase()] ?? null }, nextUrl: { host } }
}

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8")

test("CSRF helper: Bearer sem cookie passa (app mobile)", () => {
  assert.equal(assertSameOriginForCookieAuth(makeReq({ authorization: "Bearer abc" })), true)
})

test("CSRF helper: cookie sem Origin/Referer/Sec-Fetch-Site é rejeitado", () => {
  assert.equal(assertSameOriginForCookieAuth(makeReq({ cookie: "sb=1" })), false)
})

test("CSRF helper: cookie com Origin cross-site é rejeitado, same-origin passa", () => {
  assert.equal(
    assertSameOriginForCookieAuth(makeReq({ cookie: "sb=1", origin: "https://evil.example" })),
    false
  )
  assert.equal(
    assertSameOriginForCookieAuth(
      makeReq({ cookie: "sb=1", origin: "https://batatatopiacanga.com.br", "sec-fetch-site": "same-origin" })
    ),
    true
  )
})

test("CSRF helper: Bearer + cookie cross-origin é rejeitado", () => {
  assert.equal(
    assertSameOriginForCookieAuth(
      makeReq({ authorization: "Bearer abc", cookie: "sb=1", origin: "https://evil.example" })
    ),
    false
  )
})

const CSRF_ROUTES = [
  "app/api/mercadopago/pix/route.ts",
  "app/api/mercadopago/card-payment/route.ts",
  "app/api/mercadopago/cards/route.ts",
  "app/api/mercadopago/preference/route.ts",
  "app/api/mercadopago/installments/route.ts",
  "app/api/bark/route.ts",
  "app/api/notify-new-order/route.ts",
  "app/api/meta/purchase/route.ts",
  "app/api/user/delete-data/route.ts",
  "app/api/admin/coupons/route.ts",
  "app/api/admin/products/route.ts",
]

test("rotas mutativas usam o helper compartilhado de CSRF (sem cópia local)", () => {
  for (const p of CSRF_ROUTES) {
    const src = read(p)
    assert.match(src, /from ["']@\/lib\/security-csrf["']/, `${p} deve importar o helper`)
    assert.doesNotMatch(src, /function assertSameOriginForCookieAuth/, `${p} não deve ter cópia local`)
    assert.match(src, /assertSameOriginForCookieAuth\(/, `${p} deve chamar o helper`)
  }
})

test("webhook do Mercado Pago não usa CSRF (servidor-a-servidor)", () => {
  assert.doesNotMatch(read("app/api/mercadopago/webhook/route.ts"), /assertSameOriginForCookieAuth/)
})

const PAYMENT_ROUTES = [
  "app/api/mercadopago/pix/route.ts",
  "app/api/mercadopago/pix-status/route.ts",
  "app/api/mercadopago/installments/route.ts",
  "app/api/mercadopago/preference/route.ts",
  "app/api/mercadopago/card-payment/route.ts",
  "app/api/mercadopago/cards/route.ts",
  "app/api/mercadopago/webhook/route.ts",
]

test("rotas de pagamento não devolvem nome de env var nem mensagem crua do gateway", () => {
  for (const p of PAYMENT_ROUTES) {
    const src = read(p)
    // Nenhuma resposta ao cliente (NextResponse.json) pode citar nome de env var
    for (const m of src.matchAll(/NextResponse\.json\(([\s\S]*?)\)\s*[;\n]/g)) {
      assert.doesNotMatch(m[1], /MERCADO_PAGO_(ACCESS_TOKEN|WEBHOOK_SECRET)|SUPABASE_SERVICE_ROLE/, `${p} vaza env var`)
    }
    assert.doesNotMatch(src, /error:\s*data\??\.message/, `${p} devolve data.message do MP`)
    assert.doesNotMatch(src, /error:\s*err\??\.message/, `${p} devolve err.message`)
    assert.doesNotMatch(src, /error:\s*signatureCheck\.error/, `${p} devolve detalhe de assinatura`)
  }
})

test("delete-data usa IP não forjável (x-vercel-forwarded-for primeiro)", () => {
  assert.doesNotMatch(read("app/api/user/delete-data/route.ts"), /x-vercel-ip/)
  assert.equal(
    getClientIp(makeReq({ "x-vercel-ip": "1.1.1.1", "x-vercel-forwarded-for": "9.9.9.9, 2.2.2.2", "x-forwarded-for": "3.3.3.3" }).headers),
    "9.9.9.9"
  )
  assert.equal(getClientIp(makeReq({ "x-forwarded-for": "3.3.3.3" }).headers), "3.3.3.3")
  assert.equal(getClientIp(makeReq({}).headers), "127.0.0.1")
})
