"use client"

import { appToast } from "@/lib/app-toast"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { bannersManager, isSafeImageUrl, type HomeBannerItem } from "@/lib/banners-manager"
import { couponsManager, type Coupon } from "@/lib/cupons-manager"
import { imageUploadManager, type UploadedImage } from "@/lib/image-upload-manager"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"
import {
  DesktopButton,
  DesktopCard,
  DesktopCardTitle,
  DesktopEmptyState,
  DesktopModalButton,
  DesktopModalContent,
  DesktopNotice,
  DesktopPill,
  desktopButtonClass,
  desktopFocus,
} from "@/components/admin/admin-desktop-kit"
import {
  DesktopConfirmModal,
  DesktopModalSectionLabel,
  DesktopSwitchRow,
} from "@/components/admin/marketing-desktop-kit"
import { Plus, Trash2, Edit2, Image as ImageIcon, Tag, ArrowUpDown, Sparkles, Upload, CheckCircle2, Link2, X } from "lucide-react"
import {
  AdminButton,
  AdminEmptyState,
  AdminErrorBanner,
  AdminSectionTitle,
  AdminSkeleton,
  AdminSwitch,
  adminFocus,
  useAdminIsDesktop,
} from "@/components/admin/admin-kit"
import {
  AdminField,
  AdminImageArea,
  AdminSegmented,
  AdminSheet,
  AdminSheetButton,
  adminInputClass,
} from "@/components/admin/admin-sheet"
import { AdminConfirmSheet, AdminSwitchRow } from "@/components/admin/marketing-mobile-kit"

