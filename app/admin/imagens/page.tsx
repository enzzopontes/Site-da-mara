"use client"

import { appToast } from "@/lib/app-toast"

import { useEffect, useState, useRef } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { AdminTableSkeleton } from "@/components/skeletons/admin-skeleton"
import {
  Image as ImageIcon,
  Trash2,
  Copy,
  Check,
  UploadCloud,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  Sparkles,
} from "lucide-react"
import { useAdminHeaderSearch } from "@/components/admin/admin-header-search-context"
import {
  imageUploadManager,
  UploadedImage,
  ImageCategory,
  WebpConversionProgress,
} from "@/lib/image-upload-manager"
import { AdminSkeleton, useAdminIsDesktop } from "@/components/admin/admin-kit"
import { AdminImageArea, AdminSheet, AdminSheetButton } from "@/components/admin/admin-sheet"
import { ImagensMobileView } from "./mobile-view"
import {
  DesktopButton,
  DesktopCard,
  DesktopCardTitle,
  DesktopChips,
  DesktopEmptyState,
  DesktopIconChip,
  DesktopModalButton,
  DesktopModalContent,
  DesktopNotice,
  DesktopPage,
  DesktopPageHeader,
  DesktopPill,
  desktopCardClass,
  desktopFocus,
  useAdminOffline,
} from "@/components/admin/admin-desktop-kit"
import { isAdmin as checkIsAdminRole } from "@/lib/supabase/admin"

const IMAGE_CATEGORY_OPTIONS: ReadonlyArray<{
  key: ImageCategory
  label: string
  badgeColor: string
}> = [
  { key: "product", label: "Produto", badgeColor: "bg-amber-500 text-stone-950" },
  { key: "promo", label: "Banner / Promoção", badgeColor: "bg-orange-700 text-white" },
  { key: "brand", label: "Logo / Identidade", badgeColor: "bg-violet-600 text-white" },
  { key: "general", label: "Geral", badgeColor: "bg-blue-600 text-white" },
]

const CATEGORY_META: Record<ImageCategory, { label: string; badgeColor: string }> = {
  product: { label: "Produto", badgeColor: "bg-amber-500 text-stone-950" },
  promo: { label: "Banner / Promoção", badgeColor: "bg-orange-700 text-white" },
  brand: { label: "Logo / Identidade", badgeColor: "bg-violet-600 text-white" },
  general: { label: "Geral", badgeColor: "bg-blue-600 text-white" },
}

/** Desktop: quantas imagens aparecem por vez na galeria (carrega o resto sob demanda). */
const DESKTOP_PAGE_SIZE = 24

const CATEGORIES: ReadonlyArray<{
  key: "all" | ImageCategory
  label: string
}> = [
  { key: "all", label: "Todas" },
  ...IMAGE_CATEGORY_OPTIONS.map(({ key, label }) => ({ key, label })),
]

const isLegacyImage = (image: UploadedImage): boolean => {
  const mime = (image.mimeType || "").toLowerCase().trim()
  if (mime === "image/webp") return false
  const isLegacyMime =
    mime === "image/jpeg" ||
    mime === "image/jpg" ||
    mime === "image/pjpeg" ||
    mime === "image/png" ||
    mime === "image/x-png"
  const isLegacyExt =
    /\.(jpe?g|png)$/i.test(image.name || "") ||
    /\.(jpe?g|png)$/i.test(image.id || "")
  return isLegacyMime || isLegacyExt
}

const getImageFormat = (
  image: UploadedImage
): { label: string; isWebp: boolean; isLegacy: boolean } => {
  const mime = (image.mimeType || "").toLowerCase().trim()
  if (mime === "image/webp") {
    return { label: "WEBP", isWebp: true, isLegacy: false }
  }
  if (mime === "image/jpeg" || mime === "image/jpg" || mime === "image/pjpeg") {
    return { label: "JPG", isWebp: false, isLegacy: true }
  }
  if (mime === "image/png" || mime === "image/x-png") {
    return { label: "PNG", isWebp: false, isLegacy: true }
  }
  if (mime === "image/gif") {
    return { label: "GIF", isWebp: false, isLegacy: false }
  }

  const extMatch = (image.name || image.id || "").match(/\.([a-z0-9]+)$/i)
  const ext = extMatch?.[1]?.toLowerCase()
  if (ext === "webp") return { label: "WEBP", isWebp: true, isLegacy: false }
  if (ext === "jpg" || ext === "jpeg") return { label: "JPG", isWebp: false, isLegacy: true }
  if (ext === "png") return { label: "PNG", isWebp: false, isLegacy: true }
  if (ext === "gif") return { label: "GIF", isWebp: false, isLegacy: false }

  const fallback = mime.startsWith("image/") ? mime.replace("image/", "").toUpperCase() : "IMG"
  return { label: fallback, isWebp: false, isLegacy: false }
}

