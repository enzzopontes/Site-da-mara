"use client"

// Gestor de Cardápio a partir de 1024px: grade de produtos 3 colunas, aba Adicionais e corpo dos modais.
// Frame 03-cardapio-popup-desktop.png / SPEC-desktop.md 4.3. Só apresentação: estado, carga e
// gravação continuam na página (page.tsx).

import { useState } from "react"
import Link from "next/link"
import {
  AlertCircle,
  Check,
  ExternalLink,
  FolderPlus,
  Image as ImageIcon,
  Layers,
  Package,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react"
import {
  DesktopButton,
  DesktopCard,
  DesktopChips,
  DesktopEmptyState,
  DesktopIconChip,
  DesktopNotice,
  DesktopPage,
  DesktopPageHeader,
  DesktopPill,
  desktopFocus,
} from "@/components/admin/admin-desktop-kit"
import { AdminSkeleton, AdminSwitch } from "@/components/admin/admin-kit"
import { AdminImageArea, adminInputClass } from "@/components/admin/admin-sheet"
import { formatBRL } from "@/components/admin/admin-format"
import { CategoryIcon } from "@/components/category-icon"
import { PhotoBankPicker } from "@/components/photo-bank-picker"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { Adicional, Product } from "@/lib/products-db"
import type { Category } from "@/lib/categories-db"
import { cn } from "@/lib/utils"
import { getAdicionalCategory } from "./adicionalUtils"
import type { AdicionalGroup, ProductFormValues } from "./produtos-mobile"

const fieldClass = cn(adminInputClass, "min-h-11 bg-white")
const labelClass = "text-[12px] font-bold text-[#1F1B16]"

const originalPriceOf = (p: Product) => p.originalPrice ?? p.original_price

/* ------------------------------------------------------------------ */
/* Tela                                                                */
/* ------------------------------------------------------------------ */

export function ProdutosDesktop({
  products,
  filteredProducts,
  adicionais,
  filteredAdicionais,
  categories,
  categoryCounts,
  groups,
  activeTab,
  onTabChange,
  search,
  status,
  onRetry,
  isOffline,
  findCategory,
  onNewCategory,
  onNewProduct,
  onEditProduct,
  onDeleteProduct,
  onToggle,
  onNewAdicional,
  onEditAdicional,
  onDeleteAdicional,
}: {
  products: Product[]
  filteredProducts: Product[]
  adicionais: Adicional[]
  filteredAdicionais: Adicional[]
  categories: Category[]
  categoryCounts: Record<string, number>
  groups: AdicionalGroup[]
  activeTab: string
  onTabChange: (tab: string) => void
  search: string
  status: "loading" | "ready" | "error"
  onRetry: () => void
  isOffline: boolean
  findCategory: (product: Product) => Category | undefined
  onNewCategory: () => void
  onNewProduct: () => void
  onEditProduct: (product: Product) => void
  onDeleteProduct: (id: string) => void
  onToggle: (product: Product) => void
  onNewAdicional: () => void
  onEditAdicional: (adicional: Adicional) => void
  onDeleteAdicional: (id: string) => void
}) {
  const chips = [
    { value: "todos", label: "Todos", count: products.length },
    ...categories.map((cat) => ({ value: cat.slug, label: cat.name, count: categoryCounts[cat.slug] || 0 })),
    { value: "adicionais", label: "Adicionais", count: adicionais.length },
  ]
  const searching = search.trim().length > 0

  return (
    <DesktopPage>
      <DesktopPageHeader
        kicker={`${products.length} itens ativos`}
        title="Gestor de Cardápio"
        subtitle="Altere preços, pause itens esgotados e gerencie adicionais em tempo real."
        actions={
          <>
            <DesktopButton
              variant="amberSoft"
              onClick={onNewCategory}
              disabled={isOffline}
              title={isOffline ? "Sem conexão com a internet" : undefined}
            >
              <FolderPlus aria-hidden className="h-4 w-4" />
              Nova categoria
            </DesktopButton>
            <DesktopButton variant="ghost" onClick={onNewAdicional}>
              <Plus aria-hidden className="h-4 w-4 text-[#A16207]" />
              Novo adicional
            </DesktopButton>
            <DesktopButton onClick={onNewProduct}>
              <Plus aria-hidden className="h-4 w-4" />
              Novo produto
            </DesktopButton>
          </>
        }
      />

      <DesktopChips options={chips} value={activeTab} onChange={onTabChange} ariaLabel="Filtrar cardápio por categoria" />

      {isOffline && (
        <DesktopNotice
          tone="offline"
          title="Sem conexão com a internet"
          description="Algumas ações estão indisponíveis até a conexão retornar."
        />
      )}
      {status === "error" && (
        <DesktopNotice
          tone="error"
          title="Não foi possível carregar o cardápio"
          description="Confira a conexão e tente novamente."
          onRetry={onRetry}
        />
      )}

      {status === "loading" ? (
        <div aria-busy="true" aria-label="Carregando cardápio" className="grid grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-[196px] rounded-[22px]" />
          ))}
        </div>
      ) : activeTab === "adicionais" ? (
        filteredAdicionais.length === 0 ? (
          <DesktopEmptyState
            icon={Layers}
            title={searching ? "Nenhum adicional encontrado na busca" : "Nenhum adicional encontrado"}
            description={searching ? "Tente outro termo na busca do topo." : 'Clique em "Novo adicional" para cadastrar complementos.'}
            action={
              <DesktopButton variant="ghost" onClick={onNewAdicional}>
                <Plus aria-hidden className="h-4 w-4" />
                Novo adicional
              </DesktopButton>
            }
          />
        ) : (
          <div className="grid grid-cols-2 items-start gap-5">
            {groups.map((group) => {
              const items = filteredAdicionais.filter((a) => getAdicionalCategory(a) === group.key)
              if (items.length === 0) return null
              return (
                <DesktopCard key={group.key} padded={false} className="overflow-hidden">
                  <div className="flex items-center gap-3 border-b border-[#ECE7E0] px-5 py-3.5">
                    <DesktopIconChip icon={group.icon} size={32} />
                    <h2 className="flex-1 text-[14px] font-extrabold text-[#1F1B16]">{group.label}</h2>
                    <span className="text-[12px] font-medium text-[#9C9188] tabular-nums">{items.length} itens</span>
                  </div>
                  <ul>
                    {items.map((adicional) => (
                      <li
                        key={adicional.id}
                        className="flex min-h-16 items-center gap-3 border-b border-[#ECE7E0] px-5 py-2.5 transition-colors last:border-b-0 hover:bg-white/80"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-bold text-[#1F1B16]">{adicional.name}</p>
                          <p className="text-[12px] font-extrabold text-[#A16207] tabular-nums">+ {formatBRL(Number(adicional.price))}</p>
                        </div>
                        <DesktopButton variant="ghost" className="min-w-0 px-3.5" onClick={() => onEditAdicional(adicional)}>
                          <Pencil aria-hidden className="h-3.5 w-3.5" />
                          Editar
                        </DesktopButton>
                        <DesktopButton
                          variant="danger"
                          icon
                          aria-label={`Excluir adicional ${adicional.name}`}
                          onClick={() => onDeleteAdicional(adicional.id)}
                        >
                          <Trash2 aria-hidden className="h-4 w-4" />
                        </DesktopButton>
                      </li>
                    ))}
                  </ul>
                </DesktopCard>
              )
            })}
          </div>
        )
      ) : filteredProducts.length === 0 ? (
        <DesktopEmptyState
          icon={Package}
          title={searching ? "Nenhum produto encontrado na busca" : "Nenhum produto nesta categoria"}
          description={searching ? "Tente outro termo na busca do topo." : 'Clique em "Novo produto" para adicionar itens ao cardápio.'}
          action={
            <DesktopButton onClick={onNewProduct}>
              <Plus aria-hidden className="h-4 w-4" />
              Novo produto
            </DesktopButton>
          }
        />
      ) : (
        <ul className="grid grid-cols-3 gap-5">
          {filteredProducts.map((product) => (
            <li key={product.id} className="min-w-0">
              <ProductCard
                product={product}
                category={findCategory(product)}
                showCategory={activeTab === "todos"}
                onEdit={() => onEditProduct(product)}
                onDelete={() => onDeleteProduct(product.id)}
                onToggle={() => onToggle(product)}
              />
            </li>
          ))}
        </ul>
      )}
    </DesktopPage>
  )
}

