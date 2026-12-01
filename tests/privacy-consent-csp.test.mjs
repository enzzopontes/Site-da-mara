import test from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import { maskCustomerName, sanitizePublicReviews } from "../lib/feedback-mask.ts"
import { buildContentSecurityPolicy } from "../lib/security-transport.mjs"
import { buildContentSecurityPolicy as buildTs } from "../lib/security-transport.ts"

test("mascara nome: Primeiro + inicial", () => {
  assert.equal(maskCustomerName("Maria Souza Lima"), "Maria L.")
  assert.equal(maskCustomerName("Maria Silva"), "Maria S.")
  assert.equal(maskCustomerName("  joao   "), "joao")
  assert.equal(maskCustomerName(""), "Cliente")
  assert.equal(maskCustomerName(null), "Cliente")
  const [r] = sanitizePublicReviews([{ customer_name: "Ana Paula Reis", rating: 5 }])
  assert.equal(r.customer_name, "Ana R.")
  assert.equal(r.rating, 5)
})

test("consentimento Meta: padrão negado sem escolha salva", async () => {
  const store = new Map()
  globalThis.window = { localStorage: { getItem: (k) => store.get(k) ?? null } }
  const { hasMarketingConsent, COOKIE_CONSENT_KEY } = await import("../lib/meta-pixel.ts")
  assert.equal(hasMarketingConsent(), false)
  store.set(COOKIE_CONSENT_KEY, JSON.stringify({ marketing: false }))
  assert.equal(hasMarketingConsent(), false)
  store.set(COOKIE_CONSENT_KEY, "{lixo")
  assert.equal(hasMarketingConsent(), false)
  store.set(COOKIE_CONSENT_KEY, JSON.stringify({ marketing: true }))
  assert.equal(hasMarketingConsent(), true)
  delete globalThis.window
  assert.equal(hasMarketingConsent(), false)
})

test("CAPI: opt-in explícito (marketing_consent === true) e envio exige true", () => {
  const src = fs.readFileSync(new URL("../lib/meta-capi.ts", import.meta.url), "utf8")
  assert.match(src, /marketing_consent: extra\?\.marketingConsent === true/)
  assert.match(src, /ctx\.marketing_consent !== true\) return \{ sent: false, reason: "no_consent" \}/)
})

test("CSP: media-src presente; handyapi e gateways do Meta fora", () => {
  for (const csp of [buildContentSecurityPolicy({ isDev: false }), buildTs({ isDev: false })]) {
    assert.match(csp, /media-src 'self' data:;/)
    assert.doesNotMatch(csp, /handyapi|on\.aws|cloud\.run/)
  }
})

test("sem chamada a BIN de terceiros no wizard de cartão", () => {
  const src = fs.readFileSync(new URL("../components/payment/card-wizard-modal.tsx", import.meta.url), "utf8")
  assert.doesNotMatch(src, /handyapi/)
})
