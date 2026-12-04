"use client"

import { useState } from "react"
import { X, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { useAuth } from "@/lib/auth-context"
import { appToast } from "@/lib/app-toast"
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
} from "@/components/ui/responsive-modal"

interface FeedbackModalProps {
  orderId: string
  orderNumber: string
  initialRating?: number
  onClose: () => void
  onSuccess?: () => void
}

const POSITIVE_TAGS = [
  "🔥 Quentinha",
  "🥔 Muito bem recheada",
  "🚗 Entrega rápida da Batata Top",
  "📦 Bem embalada",
  "😋 Sabor incrível",
  "❤️ Atendimento nota 10",
]

const NEGATIVE_TAGS = [
  "❄️ Chegou fria",
  "⏳ Demorou para entregar",
  "📦 Embalagem danificada",
  "🧂 Pouco recheio / tempero",
  "❓ Item do pedido errado",
]

export function FeedbackModal({ orderId, orderNumber, initialRating = 0, onClose, onSuccess }: FeedbackModalProps) {
  const { user } = useAuth()
  const [rating, setRating] = useState(initialRating)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [comment, setComment] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSelectRating = (star: number) => {
    const wasPositive = rating >= 4
    const isPositive = star >= 4
    if (rating === 0 || wasPositive !== isPositive) {
      setSelectedTags([])
    }
    setRating(star)
  }

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    )
  }

  const availableTags = rating >= 4 ? POSITIVE_TAGS : NEGATIVE_TAGS

  const handleSubmit = async () => {
    if (rating === 0) {
      appToast.warning("Atenção", "Por favor, selecione uma avaliação de 1 a 5 estrelas")
      return
    }

    setIsSubmitting(true)

    try {
      const supabase = getSupabaseBrowserClient()
      const feedbackData = {
        order_id: orderId,
        user_id: user?.id || null,
        customer_name: user?.user_metadata?.full_name || "Cliente",
        customer_phone: user?.user_metadata?.phone || "",
        rating,
        comment: comment.trim() || null,
        tags: selectedTags,
      }

      const { error } = await supabase
        .from("feedbacks")
        .insert(feedbackData)

      if (error) throw error

      let evaluatedOrders: string[] = []
      try {
        const parsed = JSON.parse(localStorage.getItem("evaluated-orders") || "[]")
        if (Array.isArray(parsed)) evaluatedOrders = parsed
      } catch (parseErr) {
        console.warn("evaluated-orders inválido no localStorage, reiniciando lista:", parseErr)
      }
      if (!evaluatedOrders.includes(orderId)) {
        evaluatedOrders.push(orderId)
        localStorage.setItem("evaluated-orders", JSON.stringify(evaluatedOrders))
      }

      appToast.success("Obrigado pela avaliação!", "Seu feedback nos ajuda a melhorar a cada pedido.")
      if (onSuccess) onSuccess()
      onClose()
    } catch (error: any) {
      console.error("Erro ao enviar feedback:", error)
      appToast.error("Erro ao enviar avaliação", error.message || "Tente novamente mais tarde.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <ResponsiveModal open={true} onOpenChange={(open) => { if (!open) onClose() }}>
      <ResponsiveModalContent
        showCloseButton={false}
        showHandle={true}
        className="p-0 border-none sm:border sm:border-yellow-100 bg-white flex flex-col sm:max-w-md sm:rounded-[2.5rem] rounded-t-[2.5rem] overflow-hidden max-h-[90vh] max-lg:bg-b-cream max-lg:font-b-body max-lg:rounded-t-[28px]"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-yellow-400 to-yellow-500 p-6 pb-6 relative shrink-0 max-lg:bg-none max-lg:bg-b-cream max-lg:px-5 max-lg:pt-4 max-lg:pb-1">
          <button
            onClick={onClose}
            aria-label="Fechar"
            data-vaul-no-drag
            className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors text-white max-lg:top-3 max-lg:right-4 max-lg:w-11 max-lg:h-11 max-lg:flex max-lg:items-center max-lg:justify-center max-lg:bg-white max-lg:text-b-ink max-lg:shadow-b-card max-lg:hover:bg-white"
          >
            <X className="h-6 w-6 max-lg:h-5 max-lg:w-5" />
          </button>
          <ResponsiveModalTitle className="text-2xl lg:text-3xl font-black text-white mb-1 text-center sm:text-left max-lg:font-b-display max-lg:font-normal max-lg:text-[23px] max-lg:leading-7 max-lg:tracking-[-0.3px] max-lg:text-b-ink max-lg:px-12">
            Avalie seu pedido
          </ResponsiveModalTitle>
          <ResponsiveModalDescription className="text-yellow-50 text-sm font-bold text-center sm:text-left opacity-90 max-lg:opacity-100 max-lg:text-[13px] max-lg:text-b-ink-secondary">
            Pedido #{orderNumber}
          </ResponsiveModalDescription>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 space-y-6 sm:space-y-8 bg-white overflow-y-auto flex-1 max-lg:bg-b-cream max-lg:px-5 max-lg:pt-4">
          {/* Rating Stars */}
          <div className="space-y-4">
            <label className="block text-base font-black text-gray-800 text-center max-lg:text-b-ink">
              Como foi sua experiência?
            </label>
            <div className="flex justify-center gap-1 sm:gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => handleSelectRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  data-vaul-no-drag
                  className="transition-all hover:scale-125 active:scale-90 p-1 sm:p-2"
                >
                  <Star
                    className={`h-10 w-10 sm:h-12 sm:w-12 transition-all duration-200 ${
                      star <= (hoveredRating || rating)
                        ? "fill-yellow-400 text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.4)] max-lg:fill-b-yellow max-lg:text-b-yellow max-lg:drop-shadow-none"
                        : "text-gray-200 max-lg:text-[#E3D3B5]"
                    }`}
                  />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <div className="flex justify-center">
                <span className="px-4 py-1.5 bg-yellow-50 text-yellow-700 rounded-full text-sm font-black animate-in zoom-in duration-200 max-lg:bg-transparent max-lg:text-b-red max-lg:text-base">
                  {rating === 1 && "😞 Muito ruim"}
                  {rating === 2 && "😕 Ruim"}
                  {rating === 3 && "😐 Regular"}
                  {rating === 4 && "😊 Bom"}
                  {rating === 5 && "🤩 Excelente"}
                </span>
              </div>
            )}
          </div>

          {/* Dynamic Feedback Tags */}
          {rating > 0 && (
            <div className="space-y-3">
              <label className="block text-sm font-black text-gray-800 text-center max-lg:text-b-ink">
                {rating >= 4 ? "O que você mais gostou?" : "O que podemos melhorar?"}
              </label>
              <div className="flex flex-wrap justify-center gap-2">
                {availableTags.map((tag) => {
                  const isSelected = selectedTags.includes(tag)
                  const selectedClasses =
                    rating >= 4
                      ? "bg-[#FFF9E6] border-[#E3A008] text-[#B45309] font-bold shadow-sm max-lg:bg-[#FFF1C2] max-lg:border-b-yellow max-lg:text-b-ink max-lg:shadow-none"
                      : "bg-[#FFF3EE] border-[#C1440E] text-[#C1440E] font-bold shadow-sm max-lg:bg-[#FFF1C2] max-lg:border-b-yellow max-lg:text-b-ink max-lg:shadow-none"
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      aria-pressed={isSelected}
                      data-vaul-no-drag
                      className={`px-3 py-1.5 rounded-full border text-[13px] transition-all active:scale-95 max-lg:min-h-9 max-lg:px-3.5 max-lg:border-[1.5px] ${
                        isSelected
                          ? selectedClasses
                          : "bg-[#F7F7F7] border-[#EEEEEE] text-[#4B5563] font-semibold hover:border-[#E3A008]/60 hover:bg-[#FFF9E6]/50 max-lg:bg-white max-lg:border-(--b-border) max-lg:text-b-ink-secondary"
                      }`}
                    >
                      {tag}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Comment */}
          <div className="space-y-3">
            <label className="block text-sm font-black text-gray-700 max-lg:text-b-ink">
              Deixe um comentário (opcional)
            </label>
            <Textarea
              placeholder="O que podemos melhorar?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              data-vaul-no-drag
              className="min-h-[100px] sm:min-h-[120px] resize-none border-2 border-gray-100 focus:border-yellow-400 rounded-2xl transition-all text-base p-4 focus:ring-0 max-lg:bg-white max-lg:border-[1.5px] max-lg:border-(--b-border) max-lg:focus:border-b-red max-lg:rounded-[14px] max-lg:text-b-ink max-lg:placeholder:text-b-ink-muted"
              maxLength={500}
            />
            <div className="flex justify-end">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest max-lg:text-b-ink-muted">
                {comment.length}/500
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3 pt-2 pb-6 sm:pb-0">
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || rating === 0}
              data-vaul-no-drag
              className="w-full h-14 bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-black text-lg rounded-2xl shadow-xl shadow-yellow-100 transition-all active:scale-95 disabled:opacity-50 max-lg:bg-b-red max-lg:hover:bg-b-red-dark max-lg:text-white max-lg:text-base max-lg:rounded-[32px] max-lg:shadow-b-card"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-3 border-gray-900 border-t-transparent max-lg:border-white max-lg:border-t-transparent" />
                  Enviando...
                </div>
              ) : (
                "Enviar Avaliação"
              )}
            </Button>
            <Button
              variant="ghost"
              onClick={onClose}
              data-vaul-no-drag
              className="w-full h-12 font-bold text-gray-400 hover:bg-gray-50 rounded-2xl max-lg:text-b-ink-secondary max-lg:hover:bg-b-cream-dark max-lg:rounded-[32px]"
              disabled={isSubmitting}
            >
              Agora não
            </Button>
          </div>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  )
}