function ProductCard({
  product,
  category,
  showCategory,
  onEdit,
  onDelete,
  onToggle,
}: {
  product: Product
  category: Category | undefined
  showCategory: boolean
  onEdit: () => void
  onDelete: () => void
  onToggle: () => void
}) {
  const available = product.available !== false
  const original = originalPriceOf(product)
  const hasPromo = Boolean(original && original > product.price)
  const discount = hasPromo ? Math.round(((original! - product.price) / original!) * 100) : 0
  const badge = product.badgeText || product.badge_text
  const featured = product.isFeatured || product.is_featured
  const extras = product.adicionais?.length ?? 0
  const switchId = `d-switch-${product.id}`

  return (
    <DesktopCard className="h-full gap-0 p-[18px]">
      <div className="flex flex-1 items-start gap-3.5">
        <AdminImageArea className="h-[88px] w-[88px] shrink-0 rounded-[18px]">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              className={cn("absolute inset-0 h-full w-full object-cover", !available && "grayscale contrast-75")}
            />
          ) : (
            <ImageIcon aria-hidden className="h-7 w-7 text-[#A16207]/70" />
          )}
          {!available && (
            <span className="absolute inset-0 flex items-center justify-center bg-[#1F1B16]/40">
              <span className="rounded-[6px] bg-[#C1440E] px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-white">Pausado</span>
            </span>
          )}
        </AdminImageArea>

        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-1 text-[14px] font-extrabold text-[#1F1B16]">{product.name}</h3>
          <p className="mt-0.5 line-clamp-2 text-[12px] font-medium leading-relaxed text-[#6B6157]">
            {product.description || "Sem descrição informada."}
          </p>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5">
            {hasPromo && <span className="text-[12px] font-medium text-[#9C9188] line-through tabular-nums">{formatBRL(original)}</span>}
            <span className="text-[16px] font-extrabold text-[#1F1B16] tabular-nums">{formatBRL(product.price)}</span>
            {hasPromo && <DesktopPill tone="green">-{discount}%</DesktopPill>}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {featured && (
              <DesktopPill tone="amber">
                <Sparkles aria-hidden className="h-3 w-3" /> Destaque
              </DesktopPill>
            )}
            {badge && <DesktopPill tone="blue">{badge}</DesktopPill>}
            {showCategory && (
              <DesktopPill tone="neutral">
                {category && (
                  <CategoryIcon
                    iconUrl={category.icon_url}
                    iconType={category.icon_type}
                    fallbackIcon={category.fallback_icon}
                    accentColor={category.accent_color}
                    iconScale={category.icon_scale}
                    sizeClassName="w-3.5 h-3.5"
                    iconClassName="w-2.5 h-2.5"
                  />
                )}
                {category?.name || product.category}
              </DesktopPill>
            )}
            {extras > 0 && <DesktopPill tone="purple">{extras} adicionais</DesktopPill>}
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex items-center gap-2 border-t border-[#ECE7E0] pt-3">
        <AdminSwitch id={switchId} checked={available} onCheckedChange={onToggle} />
        <label
          htmlFor={switchId}
          className={cn("flex-1 cursor-pointer select-none text-[12px] font-bold", available ? "text-[#15803D]" : "text-[#9C9188]")}
        >
          {available ? "Disponível" : "Pausado"}
        </label>
        <DesktopButton variant="ghost" className="min-w-0 px-3.5" onClick={onEdit}>
          <Pencil aria-hidden className="h-3.5 w-3.5" />
          Editar
        </DesktopButton>
        <DesktopButton variant="danger" icon aria-label={`Excluir produto ${product.name}`} onClick={onDelete}>
          <Trash2 aria-hidden className="h-4 w-4" />
        </DesktopButton>
      </div>
    </DesktopCard>
  )
}

