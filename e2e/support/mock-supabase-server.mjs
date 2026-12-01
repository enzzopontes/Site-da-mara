// Servidor Supabase FALSO para E2E. Só escuta em 127.0.0.1. Nada aqui fala com a internet.
// - Servidor Next (proxy.ts, route handlers, SSR) chega aqui via server-fetch-guard.cjs.
// - Navegador chega aqui via page.route() (e2e/support/fixtures.ts).
import http from "node:http"

const PORT = Number(process.env.E2E_MOCK_SUPABASE_PORT || 3199)
const HOST = "127.0.0.1"

const nowIso = () => new Date().toISOString()
const b64url = (obj) => Buffer.from(typeof obj === "string" ? obj : JSON.stringify(obj)).toString("base64url")

function makeJwt(user, iatSec, expSec) {
  const header = b64url({ alg: "HS256", typ: "JWT" })
  const payload = b64url({
    aud: "authenticated",
    role: "authenticated",
    sub: user.id,
    email: user.email,
    iat: iatSec,
    exp: expSec,
  })
  return `${header}.${payload}.e2e-fake-signature`
}

function decodeJwt(token) {
  try {
    return JSON.parse(Buffer.from(String(token).split(".")[1], "base64url").toString("utf8"))
  } catch {
    return null
  }
}

const IMG = (n) => `/products/${n}`

function defaultTables() {
  const base = { is_featured: false, category_id: null, available: true, product_adicionais: [] }
  return {
    products: [
      {
        ...base, id: "p-1", name: "Calabresa Especial E2E", description: "Batata recheada de teste", price: 27.99,
        image_url: IMG("calabresa-especial.jpg"), category: "batata", created_at: nowIso(), updated_at: nowIso(),
      },
      {
        ...base, id: "p-2", name: "Batata Hotdog E2E", description: "Batata recheada hotdog", price: 25.5,
        image_url: IMG("batata-hotdog.jpg"), category: "batata", created_at: nowIso(), updated_at: nowIso(),
      },
      {
        ...base, id: "p-3", name: "Coca-Cola 2L E2E", description: "Refrigerante gelado", price: 15,
        image_url: IMG("coca-cola-2l.png"), category: "bebida", created_at: nowIso(), updated_at: nowIso(),
      },
    ],
    categories: [],
    store_settings: [
      {
        setting_key: "store_status",
        setting_value: {
          isOpen: true, isDeliveryEnabled: true, deliveryFee: 3, isDeliveryFeeEnabled: true,
          waitTimeMin: 30, waitTimeMax: 45, autoSchedule: false, manualOverride: true,
          openTime: "00:00", closeTime: "23:59",
        },
      },
    ],
    wait_time_state: [{ base_time: 15, additional_time: 0, last_order_time: new Date(0).toISOString() }],
    profiles: [],
    addresses: [],
    coupons: [],
    home_banners: [],
    campaigns: [],
    feedbacks: [],
    orders: [],
    notifications: [],
    home_grid_layout: [],
    payment_cards: [],
    user_coupon_uses: [],
    free_coupons: [],
    loyalty_rewards: [],
    notification_reads: [],
  }
}

function freshState() {
  return { user: null, validOtp: "123456", tables: defaultTables(), log: [] }
}

let state = freshState()

function buildUser(spec) {
  const lastSignIn = spec.lastSignInAt || nowIso()
  const id = spec.id || "00000000-0000-4000-8000-0000000e2e01"
  return {
    id,
    aud: "authenticated",
    role: "authenticated",
    email: spec.email || "teste@example.test",
    email_confirmed_at: lastSignIn,
    phone: "",
    last_sign_in_at: lastSignIn,
    // Conta de login por código (OTP): provider "email" SEM senha (é o caso do bug).
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: { full_name: spec.fullName ?? "Cliente E2E" },
    identities: [{ provider: "email", identity_id: "e2e-identity", id }],
    created_at: lastSignIn,
    updated_at: lastSignIn,
  }
}

function buildSession(user, iatSec) {
  const exp = iatSec + 3600
  return {
    access_token: makeJwt(user, iatSec, exp),
    token_type: "bearer",
    expires_in: Math.max(60, exp - Math.floor(Date.now() / 1000)),
    expires_at: exp,
    refresh_token: "e2e-refresh-token",
    user,
  }
}

function send(res, status, body, extra = {}) {
  const payload = body === undefined || body === null ? "" : typeof body === "string" ? body : JSON.stringify(body)
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": extra.origin || "*",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, prefer, range, accept-profile, content-profile, x-supabase-api-version",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD",
    "Access-Control-Expose-Headers": "Content-Range, Content-Length",
    ...extra.headers,
  })
  res.end(payload)
}

function filterRows(rows, params) {
  let out = rows
  for (const [key, val] of params.entries()) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(key)) continue
    const m = /^(eq|neq|in|is)\.(.*)$/.exec(val)
    if (!m) continue
    const [, op, arg] = m
    if (op === "eq") out = out.filter((r) => String(r[key]) === arg)
    else if (op === "neq") out = out.filter((r) => String(r[key]) !== arg)
    else if (op === "in") {
      const set = arg.replace(/^\(|\)$/g, "").split(",").map((s) => s.replace(/^"|"$/g, ""))
      out = out.filter((r) => set.includes(String(r[key])))
    } else if (op === "is") out = out.filter((r) => (arg === "null" ? r[key] == null : String(r[key]) === arg))
  }
  const limit = Number(params.get("limit"))
  if (Number.isFinite(limit) && limit > 0) out = out.slice(0, limit)
  return out
}