export default function AdminImagensPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [isAdmin, setIsAdmin] = useState(false)
  const [images, setImages] = useState<UploadedImage[]>([])
  const [loadingImages, setLoadingImages] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<"all" | ImageCategory>("all")
  const [uploadCategory, setUploadCategory] = useState<ImageCategory>("product")
  const isDesktop = useAdminIsDesktop()
  const offline = useAdminOffline()
  const [loadError, setLoadError] = useState(false)
  const { query: searchQuery, setQuery: setSearchQuery } = useAdminHeaderSearch({
    placeholder: "Buscar imagem por nome...",
    ariaLabel: "Buscar imagem por nome",
  })
  const [copiedId, setCopiedId] = useState<string | null>(null)
  // Desktop: galeria paginada no cliente; volta ao início quando o filtro ou a busca mudam
  const [visibleCount, setVisibleCount] = useState(DESKTOP_PAGE_SIZE)
  const [pageKey, setPageKey] = useState(`${selectedCategory}|${searchQuery}`)
  if (pageKey !== `${selectedCategory}|${searchQuery}`) {
    setPageKey(`${selectedCategory}|${searchQuery}`)
    setVisibleCount(DESKTOP_PAGE_SIZE)
  }
  const [dimensions, setDimensions] = useState<Record<string, string>>({})
  const [updatingCategoryIds, setUpdatingCategoryIds] = useState<Record<string, boolean>>({})

  // Batch WebP conversion modal state
  const [showConvertModal, setShowConvertModal] = useState(false)
  const [isConvertingWebp, setIsConvertingWebp] = useState(false)
  const [conversionProgress, setConversionProgress] = useState<WebpConversionProgress | null>(null)
  
  // Upload state
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Deletion modal state
  const [imageToDelete, setImageToDelete] = useState<UploadedImage | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const uploadProgressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const legacyCount = images.filter(isLegacyImage).length
  const hasUpdatingCategory = Object.keys(updatingCategoryIds).length > 0
  const isAnyMutationActive = uploading || isDeleting || isConvertingWebp || hasUpdatingCategory
  const isUploadBusy = uploading || isConvertingWebp || isDeleting

  useEffect(() => {
    return () => {
      if (uploadProgressTimerRef.current) clearTimeout(uploadProgressTimerRef.current)
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/login")
      } else {
        let active = true
        checkIsAdminRole(user.id)
          .then((allowed) => {
            if (!active) return
            if (allowed) {
              setIsAdmin(true)
              loadImages()
            } else {
              appToast.error("Acesso negado", "Você não tem permissão para acessar esta página.")
              router.push("/")
            }
          })
          .catch(() => {
            if (active) router.push("/")
          })
        return () => {
          active = false
        }
      }
    }
  }, [user, loading, router])

  const loadImages = async () => {
    try {
      setLoadingImages(true)
      setLoadError(false)
      const allImages = await imageUploadManager.getAllImages()


      

      setImages(allImages)
    } catch (error) {
      console.error("Erro ao carregar imagens:", error)
      setLoadError(true)
    } finally {
      setLoadingImages(false)
    }
  }

  const handleFileUpload = async (files: FileList | File[] | null) => {
    if (uploading || isConvertingWebp || isDeleting) return
    if (!files) return
    const fileList = Array.from(files)
    if (fileList.length === 0) return

    const validFiles = fileList.filter(file => file.type.startsWith("image/"))
    if (validFiles.length === 0) {
      setUploadError("Nenhum arquivo de imagem válido (JPG, PNG, WebP) foi selecionado.")
      return
    }

    try {
      if (uploadProgressTimerRef.current) {
        clearTimeout(uploadProgressTimerRef.current)
        uploadProgressTimerRef.current = null
      }
      setUploading(true)
      setUploadError(null)

      let successCount = 0
      const errors: string[] = []

      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i]
        const progressText = validFiles.length > 1
          ? `Processando imagem ${i + 1} de ${validFiles.length} (${file.name})...`
          : `Processando ${file.name}...`
        setUploadProgress(progressText)

        if (file.size > 5 * 1024 * 1024) {
          errors.push(`${file.name}: excede 5MB`)
          continue
        }

        try {
          await imageUploadManager.uploadImage(file, uploadCategory)
          successCount++
        } catch (err: any) {
          errors.push(`${file.name}: ${err?.message || "erro ao enviar"}`)
        }
      }

      if (successCount > 0) {
        setSelectedCategory("all")
        await loadImages()
      }

      if (errors.length === 0) {
        setUploadProgress(
          validFiles.length > 1
            ? `${validFiles.length} imagens enviadas com sucesso!`
            : "Upload concluído com sucesso!"
        )
        setUploadError(null)
      } else if (successCount > 0) {
        setUploadProgress(`${successCount} de ${validFiles.length} imagens enviadas com sucesso.`)
        setUploadError(`Erros em ${errors.length} arquivo(s): ${errors.join("; ")}`)
      } else {
        setUploadProgress(null)
        setUploadError(`Falha ao enviar: ${errors.join("; ")}`)
      }

      if (uploadProgressTimerRef.current) {
        clearTimeout(uploadProgressTimerRef.current)
      }
      uploadProgressTimerRef.current = setTimeout(() => {
        setUploadProgress(null)
        uploadProgressTimerRef.current = null
      }, 4000)
    } catch (err) {
      console.error("Erro no upload:", err)
      setUploadProgress(null)
      setUploadError(err instanceof Error ? err.message : "Erro ao enviar imagem.")
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    if (uploading || isConvertingWebp || isDeleting) return
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (uploading || isConvertingWebp || isDeleting) return
    if (e.dataTransfer.files) {
      await handleFileUpload(e.dataTransfer.files)
    }
  }

  const confirmDelete = async () => {
    if (!imageToDelete || isDeleting || isConvertingWebp || uploading) return
    try {
      setIsDeleting(true)
      const success = await imageUploadManager.deleteImage(imageToDelete.id)
      if (success) {
        setImages(prev => prev.filter(img => img.id !== imageToDelete.id))
        setImageToDelete(null)
      } else {
        appToast.error("Erro ao excluir", "Erro ao excluir imagem do servidor.")
      }
    } catch {
      appToast.error("Erro ao deletar", "Erro ao tentar deletar a imagem.")
    } finally {
      setIsDeleting(false)
    }
  }

  const getImageUrl = (img: UploadedImage) => img.url || `/api/images/${img.id}`

  const getImagePreviewSrc = (img: UploadedImage) =>
    img.data
      ? img.data.startsWith("data:")
        ? img.data
        : `data:${img.mimeType || "image/jpeg"};base64,${img.data}`
      : getImageUrl(img)

  const handleCopyUrl = async (image: UploadedImage) => {
    const url = getImageUrl(image)
    const origin = typeof window !== "undefined" ? window.location.origin : ""
    const publicUrl = url.startsWith("http") ? url : `${origin}${url}`
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopiedId(image.id)
      if (copiedTimerRef.current) {
        clearTimeout(copiedTimerRef.current)
      }
      copiedTimerRef.current = setTimeout(() => {
        setCopiedId(null)
        copiedTimerRef.current = null
      }, 2500)
    } catch (error) {
      appToast.error(
        "Erro ao copiar URL",
        error instanceof Error ? error.message : "Não foi possível copiar o link para a área de transferência."
      )
    }
  }

  const handleImageLoad = (id: string, e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget
    setDimensions(prev => ({
      ...prev,
      [id]: `${naturalWidth} × ${naturalHeight}px`,
    }))
  }

  const handleCategoryChange = async (image: UploadedImage, newCategory: ImageCategory) => {
    if (
      newCategory === image.category ||
      updatingCategoryIds[image.id] ||
      isConvertingWebp ||
      isDeleting ||
      uploading
    ) {
      return
    }

    setUpdatingCategoryIds(prev => ({ ...prev, [image.id]: true }))
    try {
      await imageUploadManager.updateImageCategory(image, newCategory)
      setImages(prev =>
        prev.map(img => (img.id === image.id ? { ...img, category: newCategory } : img))
      )
      appToast.success(
        "Categoria atualizada",
        `"${image.name}" movida para ${CATEGORY_META[newCategory].label}.`
      )
    } catch (error) {
      appToast.error(
        "Erro ao atualizar categoria",
        error instanceof Error ? error.message : "Não foi possível reclassificar a imagem."
      )
    } finally {
      setUpdatingCategoryIds(prev => {
        const next = { ...prev }
        delete next[image.id]
        return next
      })
    }
  }

  const handleConvertLegacyImages = async () => {
    if (isAnyMutationActive || legacyCount === 0) return
    try {
      setIsConvertingWebp(true)
      setConversionProgress(null)
      const result = await imageUploadManager.convertLegacyImagesToWebp(progress => {
        setConversionProgress(progress)
      })
      await loadImages()
      setShowConvertModal(false)

      if (result.total === 0) {
        appToast.info("Nenhuma imagem legada", "Todas as imagens já estão em formato WebP.")
      } else if (result.converted === 0 && result.failed > 0) {
        appToast.error(
          "Falha na conversão WebP",
          `Nenhuma imagem pôde ser convertida (${result.failed} erro(s)).`
        )
      } else if (result.failed > 0) {
        appToast.warning(
          "Conversão concluída com avisos",
          `${result.converted} de ${result.total} imagem(ns) convertida(s), ${result.updatedRefs} referência(s) atualizada(s) e ${result.failed} falha(s).`
        )
      } else {
        appToast.success(
          "Conversão WebP concluída",
          `${result.converted} imagem(ns) convertida(s) e ${result.updatedRefs} referência(s) atualizada(s).`
        )
      }
    } catch (error) {
      appToast.error(
        "Erro na conversão WebP",
        error instanceof Error ? error.message : "Não foi possível converter as imagens para WebP."
      )
    } finally {
      setIsConvertingWebp(false)
      setConversionProgress(null)
    }
  }

  const conversionPercent =
    conversionProgress && conversionProgress.total > 0
      ? Math.min(100, Math.round((conversionProgress.current / conversionProgress.total) * 100))
      : 0

  const filteredImages = images.filter(img => {
    const matchesCategory = selectedCategory === "all" ? true : img.category === selectedCategory
    const matchesSearch = searchQuery.trim() === "" ? true : img.name.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesCategory && matchesSearch
  })

  const getCategoryCount = (catKey: "all" | ImageCategory) => {
    if (catKey === "all") return images.length
    return images.filter(img => img.category === catKey).length
  }

  if (loading || !isAdmin) {
    return isDesktop ? (
      <AdminTableSkeleton rows={6} />
    ) : (
      <div role="status" aria-label="Carregando galeria" className="flex flex-col gap-3 px-5 pt-4">
        <AdminSkeleton className="h-12" />
        <AdminSkeleton className="h-[240px] rounded-[22px]" />
        <AdminSkeleton className="h-[260px] rounded-[22px]" />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col text-[#1A1A1A] lg:text-[#1F1B16]">
      {!isDesktop ? (
        <ImagensMobileView
          options={IMAGE_CATEGORY_OPTIONS}
          filters={CATEGORIES.map((c) => ({ value: c.key, label: c.label, count: getCategoryCount(c.key) }))}
          images={filteredImages}
          totalCount={images.length}
          loading={loadingImages}
          loadError={loadError}
          onReload={loadImages}
          search={searchQuery}
          onSearch={setSearchQuery}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
          uploadCategory={uploadCategory}
          onUploadCategory={setUploadCategory}
          uploadBusy={isUploadBusy}
          uploading={uploading}
          uploadProgress={uploadProgress}
          uploadError={uploadError}
          onPickFiles={() => fileInputRef.current?.click()}
          fileInput={
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files)}
              disabled={isUploadBusy}
            />
          }
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          legacyCount={legacyCount}
          mutationActive={isAnyMutationActive}
          onConvert={() => setShowConvertModal(true)}
          copiedId={copiedId}
          onCopy={handleCopyUrl}
          onDelete={setImageToDelete}
          deleteDisabled={isConvertingWebp || isDeleting || uploading}
          updatingIds={updatingCategoryIds}
          onChangeCategory={handleCategoryChange}
          dimensions={dimensions}
          onImageLoad={handleImageLoad}
          previewSrc={getImagePreviewSrc}
          imageUrl={getImageUrl}
          formatLabel={(image) => getImageFormat(image).label}
        />
      ) : (
      <DesktopPage>
        <DesktopPageHeader
          kicker="Cloud storage"
          title="Galeria de Mídia"
          subtitle="Biblioteca centralizada de assets, fotos de cardápio e banners"
          actions={
            <>
              {legacyCount > 0 && (
                <DesktopButton
                  variant="amberSoft"
                  onClick={() => setShowConvertModal(true)}
                  disabled={isAnyMutationActive || legacyCount === 0 || loadingImages}
                >
                  <Sparkles className="h-4 w-4" aria-hidden />
                  Converter JPG/PNG para WebP
                  <span className="rounded-full bg-[#A16207]/14 px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums">{legacyCount}</span>
                </DesktopButton>
              )}
              <DesktopButton variant="ghost" onClick={loadImages} disabled={loadingImages || isAnyMutationActive}>
                <RefreshCw className={`h-4 w-4 text-[#A16207] ${loadingImages ? "animate-spin motion-reduce:animate-none" : ""}`} aria-hidden />
                {loadingImages ? "Atualizando..." : "Atualizar"}
              </DesktopButton>
              <DesktopButton onClick={() => fileInputRef.current?.click()} disabled={isUploadBusy}>
                <UploadCloud className="h-4 w-4" aria-hidden />
                {uploading ? "Enviando..." : "Enviar imagem"}
              </DesktopButton>
            </>
          }
        />

        {offline && (
          <DesktopNotice
            tone="offline"
            title="Você está sem internet"
            description="Envios, exclusões e conversões só funcionam com conexão. A galeria mostrada pode estar desatualizada."
          />
        )}

        {loadError && (
          <DesktopNotice
            tone="error"
            title="Não foi possível carregar a galeria"
            description="Verifique sua conexão e tente novamente."
            onRetry={loadImages}
          />
        )}

        {/* Envio de imagem */}
        <DesktopCard>
          <DesktopCardTitle
            title="Enviar nova imagem"
            subtitle="Selecione a categoria de destino antes de carregar o arquivo"
            aside={
              <div role="radiogroup" aria-label="Categoria de destino do envio" className="flex gap-1 rounded-[16px] bg-[#1F1B16]/[0.06] p-1">
                {IMAGE_CATEGORY_OPTIONS.map((cat) => {
                  const active = uploadCategory === cat.key
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={isUploadBusy}
                      onClick={() => setUploadCategory(cat.key)}
                      className={`h-9 rounded-[12px] px-3.5 text-[12px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        active ? "bg-[#1F1B16] text-white" : "text-[#6B6157] hover:text-[#1F1B16]"
                      } ${desktopFocus}`}
                    >
                      {cat.label}
                    </button>
                  )
                })}
              </div>
            }
          />

          <div
            role="button"
            tabIndex={isUploadBusy ? -1 : 0}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => {
              if (!isUploadBusy) fileInputRef.current?.click()
            }}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !isUploadBusy) {
                e.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            aria-disabled={isUploadBusy}
            aria-label="Selecionar imagens para enviar"
            className={`flex items-center gap-5 rounded-[18px] border-[1.5px] border-dashed px-6 py-6 transition-colors duration-150 ${desktopFocus} ${
              isUploadBusy
                ? "cursor-not-allowed border-[#1F1B16]/12 bg-white/40 opacity-60"
                : isDragging
                ? "cursor-pointer border-[#E3A008] bg-[#E3A008]/10"
                : "cursor-pointer border-[#E3A008]/40 bg-gradient-to-br from-[#FFE9B8]/60 to-[#F6BC5C]/30 hover:border-[#E3A008]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files)}
              disabled={isUploadBusy}
            />
            <span
              aria-hidden
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] ${
                isDragging ? "bg-[#E3A008] text-[#1F1B16]" : "bg-white/85 text-[#A16207] shadow-[0_6px_16px_rgba(122,90,32,0.08)]"
              }`}
            >
              <UploadCloud className="h-7 w-7" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-extrabold text-[#1F1B16]">
                Clique para selecionar uma ou mais imagens ou arraste aqui
              </p>
              <p className="mt-1 text-[12px] font-medium text-[#6B6157]">
                Formatos aceitos: JPG, PNG, WebP (Até 5MB por imagem) · Destino: {CATEGORY_META[uploadCategory].label}
              </p>
            </div>
          </div>

          <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
            {uploading && (
              <p className="flex items-center gap-2 rounded-[14px] border border-[#E3A008]/30 bg-[#E3A008]/10 px-3.5 py-2.5 text-[12px] font-bold text-[#A16207]">
                <RefreshCw className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden />
                <span className="min-w-0 break-words">{uploadProgress || "Enviando imagem..."}</span>
              </p>
            )}
            {uploadProgress && !uploading && !uploadError && (
              <p className="flex items-center gap-2 rounded-[14px] border border-[#15803D]/20 bg-[#15803D]/[0.08] px-3.5 py-2.5 text-[12px] font-bold text-[#15803D]">
                <Check className="h-4 w-4 shrink-0" aria-hidden />
                <span className="min-w-0 break-words">{uploadProgress}</span>
              </p>
            )}
            {uploadError && (
              <p role="alert" className="flex items-center gap-2 rounded-[14px] border border-[#C1440E]/20 bg-[#C1440E]/[0.08] px-3.5 py-2.5 text-[12px] font-bold text-[#C1440E]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
                <span className="min-w-0 break-words">{uploadError}</span>
              </p>
            )}
          </div>
        </DesktopCard>

        {/* Biblioteca */}
        <div className="flex items-center justify-between gap-4">
          <DesktopChips
            ariaLabel="Filtrar por categoria"
            options={CATEGORIES.map((cat) => ({ value: cat.key, label: cat.label, count: getCategoryCount(cat.key) }))}
            value={selectedCategory}
            onChange={setSelectedCategory}
          />
          {!loadingImages && filteredImages.length > 0 && (
            <p className="shrink-0 text-[12px] font-medium text-[#9C9188] tabular-nums">
              Mostrando {Math.min(visibleCount, filteredImages.length)} de {filteredImages.length}
            </p>
          )}
        </div>

        {loadingImages ? (
          <div role="status" aria-label="Carregando galeria de imagens" className="grid grid-cols-3 gap-5 xl:grid-cols-4 2xl:grid-cols-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <AdminSkeleton key={i} className="h-[340px] rounded-[22px]" />
            ))}
          </div>
        ) : filteredImages.length === 0 ? (
          <DesktopEmptyState
            icon={ImageIcon}
            title="Nenhuma imagem encontrada"
            description={searchQuery ? "Tente buscar com outro termo." : "Faça o upload da sua primeira foto usando a área acima."}
            action={
              searchQuery ? (
                <DesktopButton variant="ghost" onClick={() => setSearchQuery("")}>
                  Limpar busca
                </DesktopButton>
              ) : (
                <DesktopButton onClick={() => fileInputRef.current?.click()} disabled={isUploadBusy}>
                  <UploadCloud className="h-4 w-4" aria-hidden />
                  Enviar imagem
                </DesktopButton>
              )
            }
          />
        ) : (
          <>
            <ul className="grid grid-cols-3 gap-5 xl:grid-cols-4 2xl:grid-cols-5">
              {filteredImages.slice(0, visibleCount).map((image) => {
                const isCopied = copiedId === image.id
                const dim = dimensions[image.id]
                const categoryMeta = CATEGORY_META[image.category] ?? CATEGORY_META.general
                const format = getImageFormat(image)
                const isUpdatingCategory = Boolean(updatingCategoryIds[image.id])

                return (
                  <li key={image.id} className={`${desktopCardClass} group flex min-w-0 flex-col overflow-hidden`}>
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-[#FFE9B8] to-[#F6BC5C]">
                      <img
                        src={getImagePreviewSrc(image)}
                        alt={image.name}
                        loading="lazy"
                        decoding="async"
                        onLoad={(e) => handleImageLoad(image.id, e)}
                        onError={(e) => {
                          e.currentTarget.src = "/placeholder.svg?height=300&width=300&query=imagem"
                        }}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                      />
                      <span className={`pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full px-2.5 py-[5px] text-[10px] font-extrabold uppercase shadow-sm ${categoryMeta.badgeColor}`}>
                        {categoryMeta.label}
                      </span>
                      {dim && (
                        <span className="pointer-events-none absolute bottom-3 right-3 whitespace-nowrap rounded-full bg-[#1F1B16]/75 px-2.5 py-[5px] text-[10px] font-bold text-white tabular-nums">
                          {dim}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-extrabold text-[#1F1B16]" title={image.name}>
                          {image.name}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="text-[12px] font-medium text-[#6B6157] tabular-nums">
                            {new Date(image.uploadedAt).toLocaleDateString("pt-BR")}
                          </span>
                          <DesktopPill tone={format.isWebp ? "green" : format.isLegacy ? "amber" : "neutral"}>{format.label}</DesktopPill>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Categoria de ${image.name}`}
                          value={image.category}
                          disabled={isUpdatingCategory || isConvertingWebp || isDeleting || uploading}
                          onChange={(e) => handleCategoryChange(image, e.target.value as ImageCategory)}
                          className="h-10 w-full min-w-0 rounded-[12px] border border-[#ECE7E0] bg-white/85 pl-3 pr-7 text-[12px] font-semibold text-[#1F1B16] focus:border-[#E3A008] focus:outline-none focus:ring-2 focus:ring-[#E3A008]/30 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {IMAGE_CATEGORY_OPTIONS.map((opt) => (
                            <option key={opt.key} value={opt.key}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        {isUpdatingCategory && (
                          <RefreshCw aria-label="Atualizando categoria" className="h-4 w-4 shrink-0 animate-spin text-[#A16207] motion-reduce:animate-none" />
                        )}
                      </div>

                      <div className="mt-auto flex items-center gap-2 border-t border-[#ECE7E0] pt-3">
                        <button
                          type="button"
                          onClick={() => handleCopyUrl(image)}
                          aria-label={isCopied ? "URL copiada" : "Copiar URL"}
                          className={`inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[12px] border text-[12px] font-bold transition-colors ${desktopFocus} ${
                            isCopied
                              ? "border-[#15803D]/25 bg-[#15803D]/10 text-[#15803D]"
                              : "border-[#ECE7E0] bg-white/85 text-[#1F1B16] hover:bg-white"
                          }`}
                        >
                          {isCopied ? <Check className="h-4 w-4 shrink-0" aria-hidden /> : <Copy className="h-4 w-4 shrink-0 text-[#A16207]" aria-hidden />}
                          <span className="truncate">{isCopied ? "Copiado!" : "Copiar URL"}</span>
                        </button>
                        <a
                          href={getImageUrl(image)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Abrir imagem em nova aba"
                          title="Abrir em nova aba"
                          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#ECE7E0] bg-white/85 text-[#6B6157] transition-colors hover:bg-white hover:text-[#1F1B16] ${desktopFocus}`}
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden />
                        </a>
                        <button
                          type="button"
                          aria-label="Excluir imagem"
                          title="Excluir imagem"
                          onClick={() => setImageToDelete(image)}
                          disabled={isConvertingWebp || isUpdatingCategory || isDeleting || uploading}
                          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#ECE7E0] bg-white/85 text-[#C1440E] transition-colors hover:bg-[#C1440E]/10 disabled:pointer-events-none disabled:opacity-50 ${desktopFocus}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>

            {filteredImages.length > visibleCount && (
              <div className="flex justify-center">
                <DesktopButton variant="ghost" onClick={() => setVisibleCount((n) => n + DESKTOP_PAGE_SIZE)}>
                  Carregar mais ({filteredImages.length - visibleCount} restantes)
                </DesktopButton>
              </div>
            )}
          </>
        )}
      </DesktopPage>
      )}

      {/* Deletion Confirmation Modal */}
      <AdminSheet
        open={Boolean(imageToDelete)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setImageToDelete(null)
        }}
        title="Excluir imagem?"
        subtitle="Esta ação não pode ser desfeita. A imagem deixará de carregar em qualquer produto ou banner vinculado."
        preventOutsideClose={isDeleting}
        footer={
          <>
            <AdminSheetButton variant="ghost" onClick={() => setImageToDelete(null)} disabled={isDeleting}>
              Cancelar
            </AdminSheetButton>
            <AdminSheetButton variant="danger" onClick={confirmDelete} disabled={isDeleting || isConvertingWebp || uploading}>
              {isDeleting ? "Excluindo..." : "Excluir"}
            </AdminSheetButton>
          </>
        }
        desktop={
          <DesktopModalContent
            width={560}
            title="Excluir imagem permanentemente?"
            subtitle="Esta ação não pode ser desfeita. A imagem deixará de carregar em qualquer produto ou banner vinculado."
            preventOutsideClose={isDeleting}
            footer={
              <>
                <DesktopModalButton variant="ghost" onClick={() => setImageToDelete(null)} disabled={isDeleting}>
                  Cancelar
                </DesktopModalButton>
                <DesktopModalButton variant="danger" onClick={confirmDelete} disabled={isDeleting || isConvertingWebp || uploading}>
                  {isDeleting ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
                      Excluindo...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4" aria-hidden />
                      Excluir Imagem
                    </>
                  )}
                </DesktopModalButton>
              </>
            }
          >
            {imageToDelete && (
              <div className="flex items-center gap-4 rounded-[18px] border border-[#ECE7E0] bg-white/75 p-3.5">
                <img
                  src={getImagePreviewSrc(imageToDelete)}
                  alt={imageToDelete.name}
                  className="h-16 w-16 shrink-0 rounded-[14px] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-extrabold text-[#1F1B16]">{imageToDelete.name}</p>
                  <p className="mt-0.5 text-[12px] font-medium text-[#6B6157]">
                    Categoria: {CATEGORY_META[imageToDelete.category]?.label ?? "Geral"}
                  </p>
                </div>
                <DesktopIconChip icon={AlertTriangle} tone="red" size={40} />
              </div>
            )}
          </DesktopModalContent>
        }
      >
        {imageToDelete && (
          <AdminImageArea className="shrink-0 flex-col gap-2 p-4 text-center">
            <img src={getImagePreviewSrc(imageToDelete)} alt={imageToDelete.name} className="h-24 w-24 rounded-[14px] object-cover" />
            <p className="max-w-full break-all text-[13px] font-extrabold">{imageToDelete.name}</p>
            <p className="text-[12px] font-semibold text-[#6B6157]">
              Categoria: {CATEGORY_META[imageToDelete.category]?.label ?? "Geral"}
            </p>
          </AdminImageArea>
        )}
      </AdminSheet>

      {/* Batch WebP Conversion Confirmation Modal */}
      <AdminSheet
        open={showConvertModal}
        onOpenChange={(open) => {
          if (!open && !isConvertingWebp) setShowConvertModal(false)
        }}
        title="Converter para WebP?"
        subtitle={`${legacyCount} ${legacyCount === 1 ? "imagem JPG/PNG será convertida" : "imagens JPG/PNG serão convertidas"} preservando a transparência. As referências no banco são atualizadas antes de remover os arquivos antigos.`}
        preventOutsideClose={isConvertingWebp}
        footer={
          <>
            <AdminSheetButton variant="ghost" onClick={() => setShowConvertModal(false)} disabled={isConvertingWebp}>
              Cancelar
            </AdminSheetButton>
            <AdminSheetButton onClick={handleConvertLegacyImages} disabled={isAnyMutationActive || legacyCount === 0}>
              {isConvertingWebp ? "Convertendo..." : "Iniciar conversão"}
            </AdminSheetButton>
          </>
        }
        desktop={
          <DesktopModalContent
            width={600}
            title="Converter JPG/PNG para WebP?"
            subtitle={`${legacyCount} ${legacyCount === 1 ? "imagem JPG/PNG será convertida" : "imagens JPG/PNG serão convertidas"} para WebP preservando a transparência. Todas as referências de URL no banco de dados serão atualizadas antes de remover os arquivos antigos.`}
            preventOutsideClose={isConvertingWebp}
            footer={
              <>
                <DesktopModalButton variant="ghost" onClick={() => setShowConvertModal(false)} disabled={isConvertingWebp}>
                  Cancelar
                </DesktopModalButton>
                <DesktopModalButton onClick={handleConvertLegacyImages} disabled={isAnyMutationActive || legacyCount === 0}>
                  {isConvertingWebp ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
                      Convertendo...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" aria-hidden />
                      Iniciar Conversão
                    </>
                  )}
                </DesktopModalButton>
              </>
            }
          >
            {isConvertingWebp ? (
              <div role="status" className="flex flex-col gap-2.5 rounded-[18px] border border-[#ECE7E0] bg-white/75 p-4">
                <div className="flex items-center justify-between gap-3 text-[13px] font-bold text-[#1F1B16]">
                  <span className="min-w-0 truncate">
                    {conversionProgress
                      ? `Convertendo ${conversionProgress.current} de ${conversionProgress.total} — ${conversionProgress.currentName}`
                      : `Preparando conversão de ${legacyCount} imagem(ns)...`}
                  </span>
                  <span className="shrink-0 text-[#A16207] tabular-nums">{conversionPercent}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1F1B16]/[0.08]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F5B31B] to-[#E0850C] transition-[width] duration-300 motion-reduce:transition-none"
                    style={{ width: `${conversionPercent}%` }}
                  />
                </div>
                {conversionProgress && (
                  <p className="text-[12px] font-medium text-[#6B6157] tabular-nums">
                    Convertidas: {conversionProgress.converted}
                    {conversionProgress.failed > 0 ? ` • Falhas: ${conversionProgress.failed}` : ""}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-[18px] border border-[#E3A008]/30 bg-[#E3A008]/10 p-4">
                <DesktopIconChip icon={Sparkles} tone="amber" size={40} />
                <p className="text-[13px] font-semibold text-[#1F1B16]">
                  Não feche esta janela durante a conversão. Você pode continuar usando o painel depois.
                </p>
              </div>
            )}
          </DesktopModalContent>
        }
      >
        {isConvertingWebp && (
          <div role="status" className="flex flex-col gap-2 rounded-[18px] border border-[#ECE7E0] bg-white/75 p-3.5">
            <p className="break-words text-[12px] font-bold">
              {conversionProgress
                ? `Convertendo ${conversionProgress.current} de ${conversionProgress.total}: ${conversionProgress.currentName}`
                : `Preparando conversão de ${legacyCount} imagem(ns)...`}{" "}
              ({conversionPercent}%)
            </p>
            <div className="h-2.5 overflow-hidden rounded-full bg-[#1F1B16]/10">
              <div className="h-full bg-[#E3A008] transition-all" style={{ width: `${conversionPercent}%` }} />
            </div>
            {conversionProgress && (
              <p className="text-[11px] font-medium text-[#6B6157]">
                Convertidas: {conversionProgress.converted}
                {conversionProgress.failed > 0 ? ` • Falhas: ${conversionProgress.failed}` : ""}
              </p>
            )}
          </div>
        )}
      </AdminSheet>
    </div>
  )
}
