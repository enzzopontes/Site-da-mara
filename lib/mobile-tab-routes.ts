// Visibilidade da navbar flutuante do redesign B (< 1024px), igual ao app
// (Batatop-app/utils/floatingBarGeometry.js): aparece nas abas principais e nas
// subpáginas que o app também mostra (detalhe do pedido, ajuda, notificações, perfil/*).
// Fica oculta em sacola, checkout, auth, cupons, pagamentos, endereços e exclusão de conta.

const MAIN_TAB_ROUTES = new Set(["/", "/cardapio", "/pedidos", "/perfil", "/profile"])

const EXTRA_TAB_PREFIXES = ["/pedidos/", "/perfil/", "/profile/", "/ajuda", "/notificacoes", "/meus-dados"]

const HIDDEN_TAB_PREFIXES = ["/perfil/pagamentos", "/profile/payments"]

export function isMainTabRoute(pathname: string | null | undefined): boolean {
  return Boolean(pathname && MAIN_TAB_ROUTES.has(pathname))
}

export function shouldShowMobileTabBar(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  if (MAIN_TAB_ROUTES.has(pathname)) return true
  if (HIDDEN_TAB_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return false
  return EXTRA_TAB_PREFIXES.some((p) => pathname === p || pathname.startsWith(p.endsWith("/") ? p : `${p}/`))
}
