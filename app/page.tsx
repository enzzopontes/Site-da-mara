import { HeaderWrapper } from "@/components/header-wrapper"
import { Hero } from "@/components/hero"
import { CampaignBanner } from "@/components/campaign-banner"
import { CategoryBar, CategoryBarB } from "@/components/category-bar"
import { HomeCouponBanner } from "@/components/home-coupon-banner"
import { FeaturedProducts, type FeaturedCategorySection } from "@/components/featured-products"
import { Footer } from "@/components/footer"
import { ScrollReveal } from "@/components/ui/scroll-reveal"
import { OrderSummary } from "@/components/order-summary"
import { ResponsiveBranch } from "@/components/responsive-branch"
import { productsManager, type Product } from "@/lib/products-db"
import { couponsManager } from "@/lib/cupons-manager"
import { getCachedActiveCategories, getCachedHomeGridLayout } from "@/lib/categories-server"
import { DEFAULT_HOME_GRID_LAYOUT } from "@/lib/home-grid-layout"
import {
  DEFAULT_CATEGORIES,
  getHomeBarCategories,
  getHomeFeaturedCategories,
  matchProductToCategory,
} from "@/lib/categories-db"
import { normalizeLegacyCategorySlug } from "@/lib/category-icons"

// ISR: revalidação a cada 60 segundos para carregamento instantâneo no mobile sem onerar o banco
export const revalidate = 60

