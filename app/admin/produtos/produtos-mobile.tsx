"use client"

import { useState } from "react"
import Link from "next/link"
import {
  Check,
  FolderPlus,
  Image as ImageIcon,
  Layers,
  Minus,
  Package,
  Pencil,
  Plus,
  Trash2,
  WifiOff,
  type LucideIcon,
} from "lucide-react"
import {
  AdminButton,
  AdminChips,
  AdminEmptyState,
  AdminErrorBanner,
  AdminHeader,
  AdminHeaderAction,
  AdminPill,
  AdminScreen,
  AdminSearchField,
  AdminSwitch,
  GlassCard,
  adminFocus,
} from "@/components/admin/admin-kit"
import { AdminField, AdminImageArea, AdminSheetBlock, adminInputClass } from "@/components/admin/admin-sheet"
import { AdminListSkeleton } from "@/components/admin/admin-screen-skeleton"
import { formatBRL } from "@/components/admin/admin-format"
import { CategoryIcon } from "@/components/category-icon"
import { PhotoBankPicker } from "@/components/photo-bank-picker"
import type { Product, Adicional } from "@/lib/products-db"
import type { Category } from "@/lib/categories-db"
import { cn } from "@/lib/utils"
import { getAdicionalCategory } from "./adicionalUtils"

export interface AdicionalGroup {
  key: string
  label: string
  icon: LucideIcon
}

const iconButton = cn("flex h-10 w-10 items-center justify-center rounded-[12px] active:bg-[#1F1B16]/5", adminFocus)

function OfflineNotice() {
  return (
    <div role="status" className="flex shrink-0 items-start gap-3 rounded-[18px] border border-[#C1440E]/20 bg-[#C1440E]/[0.08] p-3.5">
      <WifiOff aria-hidden className="h-5 w-5 shrink-0 text-[#C1440E]" />
      <p className="text-[12px] font-semibold">
        Sem conexão com a internet. Algumas ações estão indisponíveis até a conexão retornar.
      </p>
    </div>
  )
}

