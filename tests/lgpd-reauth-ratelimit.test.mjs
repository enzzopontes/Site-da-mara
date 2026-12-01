import test from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import {
  ANONYMIZED_ORDER_FIELDS,
  ANONYMIZED_FEEDBACK_FIELDS,
  REAUTH_MAX_AGE_MINUTES,
  stripMetaCtx,
  hasPasswordLogin,
  isRecentSession,
} from "../lib/account-deletion.ts"
import { checkRateLimitDistributed, isFailClosedPath } from "../lib/rate-limit.ts"
import { buildContentSecurityPolicy as buildTs } from "../lib/security-transport.ts"
import { buildContentSecurityPolicy as buildMjs } from "../lib/security-transport.mjs"

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8")

function jwt(iatSeconds) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url")
  return `${b64({ alg: "HS256" })}.${b64({ iat: iatSeconds })}.sig`
}

test("reauth: conta OAuth com JWT antigo ou ausente e negada", () => {
  const now = Date.now()
  const old = jwt(Math.floor(now / 1000) - (REAUTH_MAX_AGE_MINUTES + 1) * 60)
  assert.equal(isRecentSession(old, new Date(now).toISOString(), now), false)
  assert.equal(isRecentSession(null, null, now), false)
  assert.equal(isRecentSession("lixo", null, now), false)
})

test("reauth: JWT recente passa; last_sign_in_at antigo nega", () => {
  const now = Date.now()
  const fresh = jwt(Math.floor(now / 1000) - 60)
  assert.equal(isRecentSession(fresh, new Date(now - 60_000).toISOString(), now), true)
  assert.equal(isRecentSession(fresh, new Date(now - 3600_000).toISOString(), now), false)
})

test("reauth: last_sign_in_at nulo/invalido nega mesmo com JWT recente", () => {
  const now = Date.now()
  const fresh = jwt(Math.floor(now / 1000) - 30)
  assert.equal(isRecentSession(fresh, null, now), false)
  assert.equal(isRecentSession(fresh, undefined, now), false)
  assert.equal(isRecentSession(fresh, "nao-e-data", now), false)
})

test("reauth: sessao OTP recente com iat e last_sign_in_at validos passa", () => {
  const now = Date.now()
  assert.equal(isRecentSession(jwt(Math.floor(now / 1000) - 60), new Date(now - 60_000).toISOString(), now), true)
})

test("reauth: conta OTP-only (provider email, sem senha) com sessao recente passa", () => {
  const now = Date.now()
  const user = { app_metadata: { provider: "email", providers: ["email"] }, last_sign_in_at: new Date(now - 2 * 60_000).toISOString() }
  const token = jwt(Math.floor(now / 1000) - 120)
  assert.equal(isRecentSession(token, user.last_sign_in_at, now), true)
})

test("reauth: OTP-only com sessao antiga (>10 min) e negada", () => {
  const now = Date.now()
  const lastSignIn = new Date(now - 30 * 60_000).toISOString()
  const token = jwt(Math.floor(now / 1000) - 30 * 60)
  assert.equal(isRecentSession(token, lastSignIn, now), false)
  // token renovado mas ultimo login antigo tambem nega
  assert.equal(isRecentSession(jwt(Math.floor(now / 1000) - 30), lastSignIn, now), false)
})

test("hasPasswordLogin e informativo: OTP inclui provider email", () => {
  assert.equal(hasPasswordLogin({ app_metadata: { providers: ["email"] } }), true)
  assert.equal(hasPasswordLogin({ app_metadata: { provider: "google", providers: ["google"] } }), false)
})

