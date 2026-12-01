// Pré-carregado no `next dev` do E2E via NODE_OPTIONS (--require).
// 1) Reescreve o host Supabase FALSO para o mock local.
// 2) Bloqueia QUALQUER outro fetch para fora da máquina (Mercado Pago, Meta, Bark, geocode, produção).
const FAKE_HOST = process.env.E2E_FAKE_SUPABASE_HOST || "e2e-fake.supabase.co"
const MOCK = process.env.E2E_MOCK_SUPABASE_ORIGIN || "http://127.0.0.1:3199"
const LOCAL = new Set(["localhost", "127.0.0.1", "::1", "[::1]"])
const realFetch = globalThis.fetch

if (typeof realFetch === "function" && !globalThis.__e2eFetchGuard) {
  globalThis.__e2eFetchGuard = true
  globalThis.fetch = function e2eGuardedFetch(input, init) {
    let urlStr = ""
    try {
      urlStr = typeof input === "string" ? input : input instanceof URL ? input.href : input.url
    } catch {}
    let parsed = null
    try {
      parsed = new URL(urlStr)
    } catch {}
    if (parsed && parsed.hostname === FAKE_HOST) {
      const target = MOCK + parsed.pathname + parsed.search
      if (typeof input === "string" || input instanceof URL) return realFetch(target, init)
      return realFetch(new Request(target, input), init)
    }
    if (parsed && !LOCAL.has(parsed.hostname)) {
      console.warn("[e2e] fetch externo BLOQUEADO: " + parsed.hostname)
      return Promise.reject(new TypeError("E2E: fetch externo bloqueado (" + parsed.hostname + ")"))
    }
    return realFetch(input, init)
  }
}