export default async function Home() {
  let productsLoadError = false

  // Busca em paralelo com tolerância a falhas
  const [
    categories,
    homeGridLayout,
    allProducts,
    rankingNames,
    mostRequestedData,
    totalCustomers,
    activeCoupons,
  ] = await Promise.all([
    getCachedActiveCategories().catch(() => DEFAULT_CATEGORIES),
    getCachedHomeGridLayout().catch(() => DEFAULT_HOME_GRID_LAYOUT),
    productsManager.getProducts({ strict: true }).catch(() => {
      productsLoadError = true
      return [] as Product[]
    }),
    productsManager.getGlobalRankingNames(60).catch(() => [] as string[]),
    productsManager.getMostRequestedProduct().catch(() => ({
      product: undefined as Product | undefined,
      totalOrders: 0,
      customerPhotos: [] as string[],
    })),
    productsManager.getTotalCustomers().catch(() => 0),
    couponsManager.getActivePublicCoupons().catch(() => []),
  ])

  const availableProducts = allProducts.filter((p) => p.available !== false)

  // Conta produtos ativos por slug normalizado (incluindo vínculo direto via category_id)
  const categorySlugById = new Map<string, string>()
  for (const cat of categories) {
    if (cat.kind === "product_category") {
      categorySlugById.set(cat.id, normalizeLegacyCategorySlug(cat.slug))
    }
  }

  const activeCountsBySlug: Record<string, number> = {}
  for (const product of availableProducts) {
    const prodCatId = product.categoryId ?? product.category_id
    const mappedSlug = prodCatId ? categorySlugById.get(prodCatId) : undefined
    const legacySlug = normalizeLegacyCategorySlug(product.category)

    if (mappedSlug) {
      activeCountsBySlug[mappedSlug] = (activeCountsBySlug[mappedSlug] ?? 0) + 1
    }
    if (legacySlug && legacySlug !== mappedSlug) {
      activeCountsBySlug[legacySlug] = (activeCountsBySlug[legacySlug] ?? 0) + 1
    }
  }

  const homeBarItems = getHomeBarCategories(categories, activeCountsBySlug)
  const hasMobileHomeBar = homeBarItems.some((c) => c.show_on_home_bar_mobile)
  const hasDesktopHomeBar = homeBarItems.some((c) => c.show_on_home_bar_desktop)
  const homeBarWrapperVisibility =
    hasMobileHomeBar && !hasDesktopHomeBar
      ? "sm:hidden"
      : !hasMobileHomeBar && hasDesktopHomeBar
        ? "hidden sm:block"
        : ""
  const featuredCategories = getHomeFeaturedCategories(categories, activeCountsBySlug)

  const rankIndexMap = new Map(rankingNames.map((n, i) => [n.toLowerCase().trim(), i]))

  // Monta seções dinâmicas em destaque ordenadas pelo ranking real quando habilitado
  const featuredSections: FeaturedCategorySection[] = featuredCategories
    .map((cat) => {
      const matched = availableProducts.filter((p) => matchProductToCategory(p, cat))
      const ordered = cat.show_ranking
        ? [...matched].sort((a, b) => {
            const rankA = rankIndexMap.get(a.name.toLowerCase().trim()) ?? Infinity
            const rankB = rankIndexMap.get(b.name.toLowerCase().trim()) ?? Infinity
            return rankA - rankB
          })
        : matched
      return {
        category: cat,
        products: ordered.slice(0, cat.home_featured_limit),
        showRanking: cat.show_ranking,
      }
    })
    .filter((section) => section.products.length > 0)

  const categoryRulesBySlug: Record<string, { allowsAddons: boolean; allowsNotes: boolean }> = {}
  for (const cat of categories) {
    if (cat.kind === "product_category") {
      categoryRulesBySlug[normalizeLegacyCategorySlug(cat.slug)] = {
        allowsAddons: cat.allows_addons,
        allowsNotes: cat.allows_notes,
      }
    }
  }

  const sidebarSlugs = new Set(
    categories
      .filter((c) => c.menu_layout_zone === "sidebar_right")
      .map((c) => normalizeLegacyCategorySlug(c.slug)),
  )
  const homeShowcaseProducts = availableProducts.filter((p) => {
    const slug = normalizeLegacyCategorySlug(p.category)
    return !sidebarSlugs.has(slug) && slug !== "bebida"
  })

  const mostRequested = mostRequestedData.product

  const mobileHomeBarItems = homeBarItems.filter((c) => c.show_on_home_bar_mobile)

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] max-lg:bg-b-cream text-[#1A1A1A] antialiased">
      {/* < 1024px: o header sticky fica contido aqui e sai antes do rodapé. No desktop o wrapper não gera caixa. */}
      <div className="flex-1 flex flex-col lg:contents">
      <HeaderWrapper />

      <main className="flex-1 flex flex-col">
        {/* Hero com dados reais, status da loja e chamada de alta conversão.
            < 1024px: topo vermelho do redesign B com categorias e banners dentro do card da loja. */}
        <Hero
          mostRequestedProduct={mostRequested ?? availableProducts[0]}
          totalOrders={mostRequestedData.totalOrders}
          customerPhotos={mostRequestedData.customerPhotos}
          totalCustomers={totalCustomers}
          mobileSlot={
            <>
              {mobileHomeBarItems.length > 0 && <CategoryBarB items={mobileHomeBarItems} />}
              <ScrollReveal>
                <CampaignBanner variant="b" media="mobile" />
              </ScrollReveal>
            </>
          }
        />

        {/* Banner de Campanhas Promocionais Sincronizado com App (desktop) */}
        <div className="max-lg:hidden">
          <ScrollReveal>
            <CampaignBanner media="desktop" />
          </ScrollReveal>
        </div>

        {/* Barra de Categorias Rápidas (Chips estilo iFood com espaço reservado CLS = 0) */}
        {(hasMobileHomeBar || hasDesktopHomeBar) && (
          <div
            className={`w-full min-h-[60px] bg-white max-lg:hidden ${homeBarWrapperVisibility}`.trim()}
          >
            <CategoryBar items={homeBarItems} layout={homeGridLayout} />
          </div>
        )}

        {/* Só o ramo do breakpoint atual fica montado após a hidratação (sem #cupons duplicado). */}
        <ResponsiveBranch
          desktop={
            /* Blocos de Produtos em Destaque divididos por categoria (desktop) */
            <div className="max-lg:hidden">
              <FeaturedProducts
                products={homeShowcaseProducts}
                featuredSections={featuredSections}
                categoryRulesBySlug={categoryRulesBySlug}
                mostRequestedProductId={mostRequested?.id}
                loadError={productsLoadError}
                afterFeaturedSlot={
                  activeCoupons.length > 0 ? (
                    /* Carrossel Rotativo de Cupons da Home (Estilo Mobile iFood) */
                    <ScrollReveal>
                      <HomeCouponBanner coupons={activeCoupons} />
                    </ScrollReveal>
                  ) : undefined
                }
              />
            </div>
          }
          mobile={
            /* Redesign B (< 1024px): Destaques, cupons e listas por categoria */
            <FeaturedProducts
              variant="b"
              className="lg:hidden"
              products={homeShowcaseProducts}
              featuredSections={featuredSections}
              categoryRulesBySlug={categoryRulesBySlug}
              mostRequestedProductId={mostRequested?.id}
              loadError={productsLoadError}
              afterFeaturedSlot={
                activeCoupons.length > 0 ? (
                  <ScrollReveal>
                    <HomeCouponBanner variant="b" coupons={activeCoupons} />
                  </ScrollReveal>
                ) : undefined
              }
            />
          }
        />
      </main>
      </div>

      <Footer />
      <OrderSummary />
    </div>
  )
}