/** createSignal: incrementar abre o popup de novo banner (usado pelo "+" do cabeçalho mobile). */
export function AdminHomeBannersSection({ createSignal = 0 }: { createSignal?: number } = {}) {
  const isDesktop = useAdminIsDesktop()
  const handledSignalRef = useRef(createSignal)
  const [loadError, setLoadError] = useState(false)
  const [imageSource, setImageSource] = useState<"upload" | "url" | "saved">("upload")
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [banners, setBanners] = useState<HomeBannerItem[]>([])
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [promoImages, setPromoImages] = useState<UploadedImage[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingBanner, setEditingBanner] = useState<HomeBannerItem | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [showUrlInput, setShowUrlInput] = useState(false)
  const [bannerToDeleteId, setBannerToDeleteId] = useState<string | null>(null)

  const [imageUrl, setImageUrl] = useState("")
  const [title, setTitle] = useState("")
  const [couponId, setCouponId] = useState<string>("")
  const [displayOrder, setDisplayOrder] = useState<number>(0)
  const [isActive, setIsActive] = useState<boolean>(true)

  const loadData = async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const [bannersList, couponsList, imagesList] = await Promise.all([
        bannersManager.getAllBanners().catch(() => {
          setLoadError(true)
          return []
        }),
        couponsManager.getCoupons().catch(() => []),
        imageUploadManager.getAllImages().catch(() => []),
      ])
      // Prioriza banners e ordena os mais recentes
      const sortedImages = (imagesList || []).sort((a, b) => {
        const aIsBanner = a.name.toLowerCase().includes("banner") ? 1 : 0
        const bIsBanner = b.name.toLowerCase().includes("banner") ? 1 : 0
        return bIsBanner - aIsBanner
      })
      setBanners(bannersList)
      setCoupons(couponsList.filter((c) => c.isActive))
      setPromoImages(sortedImages)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleOpenCreate = () => {
    setEditingBanner(null)
    setImageUrl("")
    setTitle("")
    setCouponId("")
    setDisplayOrder(banners.length > 0 ? banners[0].display_order + 1 : 0)
    setIsActive(true)
    setShowUrlInput(false)
    setImageSource("upload")
    setModalOpen(true)
  }

  useEffect(() => {
    if (createSignal === handledSignalRef.current) return
    handledSignalRef.current = createSignal
    handleOpenCreate()
  }, [createSignal])

  const handleOpenEdit = (b: HomeBannerItem) => {
    setEditingBanner(b)
    setImageUrl(b.image_url)
    setTitle(b.title || "")
    setCouponId(b.coupon_id || "")
    setDisplayOrder(b.display_order)
    setIsActive(b.is_active)
    setShowUrlInput(false)
    setImageSource("upload")
    setModalOpen(true)
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const supabase = getSupabaseBrowserClient()
      const ext = file.name.split(".").pop() || "jpg"
      const fileName = `home-banner-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${ext}`

      const { error: storageErr } = await supabase.storage
        .from("coupon-banners")
        .upload(fileName, file, {
          contentType: file.type || "image/jpeg",
          upsert: true,
        })

      if (!storageErr) {
        const { data: pubData } = supabase.storage
          .from("coupon-banners")
          .getPublicUrl(fileName)
        if (pubData?.publicUrl) {
          setImageUrl(pubData.publicUrl)
          return
        }
      }

      const { imageUploadManager } = await import("@/lib/image-upload-manager")
      const uploaded = await imageUploadManager.uploadImage(file, "promo")
      setImageUrl(uploaded.url)
    } catch (err: any) {
      appToast.error("Imagem inválida", err?.message || "Não foi possível carregar a imagem selecionada.")
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanUrl = imageUrl.trim()
    if (!cleanUrl) {
      appToast.warning("Campo obrigatório", "A URL ou imagem do banner é obrigatória.")
      return
    }

    if (!isSafeImageUrl(cleanUrl)) {
      appToast.warning("URL inválida", "Utilize URLs iniciando com https://, http://, / ou data:image/.")
      return
    }

    setSaving(true)
    try {
      const payload = {
        image_url: cleanUrl,
        title: title.trim() || null,
        coupon_id: couponId ? couponId : null,
        display_order: Number(displayOrder) || 0,
        is_active: isActive,
      }

      if (editingBanner) {
        await bannersManager.updateBanner(editingBanner.id, payload)
      } else {
        await bannersManager.createBanner(payload)
      }

      setModalOpen(false)
      await loadData()
    } catch (err: any) {
      appToast.error("Erro ao salvar banner", err.message || "Falha ao salvar banner.")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    setBannerToDeleteId(null)
    try {
      await bannersManager.deleteBanner(id)
      await loadData()
    } catch (err: any) {
      appToast.error("Erro ao excluir", err.message || "Falha ao excluir banner.")
    }
  }

  const handleToggleStatus = async (b: HomeBannerItem) => {
    try {
      await bannersManager.updateBanner(b.id, { is_active: !b.is_active })
      setBanners((prev) =>
        prev.map((item) => (item.id === b.id ? { ...item, is_active: !item.is_active } : item))
      )
    } catch {
      appToast.error("Erro de status", "Erro ao alterar status do banner.")
    }
  }

  const mobileList = (
    <section className="flex flex-col gap-3">
      <AdminSectionTitle title="Banners da Home" actionLabel="Novo banner" onAction={handleOpenCreate} />
      {loadError && <AdminErrorBanner title="Não foi possível carregar os banners" onRetry={loadData} />}
      {loading ? (
        <AdminSkeleton className="h-[140px] rounded-[28px]" />
      ) : banners.length === 0 ? (
        !loadError && (
          <AdminEmptyState
            icon={ImageIcon}
            title="Nenhum banner cadastrado"
            description="Adicione uma arte 16:9 para o carrossel da Home."
            action={<AdminButton onClick={handleOpenCreate}>Novo banner</AdminButton>}
          />
        )
      ) : (
        banners.map((b) => (
          <article
            key={b.id}
            className="overflow-hidden rounded-[22px] border-[1.5px] border-white/95 bg-white/64 shadow-[0_10px_28px_rgba(122,90,32,0.08)]"
          >
            <div className="relative aspect-[16/9] bg-gradient-to-br from-[#2A2119] to-[#8A3F10]">
              <img
                src={b.image_url}
                alt={b.title || "Banner"}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              {!b.is_active && (
                <span className="absolute right-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-bold uppercase text-white">
                  Inativo
                </span>
              )}
              <div className="absolute inset-x-4 bottom-3 text-white">
                <p className="truncate text-[20px] font-extrabold">{b.title || "Sem título"}</p>
                <p className="truncate text-[12px] font-medium text-[#FFE3D6]">
                  {b.coupon ? `Cupom ${b.coupon.code} · ` : ""}Ordem {b.display_order}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3">
              <AdminSwitch
                checked={b.is_active}
                onCheckedChange={() => handleToggleStatus(b)}
                label={`Banner ${b.title || "sem título"} ativo`}
              />
              <AdminButton variant="ghost" className="ml-auto" onClick={() => handleOpenEdit(b)}>
                <Edit2 className="h-4 w-4" /> Editar
              </AdminButton>
              <AdminButton variant="danger" aria-label="Remover banner" onClick={() => setBannerToDeleteId(b.id)}>
                <Trash2 className="h-4 w-4" />
              </AdminButton>
            </div>
          </article>
        ))
      )}
    </section>
  )

  const bannerToDelete = banners.find((b) => b.id === bannerToDeleteId)

  const mobileForm = (
    <form id="home-banner-mobile-form" onSubmit={handleSave} className="flex flex-col gap-3">
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
      <AdminSegmented
        ariaLabel="Origem da imagem"
        value={imageSource}
        onChange={setImageSource}
        options={[
          { value: "upload", label: "Galeria" },
          { value: "url", label: "URL" },
          { value: "saved", label: "Salvos" },
        ]}
      />
      <AdminImageArea className="aspect-[16/9] w-full">
        {imageUrl ? (
          <img src={imageUrl} alt="Arte selecionada" className="h-full w-full object-cover" />
        ) : (
          <span className="text-[13px] font-extrabold text-[#5A3A00]">Arte 16:9 *</span>
        )}
      </AdminImageArea>
      {imageSource === "upload" && (
        <AdminButton variant="ghost" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
          <Upload className="h-4 w-4" />
          {uploading ? "Subindo..." : imageUrl ? "Trocar imagem" : "Escolher do aparelho"}
        </AdminButton>
      )}
      {imageUrl && (
        <AdminButton variant="danger" onClick={() => setImageUrl("")}>
          <X className="h-4 w-4" /> Remover imagem
        </AdminButton>
      )}
      {imageSource === "url" && (
        <AdminField label="Link da imagem" htmlFor="hb-url">
          <input
            id="hb-url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://..."
            className={adminInputClass}
          />
        </AdminField>
      )}
      {imageSource === "saved" &&
        (loading ? (
          <AdminSkeleton className="h-[72px]" />
        ) : promoImages.length === 0 ? (
          <p className="text-[12px] font-medium text-[#6B6157]">
            Nenhum banner salvo. Use a aba Galeria para enviar uma imagem.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {promoImages.map((img) => {
              const directUrl = `/api/images/${img.id}`
              const dataUrl = img.data ? `data:${img.mimeType};base64,${img.data}` : directUrl
              const isSelected = imageUrl === directUrl || imageUrl === dataUrl || imageUrl.includes(img.id)
              const friendlyName =
                img.name
                  .replace(/\.[^/.]+$/, "")
                  .replace(/^banner[-_]?\d*[-_]?/i, "")
                  .replace(/[-_]/g, " ")
                  .toUpperCase() || img.name
              return (
                <button
                  key={img.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setImageUrl(directUrl)
                    if (!title) setTitle(friendlyName)
                  }}
                  className={`min-w-0 rounded-[14px] border-2 bg-white p-1.5 text-left ${
                    isSelected ? "border-[#E3A008]" : "border-[#ECE7E0]"
                  } ${adminFocus}`}
                >
                  <span className="mb-1 block truncate text-[10px] font-bold">{friendlyName}</span>
                  <img
                    src={dataUrl}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="aspect-[16/9] w-full rounded-[10px] object-cover"
                  />
                </button>
              )
            })}
          </div>
        ))}
      <AdminField label="Título (opcional)" htmlFor="hb-title">
        <input
          id="hb-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex: Combo do Fim de Semana"
          className={adminInputClass}
        />
      </AdminField>
      <div className="grid grid-cols-2 gap-3">
        <AdminField label="Cupom vinculado" htmlFor="hb-coupon" hint="Copiado ao clicar">
          <select id="hb-coupon" value={couponId} onChange={(e) => setCouponId(e.target.value)} className={adminInputClass}>
            <option value="">Nenhum</option>
            {coupons.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — ({c.type === "percentage" ? `${c.discount}%` : `R$ ${c.discount}`})
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField label="Ordem" htmlFor="hb-order">
          <input
            id="hb-order"
            type="number"
            inputMode="numeric"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(parseInt(e.target.value, 10) || 0)}
            className={adminInputClass}
          />
        </AdminField>
      </div>
      <AdminSwitchRow label="Ativo na Home" checked={isActive} onCheckedChange={setIsActive} />
    </form>
  )

  return (
    <>
      {!isDesktop ? (
        mobileList
      ) : (
    <DesktopCard className="gap-4">
      <DesktopCardTitle
        title="Banners promocionais da Home (App & Web)"
        subtitle="Sincronizados em tempo real entre o Aplicativo Mobile e o Site."
        aside={
          <DesktopButton onClick={handleOpenCreate}>
            <Plus aria-hidden className="h-4 w-4" /> Novo banner
          </DesktopButton>
        }
      />

      {loadError && (
        <DesktopNotice tone="error" title="Não foi possível carregar os banners" onRetry={loadData} />
      )}

      {loading ? (
        <div role="status" aria-busy="true" aria-label="Carregando banners" className="grid grid-cols-2 gap-4 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <AdminSkeleton key={i} className="h-[232px] rounded-[18px]" />
          ))}
        </div>
      ) : banners.length === 0 ? (
        !loadError && (
          <DesktopEmptyState
            icon={ImageIcon}
            title="Nenhum banner cadastrado"
            description='Clique em "Novo banner" para adicionar uma arte 16:9 ao carrossel da Home.'
            action={<DesktopButton onClick={handleOpenCreate}>Novo banner</DesktopButton>}
          />
        )
      ) : (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
          {banners.map((b) => (
            <article
              key={b.id}
              className="flex min-w-0 flex-col overflow-hidden rounded-[18px] border border-[#ECE7E0] bg-white/80"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-[#2A2119] to-[#8A3F10]">
                <img
                  src={b.image_url}
                  alt={b.title || "Banner"}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                {!b.is_active && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-[12px] font-extrabold uppercase tracking-wider text-white">
                    Inativo
                  </div>
                )}
                {b.coupon && (
                  <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-bold text-white">
                    <Tag aria-hidden className="h-3 w-3 text-[#FFC53D]" />
                    Cupom: {b.coupon.code}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 border-t border-[#ECE7E0] p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-extrabold text-[#1F1B16]">{b.title || "Sem título"}</p>
                  <p className="flex items-center gap-1 text-[11px] font-medium text-[#9C9188]">
                    <ArrowUpDown aria-hidden className="h-3 w-3" /> Ordem: {b.display_order}
                  </p>
                </div>
                <AdminSwitch
                  checked={b.is_active}
                  onCheckedChange={() => handleToggleStatus(b)}
                  label={`Banner ${b.title || "sem título"} ativo`}
                />
                <DesktopButton
                  variant="ghost"
                  icon
                  aria-label={`Editar banner ${b.title || "sem título"}`}
                  title="Editar banner"
                  onClick={() => handleOpenEdit(b)}
                >
                  <Edit2 aria-hidden className="h-4 w-4" />
                </DesktopButton>
                <DesktopButton
                  variant="danger"
                  icon
                  aria-label={`Remover banner ${b.title || "sem título"}`}
                  title="Remover banner"
                  onClick={() => setBannerToDeleteId(b.id)}
                >
                  <Trash2 aria-hidden className="h-4 w-4" />
                </DesktopButton>
              </div>
            </article>
          ))}
        </div>
      )}
    </DesktopCard>
      )}

        <AdminSheet
          open={modalOpen}
          onOpenChange={setModalOpen}
          preventOutsideClose
          title={editingBanner ? "Editar banner" : "Novo banner"}
          subtitle="Home do app e site"
          footer={
            <>
              <AdminSheetButton variant="ghost" onClick={() => setModalOpen(false)}>
                Cancelar
              </AdminSheetButton>
              <AdminSheetButton type="submit" form="home-banner-mobile-form" disabled={saving || uploading}>
                {saving ? "Salvando..." : "Salvar banner"}
              </AdminSheetButton>
            </>
          }
          desktop={
            <DesktopModalContent
              preventOutsideClose
              title={editingBanner ? "Editar banner promocional" : "Novo banner promocional"}
              subtitle="Carrossel da Home do app e do site"
              footer={
                <>
                  <DesktopModalButton variant="ghost" onClick={() => setModalOpen(false)}>
                    Cancelar
                  </DesktopModalButton>
                  <DesktopModalButton type="submit" form="home-banner-desktop-form" disabled={saving || uploading}>
                    {saving ? "Salvando..." : "Salvar banner"}
                  </DesktopModalButton>
                </>
              }
            >
              <form id="home-banner-desktop-form" onSubmit={handleSave} className="grid grid-cols-2 gap-6">
                {/* Coluna esquerda: origem da arte */}
                <div className="flex min-w-0 flex-col gap-3">
                  <DesktopModalSectionLabel>Arte do banner 16:9 (obrigatório)</DesktopModalSectionLabel>
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  <div className="flex gap-2">
                    <DesktopButton
                      variant="ghost"
                      className="min-w-0 flex-1"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload aria-hidden className="h-4 w-4" />
                      {uploading ? "Subindo..." : "Subir do computador"}
                    </DesktopButton>
                    <button
                      type="button"
                      aria-pressed={showUrlInput}
                      onClick={() => setShowUrlInput((v) => !v)}
                      title="Inserir link externo"
                      className={desktopButtonClass("ghost", {
                        className: cn(
                          "min-w-0 px-4",
                          showUrlInput && "border-[#E3A008]/40 bg-[#E3A008]/14 text-[#A16207] hover:bg-[#E3A008]/22",
                        ),
                      })}
                    >
                      <Link2 aria-hidden className="h-4 w-4" /> URL
                    </button>
                  </div>

                  {/* Campo de URL externa (aparece só quando pedido) */}
                  {showUrlInput && (
                    <AdminField label="Link da imagem" htmlFor="hbd-url">
                      <input
                        id="hbd-url"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        placeholder="Cole o link da imagem (ex: https://...)"
                        className={adminInputClass}
                      />
                    </AdminField>
                  )}

                  {/* Banners salvos no Supabase: nome em cima e miniatura embaixo */}
                  <p className="flex items-center gap-1 text-[11px] font-bold text-[#6B6157]">
                    <Sparkles aria-hidden className="h-3 w-3 text-[#E3A008]" />
                    Banners no Supabase (clique para escolher)
                  </p>
                  {loading ? (
                    <div role="status" aria-label="Carregando banners salvos" className="grid grid-cols-3 gap-2">
                      {[0, 1, 2].map((i) => (
                        <AdminSkeleton key={i} className="aspect-[16/12] rounded-[12px]" />
                      ))}
                    </div>
                  ) : promoImages.length > 0 ? (
                    <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto rounded-[14px] border border-[#ECE7E0] bg-white/60 p-2">
                      {promoImages.map((img) => {
                        const directUrl = `/api/images/${img.id}`
                        const dataUrl = img.data ? `data:${img.mimeType};base64,${img.data}` : directUrl
                        const isSelected = imageUrl === directUrl || imageUrl === dataUrl || imageUrl.includes(img.id)
                        const friendlyName =
                          img.name
                            .replace(/\.[^/.]+$/, "")
                            .replace(/^banner[-_]?\d*[-_]?/i, "")
                            .replace(/[-_]/g, " ")
                            .toUpperCase() || img.name
                        return (
                          <button
                            key={img.id}
                            type="button"
                            aria-pressed={isSelected}
                            title={img.name}
                            onClick={() => {
                              setImageUrl(directUrl)
                              if (!title) setTitle(friendlyName)
                            }}
                            className={cn(
                              "group flex min-w-0 flex-col rounded-[12px] border-2 bg-white p-1.5 text-left transition-colors",
                              isSelected ? "border-[#E3A008]" : "border-[#ECE7E0] hover:border-[#E3A008]/50",
                              desktopFocus,
                            )}
                          >
                            <span className="mb-1 flex items-center justify-between gap-1 px-0.5">
                              <span
                                className={cn(
                                  "block truncate text-[10px] font-bold",
                                  isSelected ? "text-[#A16207]" : "text-[#1F1B16]",
                                )}
                              >
                                {friendlyName}
                              </span>
                              {isSelected && <CheckCircle2 aria-hidden className="h-3 w-3 shrink-0 text-[#E3A008]" />}
                            </span>
                            <span className="block aspect-[16/9] w-full overflow-hidden rounded-[8px] bg-[#1F1B16]/5">
                              <img
                                src={dataUrl}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
                              />
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="rounded-[14px] border border-dashed border-[#1F1B16]/12 p-3 text-center text-[12px] font-medium text-[#6B6157]">
                      Nenhum banner encontrado no Supabase. Clique em &quot;Subir do computador&quot;.
                    </p>
                  )}
                </div>

                {/* Coluna direita: prévia e dados */}
                <div className="flex min-w-0 flex-col gap-3">
                  <DesktopModalSectionLabel
                    aside={
                      imageUrl ? (
                        <button
                          type="button"
                          onClick={() => setImageUrl("")}
                          className={cn(
                            "inline-flex h-8 items-center gap-1 rounded-[10px] px-2.5 text-[12px] font-bold text-[#C1440E] hover:bg-[#C1440E]/10",
                            desktopFocus,
                          )}
                        >
                          <X aria-hidden className="h-3.5 w-3.5" /> Trocar
                        </button>
                      ) : undefined
                    }
                  >
                    Imagem selecionada
                  </DesktopModalSectionLabel>
                  <AdminImageArea className="aspect-[16/9] w-full">
                    {imageUrl ? (
                      <img src={imageUrl} alt="Arte selecionada" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex flex-col items-center gap-1 text-[13px] font-extrabold text-[#5A3A00]">
                        <ImageIcon aria-hidden className="h-6 w-6" />
                        Arte 16:9 *
                      </span>
                    )}
                    {imageUrl && (
                      <span className="absolute left-2.5 top-2.5">
                        <DesktopPill tone="green" className="bg-white/90">
                          <CheckCircle2 aria-hidden className="h-3 w-3" /> Imagem selecionada
                        </DesktopPill>
                      </span>
                    )}
                  </AdminImageArea>

                  <AdminField label="Título do banner (opcional)" htmlFor="hbd-title">
                    <input
                      id="hbd-title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Ex: Combo do Fim de Semana"
                      className={adminInputClass}
                    />
                  </AdminField>
                  <AdminField label="Cupom vinculado (copiado ao clicar)" htmlFor="hbd-coupon">
                    <select
                      id="hbd-coupon"
                      value={couponId}
                      onChange={(e) => setCouponId(e.target.value)}
                      className={adminInputClass}
                    >
                      <option value="">Nenhum cupom vinculado</option>
                      {coupons.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} — ({c.type === "percentage" ? `${c.discount}%` : `R$ ${c.discount}`})
                        </option>
                      ))}
                    </select>
                  </AdminField>
                  <AdminField label="Ordem de exibição" htmlFor="hbd-order">
                    <input
                      id="hbd-order"
                      type="number"
                      inputMode="numeric"
                      value={displayOrder}
                      onChange={(e) => setDisplayOrder(parseInt(e.target.value, 10) || 0)}
                      className={adminInputClass}
                    />
                  </AdminField>
                  <DesktopSwitchRow
                    label="Ativo na Home"
                    hint="Exibe o banner no carrossel da página inicial"
                    checked={isActive}
                    onCheckedChange={setIsActive}
                  />
                </div>
              </form>
            </DesktopModalContent>
          }
        >
          {mobileForm}
        </AdminSheet>

        {!isDesktop && (
          <AdminConfirmSheet
            open={bannerToDeleteId !== null}
            onClose={() => setBannerToDeleteId(null)}
            title="Remover banner?"
            description="Essa ação não pode ser desfeita."
            confirmLabel="Remover"
            destructive
            onConfirm={() => {
              if (bannerToDeleteId) void handleDelete(bannerToDeleteId)
            }}
          >
            {bannerToDelete && (
              <AdminImageArea className="aspect-[16/9] w-full shrink-0">
                <img src={bannerToDelete.image_url} alt={bannerToDelete.title || "Banner"} className="h-full w-full object-cover" />
              </AdminImageArea>
            )}
          </AdminConfirmSheet>
        )}

        <DesktopConfirmModal
          open={isDesktop && bannerToDeleteId !== null}
          onClose={() => setBannerToDeleteId(null)}
          title="Remover banner?"
          description="Remover este banner? Essa ação não pode ser desfeita."
          confirmLabel="Remover"
          destructive
          onConfirm={() => {
            if (bannerToDeleteId) void handleDelete(bannerToDeleteId)
          }}
        >
          {bannerToDelete && (
            <AdminImageArea className="aspect-[16/9] w-full shrink-0">
              <img src={bannerToDelete.image_url} alt={bannerToDelete.title || "Banner"} className="h-full w-full object-cover" />
            </AdminImageArea>
          )}
        </DesktopConfirmModal>
    </>
  )
}