export function ProdutosMobile({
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
  onSearchChange,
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
  onSearchChange: (value: string) => void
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
  const onAdicionais = activeTab === "adicionais"
  const chips = [
    { value: "todos", label: "Todos", count: products.length },
    ...categories.map((c) => ({ value: c.slug, label: c.name, count: categoryCounts[c.slug] || 0 })),
    { value: "adicionais", label: "Adicionais", count: adicionais.length },
  ]

  return (
    <AdminScreen
      header={
        <AdminHeader
          kicker={status === "loading" ? "Carregando itens" : `${products.length} itens`}
          title="Cardápio"
          action={
            <AdminHeaderAction
              primary
              icon={Plus}
              label={onAdicionais ? "Novo adicional" : "Novo produto"}
              onClick={onAdicionais ? onNewAdicional : onNewProduct}
            />
          }
        />
      }
    >
      {isOffline && <OfflineNotice />}
      <AdminChips ariaLabel="Filtrar por categoria" options={chips} value={activeTab} onChange={onTabChange} />
      <AdminSearchField
        value={search}
        onChange={onSearchChange}
        placeholder="Buscar item no cardápio..."
        ariaLabel="Buscar produtos ou adicionais"
      />
      <div className="grid grid-cols-2 gap-3">
        <AdminButton variant="ghost" onClick={onNewCategory} disabled={isOffline}>
          <FolderPlus aria-hidden className="h-4 w-4" /> Nova categoria
        </AdminButton>
        <AdminButton variant="ghost" onClick={onAdicionais ? onNewProduct : onNewAdicional}>
          <Plus aria-hidden className="h-4 w-4" /> {onAdicionais ? "Novo produto" : "Novo adicional"}
        </AdminButton>
      </div>

      {status === "error" && (
        <AdminErrorBanner
          title="Não foi possível carregar o cardápio"
          description="Verifique sua conexão e tente novamente."
          onRetry={onRetry}
        />
      )}

      {status === "loading" ? (
        <AdminListSkeleton count={4} />
      ) : onAdicionais ? (
        filteredAdicionais.length === 0 ? (
          status === "error" ? null : (
            <GlassCard>
              <AdminEmptyState
                icon={Layers}
                title="Nenhum adicional encontrado"
                description={search ? "Ajuste a busca para ver outros complementos." : "Cadastre complementos para os produtos."}
                action={<AdminButton onClick={onNewAdicional}>Novo adicional</AdminButton>}
              />
            </GlassCard>
          )
        ) : (
          groups.map((group) => {
            const items = filteredAdicionais.filter((a) => getAdicionalCategory(a) === group.key)
            if (items.length === 0) return null
            const GroupIcon = group.icon
            return (
              <GlassCard key={group.key}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-[14px] font-extrabold">
                    <GroupIcon aria-hidden className="h-4 w-4 text-[#A16207]" />
                    {group.label}
                  </h2>
                  <span className="text-[11px] font-medium text-[#9C9188]">{items.length} itens</span>
                </div>
                <ul className="divide-y divide-[#ECE7E0]">
                  {items.map((adicional) => (
                    <li key={adicional.id} className="flex items-center gap-2 py-1.5">
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-[13px] font-bold">{adicional.name}</p>
                        <p className="text-[12px] font-extrabold text-[#A16207]">+ {formatBRL(adicional.price)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onEditAdicional(adicional)}
                        aria-label={`Editar ${adicional.name}`}
                        className={cn(iconButton, "text-[#6B6157]")}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAdicional(adicional.id)}
                        aria-label={`Excluir ${adicional.name}`}
                        className={cn(iconButton, "text-[#C1440E]")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </GlassCard>
            )
          })
        )
      ) : filteredProducts.length === 0 ? (
        status === "error" ? null : (
          <GlassCard>
            <AdminEmptyState
              icon={Package}
              title="Nenhum produto nesta categoria"
              description={search ? "Ajuste a busca para ver outros itens." : "Adicione itens ao cardápio."}
              action={<AdminButton onClick={onNewProduct}>Novo produto</AdminButton>}
            />
          </GlassCard>
        )
      ) : (
        <ul className="flex flex-col gap-3">
          {filteredProducts.map((product) => {
            const available = product.available !== false
            const category = findCategory(product)
            const original = product.originalPrice ?? product.original_price
            const discounted = Boolean(original && original > product.price)
            const badge = product.badgeText || product.badge_text
            return (
              <li key={product.id}>
                <GlassCard padded={false} className="flex items-center gap-3 p-3">
                  <AdminImageArea className="h-[72px] w-[72px] shrink-0 self-start">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        className={cn("h-full w-full object-cover", !available && "grayscale")}
                      />
                    ) : (
                      <ImageIcon aria-hidden className="h-7 w-7 text-[#A16207]" />
                    )}
                  </AdminImageArea>
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words text-[14px] font-extrabold leading-snug">{product.name}</h2>
                    <p className="line-clamp-2 text-[11px] font-medium text-[#6B6157]">
                      {product.description || "Sem descrição informada."}
                    </p>
                    <p className="mt-1 flex flex-wrap items-baseline gap-1.5">
                      {discounted && (
                        <span className="text-[11px] font-medium text-[#9C9188] line-through">{formatBRL(original)}</span>
                      )}
                      <span className="text-[16px] font-extrabold text-[#A16207]">{formatBRL(product.price)}</span>
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {!available && <AdminPill tone="red">Pausado</AdminPill>}
                      {discounted && (
                        <AdminPill tone="green">-{Math.round(((original! - product.price) / original!) * 100)}%</AdminPill>
                      )}
                      {(product.isFeatured || product.is_featured) && <AdminPill tone="amber">Destaque</AdminPill>}
                      {badge && <AdminPill tone="blue">{badge}</AdminPill>}
                      {activeTab === "todos" && <AdminPill tone="neutral">{category?.name || product.category}</AdminPill>}
                      {product.adicionais && product.adicionais.length > 0 && (
                        <AdminPill tone="purple">{product.adicionais.length} adicionais</AdminPill>
                      )}
                    </div>
                    <div className="-ml-2.5 flex">
                      <button
                        type="button"
                        onClick={() => onEditProduct(product)}
                        aria-label={`Editar ${product.name}`}
                        className={cn(iconButton, "text-[#6B6157]")}
                      >
                        <Pencil className="h-[18px] w-[18px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProduct(product.id)}
                        aria-label={`Excluir ${product.name}`}
                        className={cn(iconButton, "text-[#C1440E]")}
                      >
                        <Trash2 className="h-[18px] w-[18px]" />
                      </button>
                    </div>
                  </div>
                  <AdminSwitch
                    checked={available}
                    onCheckedChange={() => onToggle(product)}
                    label={`Disponibilidade de ${product.name}`}
                  />
                </GlassCard>
              </li>
            )
          })}
        </ul>
      )}
    </AdminScreen>
  )
}

export interface ProductFormValues {
  name: string
  description: string
  price: string
  originalPrice: string
  discountPercentage: string
  badgeText: string
  isFeatured: boolean
  image: string
}

export function ProductSheetForm({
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

  return (
    <form id={formId} onSubmit={onSubmit} className="flex shrink-0 flex-col gap-3">
      {isOffline && <OfflineNotice />}

      <button
        type="button"
        onClick={() => setShowPhotos((v) => !v)}
        aria-expanded={showPhotos}
        className={cn("block w-full rounded-[18px]", adminFocus)}
      >
        <AdminImageArea className="h-[124px] w-full flex-col text-[#5C3A00]">
          {values.image ? (
            <img src={values.image} alt="Imagem selecionada" className="absolute inset-0 h-full w-full object-cover" />
          ) : null}
          <span className={cn("relative flex flex-col items-center", values.image && "rounded-[12px] bg-white/85 px-3 py-1.5")}>
            <span className="text-[13px] font-extrabold">{values.image ? "Trocar foto" : "Escolher foto"}</span>
            <span className="text-[11px] font-bold text-[#A16207]">{showPhotos ? "fechar banco" : "ou colar URL"}</span>
          </span>
        </AdminImageArea>
      </button>

      {showPhotos && (
        <div className="flex flex-col gap-3">
          <PhotoBankPicker value={values.image} onSelect={onImage} enabled usedUrls={usedUrls} preferredName={values.name} />
          <AdminField label="Ou cole uma URL manualmente" htmlFor="m-product-image">
            <input
              id="m-product-image"
              value={values.image}
              onChange={(e) => onImage(e.target.value)}
              placeholder="/products/nome.jpg ou https://..."
              className={adminInputClass}
            />
          </AdminField>
        </div>
      )}

      <AdminField label="Nome *" htmlFor="m-product-name">
        <input
          id="m-product-name"
          value={values.name}
          onChange={(e) => onName(e.target.value)}
          placeholder="Ex: Strogonoff de Alcatra"
          className={adminInputClass}
          required
        />
      </AdminField>

      <AdminField label="Descrição / Ingredientes" htmlFor="m-product-description">
        <textarea
          id="m-product-description"
          value={values.description}
          onChange={(e) => onDescription(e.target.value)}
          placeholder="Descreva os ingredientes detalhadamente..."
          rows={3}
          className={cn(adminInputClass, "resize-none")}
        />
      </AdminField>

      <div className="grid grid-cols-2 gap-3">
        <AdminField label="Preço final (R$) *" htmlFor="m-product-price">
          <input
            id="m-product-price"
            type="number"
            step="0.01"
            inputMode="decimal"
            value={values.price}
            onChange={(e) => onPrice(e.target.value)}
            placeholder="28.99"
            className={adminInputClass}
            required
          />
        </AdminField>
        <AdminField label="Categoria *" htmlFor="m-product-category">
          <select
            id="m-product-category"
            value={selectedCategory?.slug ?? categorySlug}
            onChange={(e) => onCategory(e.target.value)}
            className={adminInputClass}
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
            {!selectedCategory && categorySlug && <option value={categorySlug}>{categorySlug}</option>}
          </select>
        </AdminField>
      </div>
      <p className="-mt-1.5 text-[11px] font-medium text-[#9C9188]">Preço real cobrado no carrinho e no pedido</p>

      <div className="flex flex-wrap items-center gap-1.5">
        {selectedCategory && (
          <CategoryIcon
            iconUrl={selectedCategory.icon_url}
            iconType={selectedCategory.icon_type}
            fallbackIcon={selectedCategory.fallback_icon}
            accentColor={selectedCategory.accent_color}
            iconScale={selectedCategory.icon_scale}
            sizeClassName="w-5 h-5"
            iconClassName="w-3.5 h-3.5"
          />
        )}
        <AdminPill tone={allowsAddons ? "green" : "neutral"}>Adicionais: {allowsAddons ? "Ativado" : "Desativado"}</AdminPill>
        <AdminPill tone={allowsNotes ? "green" : "neutral"}>Observações: {allowsNotes ? "Ativado" : "Desativado"}</AdminPill>
        <Link href="/admin/categorias" className={cn("py-2 text-[12px] font-bold text-[#A16207]", adminFocus)}>
          Gerenciar categorias
        </Link>
      </div>

      <AdminSheetBlock>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-extrabold">Promoção</p>
          {Number(values.discountPercentage) > 0 && <AdminPill tone="green">-{values.discountPercentage}%</AdminPill>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <AdminField label="Preço riscado (De)" htmlFor="m-product-original">
            <input
              id="m-product-original"
              type="number"
              step="0.01"
              inputMode="decimal"
              value={values.originalPrice}
              onChange={(e) => onOriginalPrice(e.target.value)}
              placeholder="32.99"
              className={adminInputClass}
            />
          </AdminField>
          <AdminField label="Desconto (%)" htmlFor="m-product-discount">
            <input
              id="m-product-discount"
              type="number"
              step="1"
              min="1"
              max="99"
              inputMode="numeric"
              value={values.discountPercentage}
              onChange={(e) => onDiscount(e.target.value)}
              placeholder="12"
              className={adminInputClass}
            />
          </AdminField>
        </div>
        {pricingWarning && (
          <p role="alert" className="text-[11px] font-semibold text-[#C1440E]">
            {pricingWarning}
          </p>
        )}
        <AdminField label="Tag no topo do card (opcional)" htmlFor="m-product-badge">
          <input
            id="m-product-badge"
            value={values.badgeText}
            onChange={(e) => onBadge(e.target.value)}
            placeholder="Ex: Mais pedido, Promoção, Especial"
            className={adminInputClass}
          />
        </AdminField>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] font-bold">Destaque na Home</p>
            <p className="text-[11px] font-medium text-[#9C9188]">Exibir no carrossel de destaques da página inicial</p>
          </div>
          <AdminSwitch checked={values.isFeatured} onCheckedChange={onFeatured} label="Destaque na Home" />
        </div>
      </AdminSheetBlock>

      {allowsAddons ? (
        <>
          <p className="text-[11px] font-bold text-[#6B6157]">
            Adicionais permitidos ({selectedAdicionais.length} selecionados)
          </p>
          {adicionais.length === 0 && (
            <p className="text-[12px] font-medium text-[#9C9188]">Nenhum adicional cadastrado ainda.</p>
          )}
          {groups.map((group) => {
            const items = adicionais.filter((a) => getAdicionalCategory(a) === group.key)
            if (items.length === 0) return null
            const allSelected = items.every((a) => selectedAdicionais.includes(a.id))
            return (
              <AdminSheetBlock key={group.key} className="gap-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-bold text-[#6B6157]">{group.label}</p>
                  <button
                    type="button"
                    onClick={() => onToggleGroup(group.key)}
                    className={cn("min-h-9 text-[12px] font-bold text-[#A16207]", adminFocus)}
                  >
                    {allSelected ? "Desmarcar todos" : "Marcar todos"}
                  </button>
                </div>
                {items.map((adicional) => {
                  const checked = selectedAdicionais.includes(adicional.id)
                  return (
                    <button
                      key={adicional.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => onToggleAdicional(adicional.id)}
                      className={cn("flex min-h-10 items-center justify-between gap-3 rounded-[8px] text-left text-[13px]", adminFocus)}
                    >
                      <span className={cn("min-w-0 break-words", checked ? "font-bold" : "font-medium text-[#6B6157]")}>
                        {adicional.name}
                      </span>
                      {checked ? <Check aria-hidden className="h-4 w-4 shrink-0" /> : <Minus aria-hidden className="h-4 w-4 shrink-0 text-[#9C9188]" />}
                    </button>
                  )
                })}
              </AdminSheetBlock>
            )
          })}
        </>
      ) : (
        <AdminSheetBlock>
          <p className="text-[13px] font-bold">Adicionais desativados para esta categoria</p>
          <p className="text-[11px] font-medium text-[#6B6157]">
            A categoria &ldquo;{selectedCategory?.name || categorySlug}&rdquo; está configurada para não permitir adicionais.
          </p>
          <Link href="/admin/categorias" className={cn("py-1 text-[12px] font-bold text-[#A16207]", adminFocus)}>
            Configurar categoria
          </Link>
        </AdminSheetBlock>
      )}
    </form>
  )
}

export function AdicionalSheetForm({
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
    <>
      <AdminField label="Nome *" htmlFor="m-adicional-name">
        <input
          id="m-adicional-name"
          value={name}
          onChange={(e) => onName(e.target.value)}
          placeholder="Ex: Bacon Extra Crocante"
          className={adminInputClass}
        />
      </AdminField>
      <AdminField label="Preço (R$) *" htmlFor="m-adicional-price">
        <input
          id="m-adicional-price"
          type="number"
          step="0.01"
          inputMode="decimal"
          value={price}
          onChange={(e) => onPrice(e.target.value)}
          placeholder="0.00"
          className={adminInputClass}
        />
      </AdminField>
      <AdminField label="Categoria *" htmlFor="m-adicional-category">
        <select id="m-adicional-category" value={category} onChange={(e) => onCategory(e.target.value)} className={adminInputClass}>
          {groups.map((group) => (
            <option key={group.key} value={group.key}>
              {group.label}
            </option>
          ))}
        </select>
      </AdminField>
    </>
  )
}