test("rota delete-data nao exige senha; valida senha so quando informada", () => {
  const src = read("../app/api/user/delete-data/route.ts")
  assert.doesNotMatch(src, /hasPasswordLogin/)
  assert.match(src, /if \(password\) \{[\s\S]*verifyPassword[\s\S]*reauthRequiredResponse[\s\S]*\} else \{[\s\S]*isRecentSession/)
  const ui = read("../app/excluir-conta/page.tsx")
  assert.doesNotMatch(ui, /isOAuthOnly/)
  assert.doesNotMatch(ui, /!password/)
  assert.doesNotMatch(ui, /<input[^>]*confirm-password[^>]*required/)
})

test("rota delete-data exige reauth, anonimiza pedidos/feedbacks e remove meta_ctx", () => {
  const src = read("../app/api/user/delete-data/route.ts")
  assert.match(src, /signInWithPassword/)
  assert.match(src, /persistSession: false/)
  assert.match(src, /reauthRequiredResponse/)
  assert.match(src, /\.from\("orders"\)[\s\S]*ANONYMIZED_ORDER_FIELDS[\s\S]*stripMetaCtx/)
  assert.match(src, /\.from\("feedbacks"\)[\s\S]*ANONYMIZED_FEEDBACK_FIELDS/)
  assert.match(src, /failClosed: true/)
  assert.match(src, /assertSameOriginForCookieAuth/)
})

test("helpers de anonimizacao", () => {
  assert.deepEqual(
    stripMetaCtx({ paid_at: "x", meta_ctx: { ip: "1.1.1.1", ua: "u", fbp: "a", fbc: "b" } }),
    { paid_at: "x" }
  )
  assert.deepEqual(stripMetaCtx(null), {})
  for (const k of ["customer_name", "customer_phone", "customer_address", "customer_complement", "customer_neighborhood"]) {
    assert.ok(k in ANONYMIZED_ORDER_FIELDS, k)
  }
  assert.equal(ANONYMIZED_FEEDBACK_FIELDS.comment, null)
  assert.equal(ANONYMIZED_FEEDBACK_FIELDS.customer_phone, null)
  assert.ok(ANONYMIZED_FEEDBACK_FIELDS.customer_name)
})

test("export-data inclui feedbacks e fidelidade", () => {
  const src = read("../app/api/user/export-data/route.ts")
  assert.match(src, /feedbacks:/)
  assert.match(src, /fidelidade:/)
  for (const k of ["loyalty_orders_count", "loyalty_rewards_claimed", "loyalty_last_reward_at", "loyalty_rewards"]) {
    assert.ok(src.includes(k), k)
  }
  assert.match(src, /\.eq\("user_id", user\.id\)/)
})

const failingFetch = async () => {
  throw new Error("timeout")
}
const opts = { supabaseUrl: "https://x.supabase.co", serviceRoleKey: "k", fetchImpl: failingFetch }

test("rate limit: failClosed nega quando RPC indisponivel", async () => {
  const r = await checkRateLimitDistributed("fc:1", 5, 60000, { ...opts, failClosed: true })
  assert.equal(r.success, false)
  assert.equal(r.source, "unavailable")
  const r2 = await checkRateLimitDistributed("fc:2", 5, 60000, {
    ...opts,
    failClosed: true,
    fetchImpl: async () => new Response("err", { status: 500 }),
  })
  assert.equal(r2.source, "unavailable")
})

test("rate limit: sem failClosed mantem fallback em memoria", async () => {
  const r = await checkRateLimitDistributed("fo:1", 5, 60000, opts)
  assert.equal(r.success, true)
  assert.equal(r.source, "memory-fallback")
})

test("rate limit: rotas sensiveis falham fechado, webhook nao", () => {
  for (const p of [
    "/api/mercadopago/pix",
    "/api/mercadopago/card-payment",
    "/api/mercadopago/cards",
    "/api/mercadopago/preference",
    "/api/user/delete-data",
  ]) {
    assert.equal(isFailClosedPath(p), true, p)
  }
  assert.equal(isFailClosedPath("/api/mercadopago/webhook"), false)
  assert.equal(isFailClosedPath("/api/geocode/search"), false)
})

test("CSP: img-src igual em .ts e .mjs e sem https: generico", () => {
  const pick = (csp) => csp.split("; ").find((d) => d.startsWith("img-src "))
  const a = pick(buildTs({ isDev: false }))
  const b = pick(buildMjs({ isDev: false }))
  assert.equal(a, b)
  assert.doesNotMatch(a, /\shttps:(\s|;|$)/)
  assert.match(a, /raw\.githubusercontent\.com/)
})
