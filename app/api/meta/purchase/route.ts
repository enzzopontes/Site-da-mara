import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { z } from "zod"
import { authenticateRequestUser } from "@/lib/supabase/route-auth"
import { assertSameOriginForCookieAuth } from "@/lib/security-csrf"
import { extractMetaContextFromRequest, sendPurchaseToMeta } from "@/lib/meta-capi"

/**
 * Chamado pelo navegador logo depois de criar/pagar o pedido.
 * 1) Guarda fbp/fbc/IP/UA no pedido (o webhook do Pix usa depois).
 * 2) Se o pedido já estiver pago (ou for pagamento na entrega), envia Purchase via Conversions API.
 */

const bodySchema = z.object({
  orderId: z.string().uuid(),
  eventSourceUrl: z.string().url().max(2000).optional(),
  fbclid: z.string().max(500).optional(),
  marketingConsent: z.boolean().optional(),
})

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key)
}

export async function POST(req: NextRequest) {
  if (!assertSameOriginForCookieAuth(req)) {
    return NextResponse.json({ ok: false, error: "forbidden_origin" }, { status: 403 })
  }

  const supabase = getSupabaseAdmin()
  if (!supabase) return NextResponse.json({ ok: false }, { status: 500 })

  const user = await authenticateRequestUser(req, supabase)
  if (!user) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 })

  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 })

  const { orderId, eventSourceUrl, fbclid, marketingConsent } = parsed.data

  const { data: order } = await supabase
    .from("orders")
    .select("id, user_id, metadata")
    .eq("id", orderId)
    .maybeSingle()

  if (!order || order.user_id !== user.id) {
    return NextResponse.json({ ok: false, error: "order_not_found" }, { status: 404 })
  }

  const ctx = extractMetaContextFromRequest(req, { fbclid, eventSourceUrl, marketingConsent })
  const previous = (order.metadata as any)?.meta_ctx || {}
  await supabase.rpc("merge_order_metadata", {
    order_id: orderId,
    patch: {
      meta_ctx: {
        ...previous,
        ...Object.fromEntries(Object.entries(ctx).filter(([, v]) => v !== null && v !== undefined)),
      },
    },
  })

  const result = await sendPurchaseToMeta(supabase, orderId)
  return NextResponse.json({ ok: true, ...result })
}
