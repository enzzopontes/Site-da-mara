"use client"

// Galeria de mídia no mobile (< 1024px). Só apresentação: estado e ações ficam em page.tsx.

import { useState, type DragEvent, type ReactNode, type SyntheticEvent } from "react"
import { Check, Copy, ExternalLink, Image as ImageIcon, RefreshCw, Sparkles, Tag, Trash2, Upload } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  AdminButton,
  AdminChips,
  AdminEmptyState,
  AdminErrorBanner,
  AdminHeader,
  AdminHeaderAction,
  AdminIconChip,
  AdminScreen,
  AdminSearchField,
  AdminSkeleton,
  adminFocus,
  glassCardClass,
} from "@/components/admin/admin-kit"
import { AdminSheet, AdminSheetButton } from "@/components/admin/admin-sheet"
import { ADMIN_MORE_HREF } from "@/components/admin/admin-nav"
import type { ImageCategory, UploadedImage } from "@/lib/image-upload-manager"

const PAGE_SIZE = 12

export function ImagensMobileView({
  options,
  filters,
  images,
  totalCount,
  loading,
  loadError,
  onReload,
  search,
  onSearch,
  selected,
  onSelect,
  uploadCategory,
  onUploadCategory,
  uploadBusy,
  uploading,
  uploadProgress,
  uploadError,
  onPickFiles,
  fileInput,
  onDragOver,
  onDrop,
  legacyCount,
  mutationActive,
  onConvert,
  copiedId,
  onCopy,
  onDelete,
  deleteDisabled,
  updatingIds,
  onChangeCategory,
  dimensions,
  onImageLoad,
  previewSrc,
  imageUrl,
  formatLabel,
}: {
  options: ReadonlyArray<{ key: ImageCategory; label: string }>
  filters: { value: "all" | ImageCategory; label: string; count: number }[]
  images: UploadedImage[]
  totalCount: number
  loading: boolean
  loadError: boolean
  onReload: () => void
  search: string
  onSearch: (value: string) => void
  selected: "all" | ImageCategory
  onSelect: (value: "all" | ImageCategory) => void
  uploadCategory: ImageCategory
  onUploadCategory: (value: ImageCategory) => void
  uploadBusy: boolean
  uploading: boolean
  uploadProgress: string | null
  uploadError: string | null
  onPickFiles: () => void
  fileInput: ReactNode
  onDragOver: (e: DragEvent) => void
  onDrop: (e: DragEvent) => void
  legacyCount: number
  mutationActive: boolean
  onConvert: () => void
  copiedId: string | null
  onCopy: (image: UploadedImage) => void
  onDelete: (image: UploadedImage) => void
  deleteDisabled: boolean
  updatingIds: Record<string, boolean>
  onChangeCategory: (image: UploadedImage, category: ImageCategory) => void
  dimensions: Record<string, string>
  onImageLoad: (id: string, e: SyntheticEvent<HTMLImageElement>) => void
  previewSrc: (image: UploadedImage) => string
  imageUrl: (image: UploadedImage) => string
  formatLabel: (image: UploadedImage) => string
}) {
  // Renderiza em lotes para a galeria não travar no celular
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [editing, setEditing] = useState<UploadedImage | null>(null)
  const [draft, setDraft] = useState<ImageCategory>("general")
  const labelOf = (key: ImageCategory) => options.find((o) => o.key === key)?.label ?? "Geral"
  const visible = images.slice(0, limit)
  const iconButton = cn(
    "flex h-11 min-w-0 flex-1 items-center justify-center rounded-[12px] active:bg-[#1F1B16]/5 disabled:opacity-40",
    adminFocus,
  )

  return (
    <AdminScreen
      header={
        <AdminHeader
          variant="inner"
          backHref={ADMIN_MORE_HREF}
          backLabel="Voltar para Mais"
          kicker="Banners e pratos"
          title="Galeria de mídia"
          action={
            <AdminHeaderAction
              icon={RefreshCw}
              label="Atualizar"
              onClick={() => {
                if (!loading && !mutationActive) onReload()
              }}
              className={loading ? "[&_svg]:animate-spin" : undefined}
            />
          }
        />
      }
    >
      <div
        onDragOver={onDragOver}
        onDrop={onDrop}
        className="flex flex-col items-center gap-3 rounded-[22px] border-[1.5px] border-dashed border-[#E3A008]/60 bg-white/64 p-4 text-center"
      >
        <AdminIconChip icon={Upload} size={52} />
        <div>
          <h2 className="text-[16px] font-extrabold">Enviar nova imagem</h2>
          <p className="text-[12px] font-medium text-[#6B6157]">JPG, PNG ou WebP até 5MB por imagem</p>
        </div>
        <AdminChips
          ariaLabel="Categoria de destino do envio"
          options={options.map((o) => ({ value: o.key, label: o.label }))}
          value={uploadCategory}
          onChange={(v) => {
            if (!uploadBusy) onUploadCategory(v)
          }}
          className="justify-center"
        />
        {fileInput}
        <AdminButton onClick={onPickFiles} disabled={uploadBusy} className="w-full">
          {uploading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
          {uploading ? "Enviando..." : "Escolher da galeria"}
        </AdminButton>
        <div role="status" className="w-full break-words text-[12px] font-bold empty:hidden">
          {uploading && <p className="text-[#A16207]">{uploadProgress || "Enviando imagem..."}</p>}
          {!uploading && uploadProgress && !uploadError && <p className="text-[#15803D]">{uploadProgress}</p>}
        </div>
        {uploadError && (
          <p role="alert" className="w-full break-words text-[12px] font-bold text-[#C1440E]">
            {uploadError}
          </p>
        )}
      </div>

      {legacyCount > 0 && (
        <AdminButton variant="ghost" onClick={onConvert} disabled={mutationActive || loading} className="h-auto min-h-11 py-2">
          <Sparkles className="h-4 w-4 shrink-0" />
          Converter JPG/PNG para WebP ({legacyCount})
        </AdminButton>
      )}

      <AdminSearchField
        value={search}
        onChange={(v) => {
          setLimit(PAGE_SIZE)
          onSearch(v)
        }}
        placeholder="Buscar imagem por nome..."
      />
      <AdminChips
        ariaLabel="Filtrar imagens por categoria"
        options={filters}
        value={selected}
        onChange={(v) => {
          setLimit(PAGE_SIZE)
          onSelect(v)
        }}
      />

      {loadError && (
        <AdminErrorBanner title="Não foi possível carregar as imagens" description="Verifique a conexão." onRetry={onReload} />
      )}

      {loading && totalCount === 0 ? (
        <div role="status" aria-label="Carregando galeria" className="grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <AdminSkeleton key={i} className="h-[270px] rounded-[22px]" />
          ))}
        </div>
      ) : images.length === 0 ? (
        !loadError && (
          <AdminEmptyState
            icon={ImageIcon}
            title="Nenhuma imagem encontrada"
            description={search ? "Tente buscar com outro termo." : "Envie sua primeira foto usando a área acima."}
          />
        )
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-3">
            {visible.map((image) => {
              const updating = Boolean(updatingIds[image.id])
              const copied = copiedId === image.id
              return (
                <li key={image.id} className={cn(glassCardClass, "flex min-w-0 flex-col gap-1.5 p-2.5")}>
                  <div className="relative aspect-square overflow-hidden rounded-[16px] bg-gradient-to-br from-[#FFE9B8] to-[#F6BC5C]">
                    <img
                      src={previewSrc(image)}
                      alt={image.name}
                      loading="lazy"
                      decoding="async"
                      onLoad={(e) => onImageLoad(image.id, e)}
                      onError={(e) => {
                        e.currentTarget.src = "/placeholder.svg?height=300&width=300&query=imagem"
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="truncate text-[12px] font-extrabold" title={image.name}>
                    {image.name}
                  </p>
                  <p className="text-[11px] font-medium text-[#6B6157]">
                    {formatLabel(image)} · {new Date(image.uploadedAt).toLocaleDateString("pt-BR")}
                  </p>
                  <p className="min-h-[15px] text-[10px] font-medium text-[#9C9188]">{dimensions[image.id]}</p>
                  <button
                    type="button"
                    disabled={updating || deleteDisabled}
                    onClick={() => {
                      setDraft(image.category)
                      setEditing(image)
                    }}
                    aria-label={`Alterar categoria de ${image.name}`}
                    className={cn(
                      "flex min-h-10 items-center justify-center gap-1.5 rounded-[12px] border border-[#ECE7E0] bg-white/80 px-2 text-[11px] font-bold disabled:opacity-50",
                      adminFocus,
                    )}
                  >
                    {updating ? <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin" /> : <Tag className="h-3.5 w-3.5 shrink-0" />}
                    <span className="truncate">{labelOf(image.category)}</span>
                  </button>
                  <div className="flex items-center">
                    <button type="button" onClick={() => onCopy(image)} aria-label={copied ? "URL copiada" : "Copiar URL"} className={iconButton}>
                      {copied ? <Check className="h-4 w-4 text-[#15803D]" /> : <Copy className="h-4 w-4 text-[#6B6157]" />}
                    </button>
                    <a href={imageUrl(image)} target="_blank" rel="noopener noreferrer" aria-label="Abrir imagem em nova aba" className={iconButton}>
                      <ExternalLink className="h-4 w-4 text-[#6B6157]" />
                    </a>
                    <button type="button" onClick={() => onDelete(image)} disabled={deleteDisabled || updating} aria-label="Excluir imagem" className={iconButton}>
                      <Trash2 className="h-4 w-4 text-[#C1440E]" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
          {images.length > visible.length && (
            <AdminButton variant="ghost" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
              Carregar mais ({images.length - visible.length})
            </AdminButton>
          )}
        </>
      )}

      <AdminSheet
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
        title="Alterar categoria"
        subtitle={editing?.name}
        footer={
          <>
            <AdminSheetButton variant="ghost" onClick={() => setEditing(null)}>
              Cancelar
            </AdminSheetButton>
            <AdminSheetButton
              onClick={() => {
                if (editing) onChangeCategory(editing, draft)
                setEditing(null)
              }}
            >
              Salvar
            </AdminSheetButton>
          </>
        }
      >
        <div role="radiogroup" aria-label="Categoria da imagem" className="flex flex-col gap-2.5">
          {options.map((o) => (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={draft === o.key}
              onClick={() => setDraft(o.key)}
              className={cn(
                "flex min-h-12 items-center gap-2 rounded-[14px] border bg-white/85 px-3.5 text-left text-[13px] font-bold",
                draft === o.key ? "border-[#E3A008]" : "border-[#ECE7E0]",
                adminFocus,
              )}
            >
              {draft === o.key && <Check className="h-4 w-4" />}
              {o.label}
            </button>
          ))}
        </div>
      </AdminSheet>
    </AdminScreen>
  )
}
