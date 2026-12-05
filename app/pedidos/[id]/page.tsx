"use client"

import { useParams } from "next/navigation"
import { OrderDetailView } from "@/components/pedidos/order-detail-view"

// A tela fica em components/pedidos/order-detail-view.tsx para o desktop de /pedidos reaproveitar o detalhe (Figma 60:385).
export default function DetalhesPedidoPage() {
  const params = useParams()
  return <OrderDetailView orderId={params.id as string} />
}
