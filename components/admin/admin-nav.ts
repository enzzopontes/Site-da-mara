import {
  BookOpen,
  ClipboardList,
  DollarSign,
  HeartPulse,
  House,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Percent,
  Send,
  Star,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react"

export interface AdminNavEntry {
  /** Nome curto (título da tela no mobile e rótulo da aba/atalho) */
  label: string
  /** Nome completo usado no menu lateral do desktop */
  fullName: string
  /** Linha de apoio na tela "Mais" */
  description: string
  href: string
  icon: LucideIcon
}

export const ADMIN_HOME_HREF = "/admin"
export const ADMIN_MORE_HREF = "/admin/mais"

// Abas fixas da barra flutuante (abaixo de 1024px). "Mais" é uma tela.
export const ADMIN_TABS: AdminNavEntry[] = [
  { label: "Início", fullName: "Visão Geral", description: "Resumo do dia", href: "/admin", icon: House },
  { label: "Pedidos", fullName: "Gestor de Pedidos", description: "Fila em tempo real", href: "/admin/pedidos", icon: ClipboardList },
  { label: "Cardápio", fullName: "Cardápio & Itens", description: "Itens e adicionais", href: "/admin/produtos", icon: BookOpen },
  { label: "Caixa", fullName: "Gestão Financeira", description: "Faturamento e fechamento", href: "/admin/caixa", icon: DollarSign },
]

export const ADMIN_MORE_TAB: AdminNavEntry = {
  label: "Mais",
  fullName: "Todas as ferramentas",
  description: "Demais telas do painel",
  href: ADMIN_MORE_HREF,
  icon: LayoutGrid,
}

// Todas as telas que não são abas. Aparecem na tela "Mais".
export const ADMIN_MORE_PAGES: AdminNavEntry[] = [
  { label: "Categorias", fullName: "Categorias & Vitrine", description: "Ordem e vitrine do cardápio", href: "/admin/categorias", icon: Layers },
  { label: "Cupons", fullName: "Cupons de Desconto", description: "Códigos e descontos", href: "/admin/cupons", icon: Tag },
  { label: "Campanhas", fullName: "Campanhas Push", description: "Push em massa", href: "/admin/campanhas", icon: Send },
  { label: "Fotos", fullName: "Banco de Imagens", description: "Banners e pratos", href: "/admin/imagens", icon: ImageIcon },
  { label: "Promoções", fullName: "Banner & Promoções", description: "Banner e prato da semana", href: "/admin/promocoes", icon: Percent },
  { label: "Avaliações", fullName: "Avaliações", description: "Notas e comentários", href: "/admin/feedbacks", icon: Star },
  { label: "Equipe", fullName: "Administradores", description: "Acessos de admin", href: "/admin/administradores", icon: Users },
  { label: "Saúde", fullName: "Saúde do Sistema", description: "Erros e monitoramento", href: "/admin/saude", icon: HeartPulse },
]

/**
 * Rotas que desenham o próprio cabeçalho no mobile (AdminHeader do kit).
 * Nelas o layout esconde o cabeçalho genérico abaixo de 1024px.
 * Ao redesenhar uma tela, adicione a rota aqui e registre a busca na própria tela.
 */
export const ADMIN_OWN_HEADER_ROUTES: string[] = [ADMIN_HOME_HREF, ADMIN_MORE_HREF, "/admin/cupons", "/admin/campanhas", "/admin/promocoes", "/admin/categorias", "/admin/imagens", "/admin/feedbacks", "/admin/administradores", "/admin/saude", "/admin/pedidos", "/admin/produtos", "/admin/caixa"]

export const isAdminRouteActive = (pathname: string, href: string) =>
  href === ADMIN_HOME_HREF ? pathname === ADMIN_HOME_HREF : pathname === href || pathname.startsWith(`${href}/`)

export const isAdminTabRoute = (pathname: string) =>
  ADMIN_TABS.some((tab) => isAdminRouteActive(pathname, tab.href))

export const findAdminNavEntry = (pathname: string): AdminNavEntry | undefined =>
  [...ADMIN_TABS, ...ADMIN_MORE_PAGES, ADMIN_MORE_TAB].find((entry) => isAdminRouteActive(pathname, entry.href))
