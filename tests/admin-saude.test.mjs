import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

const page = 'app/admin/saude/page.tsx'
const src = () => readFileSync(page, 'utf8')

test('pagina /admin/saude existe e esta no menu do admin', () => {
  assert.ok(existsSync(page))
  const layout = readFileSync('components/admin/admin-desktop-shell.tsx', 'utf8')
  assert.match(layout, /href:\s*"\/admin\/saude"/)
})

test('pagina usa so a RPC admin_health_report', () => {
  const s = src()
  assert.match(s, /\.rpc\("admin_health_report"/)
  assert.doesNotMatch(s, /\.from\(/)
})

test('pagina nao importa service role nem admin-server', () => {
  const s = src()
  assert.doesNotMatch(s, /admin-server/)
  assert.doesNotMatch(s, /supabase\/service/)
  assert.doesNotMatch(s, /SERVICE_ROLE/)
  assert.doesNotMatch(s, /ADMIN_EMAILS/)
})

test('trata acesso negado (42501)', () => {
  assert.match(src(), /42501/)
  assert.match(src(), /Acesso negado/)
})