function bearerUser(req) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim()
  const payload = decodeJwt(token)
  if (!payload || !state.user || payload.sub !== state.user.id) return null
  return state.user
}

async function readBody(req) {
  const chunks = []
  for await (const c of req) chunks.push(c)
  const raw = Buffer.concat(chunks).toString("utf8")
  try {
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${HOST}:${PORT}`)
  const path = url.pathname
  const origin = req.headers.origin

  if (req.method === "OPTIONS") return send(res, 204, null, { origin })

  // ---------- Controle (somente testes) ----------
  if (path === "/__e2e/health") return send(res, 200, { ok: true })
  if (path === "/__e2e/reset" && req.method === "POST") {
    state = freshState()
    return send(res, 200, { ok: true })
  }
  if (path === "/__e2e/log") return send(res, 200, state.log)
  if (path === "/__e2e/scenario" && req.method === "POST") {
    const body = await readBody(req)
    state = freshState()
    if (body.tables) Object.assign(state.tables, body.tables)
    if (body.validOtp) state.validOtp = String(body.validOtp)
    let session = null
    if (body.user) {
      // loginMinutesAgo: há quanto tempo foi o login (last_sign_in_at e iat do JWT).
      const minutesAgo = Number(body.user.loginMinutesAgo ?? 0)
      const iat = Math.floor(Date.now() / 1000) - Math.round(minutesAgo * 60)
      const lastSignInAt = new Date(iat * 1000).toISOString()
      state.user = buildUser({ ...body.user, lastSignInAt })
      session = buildSession(state.user, iat)
    }
    return send(res, 200, { session })
  }

  const entry = { method: req.method, path, query: url.search }
  state.log.push(entry)

  // ---------- Auth ----------
  if (path === "/auth/v1/user") {
    if (req.method === "PUT") return send(res, 200, state.user || {}, { origin })
    const u = bearerUser(req)
    if (!u) return send(res, 401, { code: 401, error_code: "bad_jwt", msg: "invalid JWT" }, { origin })
    return send(res, 200, u, { origin })
  }
  if (path === "/auth/v1/otp") {
    return send(res, 200, {}, { origin })
  }
  if (path === "/auth/v1/verify") {
    const body = await readBody(req)
    if (String(body.token) !== state.validOtp) {
      return send(res, 403, { code: 403, error_code: "otp_expired", msg: "Token has expired or is invalid" }, { origin })
    }
    if (!state.user) state.user = buildUser({ email: body.email })
    const iat = Math.floor(Date.now() / 1000)
    state.user = { ...state.user, last_sign_in_at: new Date(iat * 1000).toISOString() }
    return send(res, 200, buildSession(state.user, iat), { origin })
  }
  if (path === "/auth/v1/token") {
    if (!state.user) return send(res, 400, { error_code: "refresh_token_not_found", msg: "no session" }, { origin })
    const iat = Math.floor(Date.now() / 1000)
    return send(res, 200, buildSession(state.user, iat), { origin })
  }
  if (path === "/auth/v1/logout") return send(res, 204, null, { origin })
  if (path.startsWith("/auth/v1/admin/users/")) {
    // service role: updateUserById (ban/anonimização). Só registra; nada real é alterado.
    await readBody(req)
    return send(res, 200, state.user || {}, { origin })
  }
  if (path.startsWith("/auth/v1/")) return send(res, 200, {}, { origin })

  // ---------- RPC ----------
  if (path.startsWith("/rest/v1/rpc/")) {
    const name = path.slice("/rest/v1/rpc/".length)
    await readBody(req)
    if (name === "check_rate_limit") {
      return send(res, 200, [{ allowed: true, remaining: 999, reset_at_ms: Date.now() + 60000 }], { origin })
    }
    if (name === "get_product_ranking") return send(res, 200, [], { origin })
    if (name === "get_total_customers" || name === "get_total_orders_count") return send(res, 200, 0, { origin })
    if (name === "get_public_feedbacks") return send(res, 200, [], { origin })
    return send(res, 200, null, { origin })
  }

  // ---------- Tabelas (PostgREST) ----------
  if (path.startsWith("/rest/v1/")) {
    const table = path.slice("/rest/v1/".length)
    const rows = state.tables[table] ?? []
    if (!(table in state.tables)) entry.unknownTable = true
    const accept = req.headers.accept || ""
    const wantsObject = accept.includes("application/vnd.pgrst.object+json")
    if (req.method === "GET" || req.method === "HEAD") {
      const result = filterRows(rows, url.searchParams)
      const headers = { "Content-Range": `0-${Math.max(0, result.length - 1)}/${result.length}` }
      if (req.method === "HEAD") return send(res, 200, null, { origin, headers })
      if (wantsObject) {
        if (result.length === 0) {
          return send(res, 406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: "The result contains 0 rows", hint: null }, { origin })
        }
        return send(res, 200, result[0], { origin, headers })
      }
      return send(res, 200, result, { origin, headers })
    }
    // Escritas: ecoa o corpo; NADA é persistido (só vai para o log em memória).
    const body = await readBody(req)
    entry.write = true
    entry.body = body
    const echoed = Array.isArray(body) ? body : [body]
    return send(res, req.method === "POST" ? 201 : 200, wantsObject ? echoed[0] : echoed, { origin })
  }

  return send(res, 404, { error: "mock: rota desconhecida", path }, { origin })
})

server.listen(PORT, HOST, () => {
  console.log(`[e2e] mock supabase em http://${HOST}:${PORT}`)
})
