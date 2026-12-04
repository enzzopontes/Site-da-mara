"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  Trash2,
  Plus,
  Minus,
  Pencil,
} from "lucide-react"
import { useCart, CartItem } from "@/lib/cart-context"
import { CouponModal } from "@/components/coupons/coupon-modal"
import { CouponStatusCard } from "@/components/coupons/coupon-status-card"

interface StepItensProps {
  items: CartItem[]
  subtotal: number
  deliveryFee: number
  discountAmount: number
  finalTotal: number
  appliedCoupon: any | null
  availableCouponsCount?: number
  couponCode?: string
  couponError?: string
  validandoCupom?: boolean
  deliveryType: "delivery" | "pickup"
  isStoreOpen?: boolean
  recommendedProducts: any[]
  onUpdateQuantity: (id: string, qty: number) => void
  onRemoveItem: (id: string) => void
  onSetCouponCode?: (code: string) => void
  onApplyCoupon?: () => void
  onRemoveCoupon: () => void
  onAddQuickItem: (product: any) => void
  onEditItem?: (item: CartItem, index: number) => void
}

function resolveProductImage(url?: string | null): string {
  if (!url || typeof url !== "string" || !url.trim()) {
    return "/ui/placeholder.jpg"
  }
  const trimmed = url.trim()
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed
  }
  if (trimmed.startsWith("/")) {
    return trimmed
  }
  return `/products/${trimmed}`
}