/* ------------------------------------------------------------------ */
/* Corpo do modal de produto (880, duas colunas)                       */
/* ------------------------------------------------------------------ */

export function ProductDesktopForm({
  formId,
  onSubmit,
  values,
  onName,
  onDescription,
  onPrice,
  onOriginalPrice,
  onDiscount,
  onBadge,
  onFeatured,
  onImage,
  pricingWarning,
  categories,
  selectedCategory,
  categorySlug,
  onCategory,
  allowsAddons,
  allowsNotes,
  adicionais,
  groups,
  selectedAdicionais,
  onToggleAdicional,
  onToggleGroup,
  usedUrls,
  isOffline,
}: {
  formId: string
  onSubmit: (e: React.FormEvent) => void
  values: ProductFormValues
  onName: (v: string) => void
  onDescription: (v: string) => void
  onPrice: (v: string) => void
  onOriginalPrice: (v: string) => void
  onDiscount: (v: string) => void
  onBadge: (v: string) => void
  onFeatured: (v: boolean) => void
  onImage: (v: string) => void
  pricingWarning: string | null
  categories: Category[]
  selectedCategory: Category | undefined
  categorySlug: string
  onCategory: (slug: string) => void
  allowsAddons: boolean
  allowsNotes: boolean
  adicionais: Adicional[]
  groups: AdicionalGroup[]
  selectedAdicionais: string[]
  onToggleAdicional: (id: string) => void
  onToggleGroup: (key: string) => void
  usedUrls: string[]
  isOffline: boolean
}) {
  // O banco de fotos só é montado (e baixado) quando o admin pede
  const [showPhotos, setShowPhotos] = useState(false)
  const discount = Number(values.discountPercentage)

  return (
    <form id={formId} onSubmit={onSubmit} className="flex flex-col gap-5">
      {isOffline && (
        <DesktopNotice
          tone="offline"
          title="Sem conexão com a internet"
          description="Algumas ações estão indisponíveis até a conexão retornar."
        />
      )}

      <div className="grid grid-cols-2 gap-6">
        {/* Coluna esquerda */}
        <div className="flex min-w-0 flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="d-product-name" className={labelClass}>
              Nome do produto *
            </label>
            <input
              id="d-product-name"
              value={values.name}
              onChange={(e) => onName(e.target.value)}
              placeholder="Ex.: Frango c/ Catupiry"
              className={fieldClass}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span id="d-product-category-label" className={labelClass}>
                Categoria *
              </span>
              <Link href="/admin/categorias" className={cn("rounded text-[12px] font-bold text-[#A16207] hover:underline", desktopFocus)}>
                Gerenciar categorias
              </Link>
            </div>
            <Select value={selectedCategory?.slug ?? categorySlug} onValueChange={onCategory}>
              <SelectTrigger
                aria-labelledby="d-product-category-label"
                className="h-11 w-full rounded-[14px] border-[#ECE7E0] bg-white text-[13px] font-semibold text-[#1F1B16] shadow-none focus-visible:border-[#E3A008] focus-visible:ring-[#E3A008]/30"
              >
                <SelectValue placeholder="Selecione a categoria" />
              </SelectTrigger>
              {/* Acima do modal desktop (z-100) */}
              <SelectContent className="z-[120] rounded-[14px]">
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.slug}>
                    <span className="flex items-center gap-2">
                      <CategoryIcon
                        iconUrl={cat.icon_url}
                        iconType={cat.icon_type}
                        fallbackIcon={cat.fallback_icon}
                        accentColor={cat.accent_color}
                        iconScale={cat.icon_scale}
                        sizeClassName="w-4 h-4"
                        iconClassName="w-3 h-3"
                      />
                      <span>{cat.name}</span>
                    </span>
                  </SelectItem>
                ))}
                {!selectedCategory && categorySlug && <SelectItem value={categorySlug}>{categorySlug}</SelectItem>}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-[14px] bg-[#E3A008]/10 px-3 py-2.5">
            <span className="text-[12px] font-bold text-[#A16207]">Regras da categoria:</span>
            <DesktopPill tone={allowsAddons ? "green" : "neutral"}>Adicionais: {allowsAddons ? "ativado" : "desativado"}</DesktopPill>
            <DesktopPill tone={allowsNotes ? "green" : "neutral"}>Observações: {allowsNotes ? "ativado" : "desativado"}</DesktopPill>
          </div>

          <div className="flex flex-col gap-3 rounded-[20px] border-[1.5px] border-[#E3A008]/35 bg-[#E3A008]/[0.08] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-extrabold text-[#A16207]">Precificação & promoção</p>
              {discount > 0 && (
                <span className="rounded-full bg-[#15803D] px-2.5 py-1 text-[11px] font-extrabold text-white tabular-nums">-{values.discountPercentage}%</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="d-product-price" className={labelClass}>
                Preço final de venda (&ldquo;Por&rdquo;) *
              </label>
              <div className="relative">
                <span aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] font-bold text-[#9C9188]">
                  R$
                </span>
                <input
                  id="d-product-price"
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  value={values.price}
                  onChange={(e) => onPrice(e.target.value)}
                  placeholder="28.99"
                  aria-describedby="d-product-price-hint"
                  className={cn(fieldClass, "pl-10 font-extrabold")}
                  required
                />
              </div>
              <p id="d-product-price-hint" className="text-[11px] font-medium text-[#6B6157]">
                Preço real cobrado no carrinho e no pedido
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="d-product-original" className={labelClass}>
                  Preço riscado (&ldquo;De&rdquo;)
                </label>
                <div className="relative">
                  <span aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] font-bold text-[#9C9188]">
                    R$
                  </span>
                  <input
                    id="d-product-original"
                    type="number"
                    step="0.01"
                    inputMode="decimal"
                    value={values.originalPrice}
                    onChange={(e) => onOriginalPrice(e.target.value)}
                    placeholder="32.99"
                    className={cn(fieldClass, "pl-10")}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="d-product-discount" className={labelClass}>
                  Desconto (%)
                </label>
                <div className="relative">
                  <input
                    id="d-product-discount"
                    type="number"
                    step="1"
                    min="1"
                    max="99"
                    inputMode="numeric"
                    value={values.discountPercentage}
                    onChange={(e) => onDiscount(e.target.value)}
                    placeholder="12"
                    className={cn(fieldClass, "pr-9")}
                  />
                  <span aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[13px] font-bold text-[#9C9188]">
                    %
                  </span>
                </div>
              </div>
            </div>

            {pricingWarning && (
              <p role="alert" className="flex items-center gap-1.5 rounded-[12px] border border-[#C1440E]/20 bg-[#C1440E]/[0.08] px-3 py-2 text-[12px] font-semibold text-[#C1440E]">
                <AlertCircle aria-hidden className="h-3.5 w-3.5 shrink-0" />
                {pricingWarning}
              </p>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="d-product-badge" className={labelClass}>
                Tag no topo do card (opcional)
              </label>
              <input
                id="d-product-badge"
                value={values.badgeText}
                onChange={(e) => onBadge(e.target.value)}
                placeholder="Ex.: Mais pedido, Promoção, Especial"
                className={fieldClass}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#1F1B16]">Destaque na Home</p>
                <p className="text-[11px] font-medium text-[#6B6157]">Exibir no carrossel de destaques da página inicial</p>
              </div>
              <AdminSwitch checked={values.isFeatured} onCheckedChange={onFeatured} label="Destaque na Home" />
            </div>
          </div>
        </div>

        {/* Coluna direita */}
        <div className="flex min-w-0 flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <span className={labelClass}>Imagem do produto</span>
            <button
              type="button"
              onClick={() => setShowPhotos((v) => !v)}
              aria-expanded={showPhotos}
              className={cn("block w-full rounded-[22px]", desktopFocus)}
            >
              <AdminImageArea className="h-[180px] w-full flex-col gap-1 rounded-[22px] text-[#1F1B16]">
                {values.image && <img src={values.image} alt="Imagem selecionada" className="absolute inset-0 h-full w-full object-cover" />}
                <span className={cn("relative flex flex-col items-center gap-1", values.image && "rounded-[14px] bg-white/90 px-4 py-2")}>
                  {!values.image && <ImageIcon aria-hidden className="h-6 w-6 text-[#A16207]" />}
                  <span className="text-[13px] font-extrabold">{values.image ? "Trocar foto" : "Escolher foto do banco"}</span>
                  <span className="text-[11px] font-semibold text-[#A16207]">
                    {showPhotos ? "Fechar banco de fotos" : "Abre o banco de fotos e o envio de imagem"}
                  </span>
                </span>
              </AdminImageArea>
            </button>
            {showPhotos && (
              <PhotoBankPicker value={values.image} onSelect={onImage} enabled usedUrls={usedUrls} preferredName={values.name} />
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="d-product-image" className={labelClass}>
              Ou cole uma URL manualmente
            </label>
            <input
              id="d-product-image"
              value={values.image}
              onChange={(e) => onImage(e.target.value)}
              placeholder="/products/nome.jpg ou https://..."
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="d-product-description" className={labelClass}>
              Descrição / ingredientes
            </label>
            <textarea
              id="d-product-description"
              value={values.description}
              onChange={(e) => onDescription(e.target.value)}
              placeholder="Descreva os ingredientes detalhadamente..."
              className={cn(fieldClass, "h-[120px] resize-none")}
            />
          </div>
        </div>
      </div>

      {/* Largura total: adicionais */}
      <div className="flex flex-col gap-3 border-t border-[#ECE7E0] pt-5">
        {allowsAddons ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[12px] font-extrabold uppercase tracking-[0.04em] text-[#1F1B16]">
                Adicionais permitidos ({selectedAdicionais.length} selecionados)
              </p>
              <p className="text-[12px] font-medium text-[#9C9188]">Marque os grupos que o cliente pode adicionar</p>
            </div>
            {adicionais.length === 0 ? (
              <p className="text-[12px] font-medium text-[#9C9188]">Nenhum adicional cadastrado ainda.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {groups.map((group) => {
                  const items = adicionais.filter((a) => getAdicionalCategory(a) === group.key)
                  if (items.length === 0) return null
                  const allSelected = items.every((a) => selectedAdicionais.includes(a.id))
                  return (
                    <div key={group.key} className="flex flex-col gap-2.5 rounded-[18px] border border-[#ECE7E0] bg-white/80 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13px] font-bold text-[#1F1B16]">{group.label}</p>
                        <button
                          type="button"
                          onClick={() => onToggleGroup(group.key)}
                          className={cn("rounded text-[12px] font-bold text-[#A16207] hover:underline", desktopFocus)}
                        >
                          {allSelected ? "Desmarcar todos" : "Marcar todos"}
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {items.map((adicional) => {
                          const checked = selectedAdicionais.includes(adicional.id)
                          return (
                            <button
                              key={adicional.id}
                              type="button"
                              role="checkbox"
                              aria-checked={checked}
                              onClick={() => onToggleAdicional(adicional.id)}
                              title={adicional.name}
                              className={cn(
                                "flex min-h-10 min-w-0 items-center gap-2 rounded-[12px] border px-2.5 text-left text-[12px] transition-colors",
                                checked
                                  ? "border-[#E3A008]/60 bg-[#E3A008]/12 font-bold text-[#1F1B16]"
                                  : "border-[#ECE7E0] bg-white font-medium text-[#6B6157] hover:bg-white/70",
                                desktopFocus,
                              )}
                            >
                              <span
                                aria-hidden
                                className={cn(
                                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border",
                                  checked ? "border-[#E3A008] bg-[#E3A008] text-[#1F1B16]" : "border-[#CFC7BD] bg-white",
                                )}
                              >
                                {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                              </span>
                              <span className="truncate">{adicional.name}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center justify-between gap-4 rounded-[18px] border border-[#E3A008]/35 bg-[#E3A008]/[0.08] p-4">
            <div className="flex items-start gap-2.5">
              <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[#A16207]" />
              <div>
                <p className="text-[13px] font-bold text-[#1F1B16]">Adicionais desativados para esta categoria</p>
                <p className="text-[12px] font-medium text-[#6B6157]">
                  A categoria &ldquo;{selectedCategory?.name || categorySlug}&rdquo; está configurada para não permitir adicionais.
                </p>
              </div>
            </div>
            <Link
              href="/admin/categorias"
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[12px] border border-[#E3A008]/40 bg-white px-3.5 text-[12px] font-bold text-[#A16207] hover:bg-white/80",
                desktopFocus,
              )}
            >
              Configurar categoria
              <ExternalLink aria-hidden className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/* Corpo do modal de adicional                                         */
/* ------------------------------------------------------------------ */

export function AdicionalDesktopForm({
  name,
  onName,
  price,
  onPrice,
  category,
  onCategory,
  groups,
}: {
  name: string
  onName: (v: string) => void
  price: string
  onPrice: (v: string) => void
  category: string
  onCategory: (v: string) => void
  groups: AdicionalGroup[]
}) {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="d-adicional-name" className={labelClass}>
          Nome do adicional *
        </label>
        <input
          id="d-adicional-name"
          value={name}
          onChange={(e) => onName(e.target.value)}
          placeholder="Ex.: Bacon extra crocante"
          className={fieldClass}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="d-adicional-price" className={labelClass}>
            Preço (R$) *
          </label>
          <input
            id="d-adicional-price"
            type="number"
            step="0.01"
            inputMode="decimal"
            value={price}
            onChange={(e) => onPrice(e.target.value)}
            placeholder="0.00"
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="d-adicional-category" className={labelClass}>
            Categoria do adicional *
          </label>
          <select id="d-adicional-category" value={category} onChange={(e) => onCategory(e.target.value)} className={fieldClass}>
            {groups.map((group) => (
              <option key={group.key} value={group.key}>
                {group.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
