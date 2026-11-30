"use client"

import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { hasMarketingConsent } from "@/lib/meta-pixel"

/**
 * Avisa o servidor para registrar o pedido na Conversions API do Meta.
 * Fire-and-forget: nunca bloqueia nem quebra o fluxo do pedido.
 * Chame após criar o pedido (inclusive Pix pendente — o webhook envia quando pagar).
 */
export function reportOrderToMeta(orderId: string | number | null | undefined): void {
  if (typeof window === "undefined" || !orderId) return
  const marketingConsent = hasMarketingConsent()
  if (!marketingConsent) return

  void (async () => {
    try {
      const { data } = await getSupabaseBrowserClient().auth.getSession()
      const token = data?.session?.access_token
      if (!token) return
      const fbclid = new URLSearchParams(window.location.search).get("fbclid") || undefined
      await fetch("/api/meta/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          orderId: String(orderId),
          eventSourceUrl: window.location.href.split("?")[0],
          fbclid,
          marketingConsent,
        }),
        keepalive: true,
      })
    } catch {
      // silencioso: tracking não pode atrapalhar o pedido
    }
  })()
}
