import test from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const file = path.join(process.cwd(), "scripts", "037_fix_current_user_auth_bypass.sql")
const raw = fs.readFileSync(file, "utf8")
// remove comentarios de linha: so o SQL executavel interessa
const sql = raw
  .split("\n")
  .filter((l) => !l.trim().startsWith("--"))
  .join("\n")

test("037: transacao e rollback documentado", () => {
  assert.match(sql, /^\s*BEGIN;/m)
  assert.match(sql, /^\s*COMMIT;/m)
  assert.match(raw, /ROLLBACK \(reverter/)
})

test("037: nenhuma autorizacao por CURRENT_USER IN ('postgres','supabase_admin')", () => {
  // supabase_admin so pode aparecer na lista de permissao de session_user (is_privileged_caller)
  assert.doesNotMatch(sql, /current_user\s+(not\s+)?in\s*\([^)]*supabase_admin/i)
  assert.doesNotMatch(sql, /current_user\s+(not\s+)?in\s*\(\s*'postgres'/i)
  assert.match(sql, /session_user\s+in\s*\(\s*'postgres'\s*,\s*'supabase_admin'\s*,\s*'dashboard_user'\s*\)/i)
})

test("037: funcoes definer usam is_privileged_caller/is_admin", () => {
  for (const fn of ["merge_order_metadata", "dispatch_admin_new_order_push"]) {
    const start = sql.indexOf(`FUNCTION public.${fn}(`)
    assert.ok(start >= 0, fn)
    const end = sql.indexOf("$function$;", sql.indexOf("AS $function$", start) + 10)
    const body = sql.slice(start, end)
    assert.match(body, /public\.is_privileged_caller\(\)/, fn)
    assert.match(body, /public\.is_admin\(\)/, fn)
  }
})

test("037: protect_profiles_role invoker, trava role e loyalty, trigger INSERT OR UPDATE", () => {
  const start = sql.indexOf("FUNCTION public.protect_profiles_role()")
  const body = sql.slice(start, sql.indexOf("$function$;", sql.indexOf("AS $function$", start) + 10))
  assert.match(body, /SECURITY INVOKER/)
  assert.match(body, /loyalty_orders_count/)
  assert.match(body, /loyalty_rewards_claimed/)
  assert.match(body, /NEW\.role := 'user'/)
  assert.match(sql, /BEFORE INSERT OR UPDATE ON public\.profiles/)
})

test("037: apply_payment_result so service_role, sem recriar corpo", () => {
  assert.match(sql, /p\.proname = 'apply_payment_result'/)
  assert.match(sql, /REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated/)
  assert.match(sql, /GRANT EXECUTE ON FUNCTION %s TO service_role/)
  assert.doesNotMatch(sql, /CREATE OR REPLACE FUNCTION public\.apply_payment_result/)
})

test("037: merge_order_metadata mantem allowlist e GRANT sem anon", () => {
  for (const k of ["troco", "cep", "reference_point", "address_id", "card_last_four", "installments", "source"]) {
    assert.match(sql, new RegExp(`patch \\? '${k}'`))
  }
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.merge_order_metadata\(uuid, jsonb\) FROM PUBLIC, anon/)
})