export function StepItens({
  items,
  subtotal,
  deliveryFee,
  discountAmount,
  finalTotal,
  appliedCoupon,
  availableCouponsCount,
  deliveryType,
  isStoreOpen = true,
  recommendedProducts,
  onUpdateQuantity,
  onRemoveItem,
  onRemoveCoupon,
  onAddQuickItem,
  onEditItem,
}: StepItensProps) {
  const router = useRouter()
  const { activeTrackCoupon } = useCart()
  // Cupom exibido: o do checkout (local) ou o da sacola (aplicado/pendente).
  const displayCoupon = appliedCoupon ?? activeTrackCoupon
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false)

  // Filtra produtos recomendados que já estão na sacola
  const cartProductIds = new Set(items.map((i) => i.id.split("-")[0]))
  const filteredRecommendations = recommendedProducts.filter(
    (p) => !cartProductIds.has(String(p.id)) && p.available !== false
  )

  return (
    <div className="space-y-6 pb-28 max-lg:space-y-3.5 max-lg:pb-32">
      {/* 1. Header do Restaurante / Loja */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#ECE7E0] shadow-xs flex items-center justify-between gap-3 max-lg:border-0 max-lg:rounded-[20px] max-lg:shadow-b-card max-lg:py-2.5">
        <div className="flex items-center gap-3">
          <div className="relative w-12 h-12 rounded-full overflow-hidden bg-[#F7F5F0] border border-[#ECE7E0] flex-shrink-0 flex items-center justify-center max-lg:w-14 max-lg:h-14 max-lg:rounded-none max-lg:overflow-visible max-lg:bg-transparent max-lg:border-0">
            <img
              src="/brand/logo.png"
              alt="Batata Top"
              className="w-10 h-10 object-contain max-lg:w-14 max-lg:h-14"
            />
          </div>
          <div>
            <h2 className="text-base font-black text-[#1F1B16] leading-tight max-lg:font-b-display max-lg:text-lg max-lg:leading-[23px] max-lg:text-b-ink">
              Batata Top
            </h2>
            <p className="text-xs text-[#6B6157] flex items-center gap-1.5 mt-0.5 max-lg:flex-wrap max-lg:gap-x-1.5 max-lg:gap-y-0.5 max-lg:font-semibold max-lg:text-b-ink-secondary">
              <span>Cardápio Digital Oficial</span>
              <span>•</span>
              {isStoreOpen ? (
                <span className="text-emerald-600 font-bold max-lg:text-b-green max-lg:font-extrabold">Aberto agora</span>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 font-bold">
                  Fechado agora
                </span>
              )}
            </p>
          </div>
        </div>

        <Link
          href="/cardapio"
          className="text-xs font-bold text-[#A16207] hover:underline max-lg:shrink-0 max-lg:min-h-11 max-lg:inline-flex max-lg:items-center max-lg:px-1 max-lg:text-sm max-lg:font-extrabold max-lg:text-b-red"
        >
          Ver loja
        </Link>
      </div>

      {/* 2. Lista de Produtos na Sacola */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#ECE7E0] shadow-xs space-y-4 max-lg:border-0 max-lg:rounded-[20px] max-lg:shadow-b-card max-lg:space-y-1">
        <div className="flex items-center justify-between border-b border-[#ECE7E0] pb-3 max-lg:border-b-0 max-lg:pb-1">
          <h3 className="text-sm font-black text-[#1F1B16] uppercase tracking-wider max-lg:font-b-display max-lg:normal-case max-lg:tracking-[-0.2px] max-lg:text-xl max-lg:leading-[26px] max-lg:text-b-ink">
            Itens no seu pedido ({items.reduce((acc, i) => acc + i.quantity, 0)})
          </h3>
          <span className="text-xs text-[#6B6157] max-lg:font-semibold max-lg:text-b-ink-muted">
            {items.length} {items.length === 1 ? "prato" : "pratos"}
          </span>
        </div>

        <div className="divide-y divide-[#F5F2ED] max-lg:divide-b-border">
          {items.map((item, itemIndex) => {
            const adicionaisTotal = item.adicionais.reduce(
              (acc, a) => acc + a.price * a.quantity,
              0
            )
            const itemUnitTotal = item.price + adicionaisTotal
            const itemTotal = itemUnitTotal * item.quantity

            return (
              <div key={item.id} className="py-4 first:pt-2 last:pb-2 flex gap-3 sm:gap-4 max-lg:py-3.5 max-lg:first:pt-2.5">
                {/* Imagem do prato (80x80px arredondada) */}
                <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-[#F7F5F0] border border-[#ECE7E0] flex-shrink-0 max-lg:w-[68px] max-lg:h-[68px] max-lg:rounded-[14px] max-lg:bg-b-cream-dark max-lg:border-0">
                  <Image
                    src={resolveProductImage(item.image)}
                    alt={item.name}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>

                {/* Dados do produto e adicionais */}
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm sm:text-base font-black text-[#1F1B16] leading-snug line-clamp-2 max-lg:text-[15px] max-lg:leading-5 max-lg:font-extrabold max-lg:text-b-ink">
                        {item.name}
                      </h4>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className="text-sm font-black text-[#1F1B16] max-lg:text-[15px] max-lg:text-b-red">
                          R$ {itemTotal.toFixed(2).replace(".", ",")}
                        </span>
                        {onEditItem && (
                          <button
                            type="button"
                            onClick={() => onEditItem(item, itemIndex)}
                            aria-label={`Editar ${item.name}`}
                            className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-[#C1440E] transition-colors cursor-pointer max-lg:w-8 max-lg:h-8 max-lg:inline-flex max-lg:items-center max-lg:justify-center max-lg:rounded-full max-lg:bg-white max-lg:border max-lg:border-(--b-border) max-lg:text-b-ink max-lg:hover:bg-b-cream"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Tag de massa se houver */}
                    {item.pastaType && (
                      <div className="mt-1">
                        <span className="inline-block px-2 py-0.5 bg-amber-50 text-[#C1440E] border border-amber-200 rounded-md text-[10px] font-black uppercase max-lg:bg-[#FFE7A1] max-lg:text-b-ink max-lg:border-0 max-lg:rounded-[8px] max-lg:tracking-[0.4px]">
                          MASSA: {item.pastaType}
                        </span>
                      </div>
                    )}

                    {/* Lista de adicionais com quantidades e valores extras */}
                    {item.adicionais && item.adicionais.length > 0 && (
                      <ul className="mt-1.5 space-y-0.5">
                        {item.adicionais.map((adicional, idx) => (
                          <li
                            key={idx}
                            className="text-xs text-[#6B6157] flex items-center justify-between gap-2 max-lg:text-[13px] max-lg:leading-[17px] max-lg:font-semibold max-lg:text-b-ink-secondary"
                          >
                            <span className="min-w-0">
                              + {adicional.quantity}x {adicional.name}
                            </span>
                            <span className="text-[11px] font-semibold text-[#6B6157] shrink-0 whitespace-nowrap max-lg:text-b-ink-muted">
                              (+R$ {(adicional.price * adicional.quantity).toFixed(2).replace(".", ",")})
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Observações do item */}
                    {item.observacoes && item.observacoes.trim().length > 0 && (
                      <p className="mt-1.5 text-xs text-[#6B6157] italic line-clamp-2 max-lg:leading-4 max-lg:text-b-ink-muted">
                        Obs: {item.observacoes.trim()}
                      </p>
                    )}
                  </div>

                  {/* Controle de Quantidade Inline estilo iFood */}
                  <div className="flex items-center justify-between pt-2 mt-1">
                    <span className="text-xs text-[#6B6157] max-lg:font-semibold max-lg:text-b-ink-muted">
                      Unit: R$ {itemUnitTotal.toFixed(2).replace(".", ",")}
                    </span>

                    <div className="flex items-center gap-2 bg-[#F7F5F0] rounded-xl p-1 border border-[#ECE7E0] max-lg:gap-1.5 max-lg:bg-[#FFF0C2] max-lg:border-0 max-lg:rounded-full">
                      <button
                        onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-[#ECE7E0] hover:bg-red-50 hover:border-red-200 text-[#1F1B16] hover:text-red-600 flex items-center justify-center transition-colors active:scale-95 max-lg:w-8 max-lg:h-8 max-lg:rounded-full max-lg:border-0 max-lg:text-b-ink max-lg:hover:bg-b-cream"
                        aria-label="Diminuir quantidade"
                      >
                        {item.quantity === 1 ? (
                          <Trash2 className="w-3.5 h-3.5 text-red-500 max-lg:text-b-red" />
                        ) : (
                          <Minus className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <span className="w-6 text-center font-black text-xs sm:text-sm text-[#1F1B16] max-lg:w-4 max-lg:text-[15px] max-lg:text-b-ink">
                        {item.quantity}
                      </span>

                      <button
                        onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-[#ECE7E0] hover:bg-amber-50 hover:border-[#E3A008] text-[#1F1B16] hover:text-[#E3A008] flex items-center justify-center transition-colors active:scale-95 max-lg:w-8 max-lg:h-8 max-lg:rounded-full max-lg:border-0 max-lg:bg-b-red max-lg:text-white max-lg:hover:bg-b-red-dark max-lg:hover:text-white"
                        aria-label="Aumentar quantidade"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Botão + Adicionar mais itens */}
        <div className="pt-2">
          <button
            onClick={() => router.push("/cardapio")}
            className="w-full py-3 px-4 rounded-2xl border-2 border-dashed border-[#E3A008] text-[#A16207] hover:bg-amber-50/50 font-bold text-sm flex items-center justify-center gap-2 transition-colors active:scale-[0.99] cursor-pointer max-lg:min-h-12 max-lg:border-0 max-lg:rounded-full max-lg:bg-b-cream max-lg:hover:bg-b-cream-dark max-lg:text-b-red max-lg:font-extrabold"
          >
            <Plus className="w-4 h-4" />
            Adicionar mais itens ao pedido
          </button>
        </div>
      </div>

      {/* 3. Carrossel "Aproveite e peça também" */}
      {filteredRecommendations.length > 0 && (
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#ECE7E0] shadow-xs space-y-3 max-lg:border-0 max-lg:rounded-[20px] max-lg:shadow-b-card">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[#1F1B16] max-lg:font-b-display max-lg:normal-case max-lg:tracking-[-0.2px] max-lg:text-xl max-lg:leading-[26px] max-lg:text-b-ink">
              Aproveite e peça também
            </h3>
            <span className="text-[11px] font-bold text-[#6B6157] max-lg:text-xs max-lg:text-b-ink-muted">Mais pedidos</span>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none snap-x">
            {filteredRecommendations.slice(0, 8).map((product) => (
              <div
                key={product.id}
                className="w-28 sm:w-32 flex-shrink-0 bg-[#F7F5F0] rounded-2xl p-2 border border-[#ECE7E0] flex flex-col justify-between snap-start group max-lg:bg-b-cream max-lg:border-0 max-lg:rounded-[14px]"
              >
                <div className="space-y-1.5">
                  <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-white max-lg:rounded-[8px] max-lg:bg-b-cream-dark">
                    <Image
                      src={resolveProductImage(product.image || product.imagem)}
                      alt={product.name || product.nome}
                      fill
                      sizes="120px"
                      className="object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <button
                      onClick={() => onAddQuickItem(product)}
                      className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-[#E3A008] hover:bg-[#C1440E] text-[#1F1B16] hover:text-white flex items-center justify-center shadow-md active:scale-90 transition-transform cursor-pointer max-lg:w-8 max-lg:h-8 max-lg:bg-b-red max-lg:hover:bg-b-red-dark max-lg:text-white max-lg:shadow-b-card"
                      aria-label={`Adicionar ${product.name || product.nome}`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <span className="text-xs font-black text-[#1F1B16] block max-lg:text-[13px] max-lg:text-b-red">
                    R$ {Number(product.price || product.preco || 0).toFixed(2).replace(".", ",")}
                  </span>

                  <p className="text-[11px] font-bold text-[#6B6157] line-clamp-2 leading-tight max-lg:text-xs max-lg:text-b-ink">
                    {product.name || product.nome}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Cupom: card único (liberado/pendente) ou convite para ver cupons */}
      {displayCoupon ? (
        <CouponStatusCard subtotal={subtotal} coupon={displayCoupon} onRemove={onRemoveCoupon} />
      ) : (
        <div
          onClick={() => router.push("/cupons?from=cart")}
          className="flex items-center justify-between bg-white rounded-2xl p-3 border border-[#ECE7E0] shadow-xs cursor-pointer hover:border-[#E3A008]/50 transition-colors max-lg:border-0 max-lg:rounded-[20px] max-lg:shadow-b-card max-lg:px-4 max-lg:py-2.5"
        >
          <div className="flex items-center gap-3 flex-1 min-w-0 pr-2">
            <div className="relative w-8 h-8 flex-shrink-0 max-lg:w-9 max-lg:h-9">
              <Image
                src="/assets/cuponpretobranco.png"
                alt="Cupom"
                fill
                sizes="32px"
                className="object-contain"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-[#1F1B16] leading-tight max-lg:text-[15px] max-lg:font-extrabold max-lg:text-b-ink">Nenhum cupom aplicado</p>
              <p className="text-xs text-[#6B6157] mt-0.5 max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary">
                {availableCouponsCount != null && availableCouponsCount > 0
                  ? `${availableCouponsCount} ${availableCouponsCount === 1 ? "disponível" : "disponíveis"}`
                  : "Toque para conferir"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIsCouponModalOpen(true)
            }}
            className="text-sm font-bold text-[#A16207] hover:opacity-80 active:scale-95 transition-all px-2 py-1 cursor-pointer flex-shrink-0 max-lg:min-h-11 max-lg:px-1 max-lg:font-extrabold max-lg:text-b-red"
          >
            Ver cupons
          </button>
        </div>
      )}

      {/* 5. Resumo Financeiro */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-[#ECE7E0] shadow-xs space-y-3 max-lg:border-0 max-lg:rounded-[20px] max-lg:shadow-b-card">
        <h3 className="text-sm font-black text-[#1F1B16] uppercase tracking-wider max-lg:font-b-display max-lg:normal-case max-lg:tracking-[-0.2px] max-lg:text-xl max-lg:leading-[26px] max-lg:text-b-ink">
          Resumo dos Valores
        </h3>

        <div className="space-y-2 text-sm max-lg:font-semibold">
          <div className="flex justify-between text-[#6B6157] max-lg:text-b-ink-secondary">
            <span>Subtotal</span>
            <span className="font-bold text-[#1F1B16] max-lg:font-extrabold max-lg:text-b-ink">
              R$ {subtotal.toFixed(2).replace(".", ",")}
            </span>
          </div>

          {discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600 font-medium max-lg:text-b-green">
              <span>Desconto</span>
              <span className="font-bold">- R$ {discountAmount.toFixed(2).replace(".", ",")}</span>
            </div>
          )}

                    <div className="flex justify-between items-center text-[#6B6157] max-lg:text-b-ink-secondary">
            <span>Taxa de entrega</span>
            <span className="font-bold text-[#1F1B16] max-lg:font-extrabold max-lg:text-b-ink">
              {deliveryType === "pickup" ? (
                <span className="text-emerald-700 font-bold max-lg:text-b-green">Grátis (Retirada)</span>
              ) : deliveryFee > 0 ? (
                `R$ ${deliveryFee.toFixed(2).replace(".", ",")}`
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <span className="line-through text-stone-400 text-xs font-normal max-lg:text-b-ink-muted">R$ {(deliveryFee > 0 ? deliveryFee : 3).toFixed(2).replace(".", ",")}</span>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 text-xs max-lg:text-b-green max-lg:bg-[#E3F3E8] max-lg:border-0 max-lg:rounded-full max-lg:font-extrabold">
                    Grátis
                  </span>
                </span>
              )}
            </span>
          </div>

          <div className="pt-2 border-t border-[#F3F0EB] flex justify-between items-baseline max-lg:mt-1 max-lg:pt-3 max-lg:border-(--b-border)">
            <span className="font-black text-base text-[#1F1B16] max-lg:font-b-display max-lg:text-[19px] max-lg:leading-6 max-lg:text-b-ink">Total</span>
            <span className="font-black text-xl text-[#1F1B16] max-lg:text-[19px] max-lg:leading-6 max-lg:text-b-ink">
              R$ {finalTotal.toFixed(2).replace(".", ",")}
            </span>
          </div>
        </div>
      </div>

      <CouponModal
        open={isCouponModalOpen}
        onOpenChange={setIsCouponModalOpen}
      />
    </div>
  )
}
