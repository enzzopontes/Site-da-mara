"use client"

import { useEffect, useState } from "react"
import { HeaderWrapper } from "@/components/header-wrapper"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Phone, Mail, MapPin, Clock, MessageCircle, Instagram, Send, ExternalLink } from "lucide-react"
import Image from "next/image"
import { MeltDrips } from "@/components/melt-drips"
import { storeStatusManager, type StoreStatus } from "@/lib/store-status-manager"

export default function ContatoPage() {
  const [storeStatus, setStoreStatus] = useState<StoreStatus | null>(null)

  useEffect(() => {
    let active = true
    const loadStoreStatus = async () => {
      try {
        const status = await storeStatusManager.getStatus()
        if (active) setStoreStatus(status)
      } catch {
        // mantém fallback de horário oficial
      }
    }
    loadStoreStatus()
    const handleStatusChange = () => {
      loadStoreStatus()
    }
    window.addEventListener("store-status-changed", handleStatusChange)
    return () => {
      active = false
      window.removeEventListener("store-status-changed", handleStatusChange)
    }
  }, [])

  const isStoreOpen = storeStatus?.isOpen === true
  const isStoreClosed = storeStatus?.isOpen === false
  const openTime = storeStatus?.openTime || "10:00"
  const closeTime = storeStatus?.closeTime || "22:30"

  return (
    <div className="min-h-screen flex flex-col bg-white max-lg:bg-b-cream max-lg:font-b-body">
      <HeaderWrapper />
      
      <main className="flex-1">
        {/* Hero Section Simplificada */}
        <section className="py-16 bg-gray-50 border-b border-gray-100 max-lg:pt-8 max-lg:pb-6 max-lg:bg-b-red max-lg:border-0">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-4xl lg:text-6xl font-black text-gray-900 mb-4 tracking-tighter max-lg:font-b-display max-lg:text-[32px] max-lg:leading-[38px] max-lg:tracking-[-0.3px] max-lg:mb-2 max-lg:text-white">
              Fale com a <span className="text-yellow-500 max-lg:text-b-yellow">batata top</span>
            </h1>
            <p className="text-lg text-gray-500 max-w-2xl mx-auto font-medium max-lg:text-[15px] max-lg:leading-[21px] max-lg:font-semibold max-lg:text-white/90">
              Dúvidas, sugestões ou apenas quer bater um papo sobre batatas? Estamos aqui para você!
            </p>
          </div>
        </section>
        {/* Redesign B (< 1024px): queijo escorrendo sob o topo vermelho */}
        <div aria-hidden="true" className="lg:hidden bg-b-cream">
          <MeltDrips band={8} variant="hero" />
        </div>

        <section className="py-20 max-lg:pt-3 max-lg:pb-14">
          <div className="container mx-auto px-4 max-w-6xl max-lg:px-5">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-lg:gap-4">
              
              {/* Card WhatsApp - O Principal */}
              <div className="lg:col-span-2 bg-white border-2 border-yellow-100 rounded-3xl p-8 lg:p-12 shadow-xl shadow-yellow-50 flex flex-col lg:flex-row items-center gap-8 transition-transform hover:scale-[1.01] max-lg:gap-4 max-lg:rounded-[20px] max-lg:border-0 max-lg:shadow-b-card max-lg:hover:scale-100 max-lg:p-5">
                <div className="relative w-24 h-24 lg:w-32 lg:h-32 flex-shrink-0">
                  <Image
                    src="/brand/logo.png"
                    alt="batata top"
                    fill
                    className="object-contain"
                  />
                </div>
                <div className="flex-1 text-center lg:text-left">
                  <div
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest mb-4 ${
                      isStoreOpen
                        ? "bg-green-50 text-green-600"
                        : isStoreClosed
                          ? "bg-[#E3A008]/15 text-[#C1440E]"
                          : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    <span className="relative flex h-2 w-2">
                      {isStoreOpen && (
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                      )}
                      <span
                        className={`relative inline-flex rounded-full h-2 w-2 ${
                          isStoreOpen
                            ? "bg-green-500"
                            : isStoreClosed
                              ? "bg-[#C1440E]"
                              : "bg-gray-400"
                        }`}
                      ></span>
                    </span>
                    {isStoreOpen
                      ? "Online Agora"
                      : isStoreClosed
                        ? `Fechado Agora · ${openTime} às ${closeTime}`
                        : `Horário: ${openTime} às ${closeTime}`}
                  </div>
                  <h2 className="text-3xl font-black text-gray-900 mb-4 max-lg:font-b-display max-lg:text-[24px] max-lg:leading-[30px] max-lg:mb-2 max-lg:text-b-ink">Atendimento via WhatsApp</h2>
                  <p className="text-gray-500 font-medium mb-8 leading-relaxed max-lg:mb-5 max-lg:font-semibold max-lg:text-b-ink-secondary">
                    Nossa equipe está pronta para te atender. Clique no botão abaixo para iniciar uma conversa agora mesmo!
                  </p>
                  <a href="https://wa.me/5514997361015" target="_blank" rel="noopener noreferrer">
                    <Button className="w-full lg:w-auto bg-green-500 hover:bg-green-600 text-white font-black text-lg px-10 h-14 rounded-2xl shadow-lg shadow-green-100 flex items-center justify-center gap-3 max-lg:h-[52px] max-lg:rounded-full max-lg:text-base max-lg:shadow-b-card b-press">
                      <MessageCircle className="h-6 w-6" />
                      CHAMAR NO WHATSAPP
                    </Button>
                  </a>
                </div>
              </div>

              {/* Outros Contatos */}
              <div className="space-y-6 max-lg:space-y-4">
                {/* Instagram */}
                <a 
                  href="https://www.instagram.com/batatatop_1/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="block group"
                >
                  <div className="bg-white border border-gray-100 rounded-3xl p-6 flex items-center gap-4 transition-all group-hover:border-pink-200 group-hover:bg-pink-50/30 max-lg:p-4 max-lg:gap-3 max-lg:rounded-[20px] max-lg:border-0 max-lg:shadow-b-card max-lg:group-hover:bg-white">
                    <div className="w-14 h-14 rounded-2xl bg-pink-50 text-pink-500 flex items-center justify-center group-hover:bg-pink-500 group-hover:text-white transition-all max-lg:w-11 max-lg:h-11 shrink-0 max-lg:rounded-full max-lg:bg-[#FFE7A1] max-lg:text-b-red max-lg:group-hover:bg-[#FFE7A1] max-lg:group-hover:text-b-red">
                      <Instagram className="h-7 w-7" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-gray-400 uppercase tracking-widest max-lg:text-[11px] max-lg:text-b-ink-muted">Instagram</p>
                      <p className="text-lg font-black text-gray-900 max-lg:text-base max-lg:font-extrabold max-lg:text-b-ink">@batatatop_1</p>
                    </div>
                  </div>
                </a>

                {/* Email */}
                <a
                  href="mailto:maraysis9010@gmail.com"
                  className="block group"
                >
                  <div className="bg-white border border-gray-100 rounded-3xl p-6 flex items-center gap-4 transition-all group-hover:border-[#E3A008]/40 group-hover:bg-[#FFFBF2] max-lg:p-4 max-lg:gap-3 max-lg:rounded-[20px] max-lg:border-0 max-lg:shadow-b-card max-lg:group-hover:bg-white">
                    <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center shrink-0 group-hover:bg-[#E3A008] group-hover:text-white transition-all max-lg:w-11 max-lg:h-11 max-lg:rounded-full max-lg:bg-[#FFE7A1] max-lg:text-b-red max-lg:group-hover:bg-[#FFE7A1] max-lg:group-hover:text-b-red">
                      <Mail className="h-7 w-7" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-gray-400 uppercase tracking-widest max-lg:text-[11px] max-lg:text-b-ink-muted">E-mail</p>
                      <p className="text-base lg:text-lg font-black text-gray-900 break-all max-lg:font-extrabold max-lg:text-b-ink">maraysis9010@gmail.com</p>
                    </div>
                  </div>
                </a>

                {/* Horário */}
                <div className="bg-gray-900 rounded-3xl p-8 text-white relative overflow-hidden max-lg:p-5 max-lg:bg-b-red max-lg:rounded-[20px] max-lg:shadow-b-card">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Clock className="w-24 h-24" />
                  </div>
                  <p className="text-xs font-black text-yellow-500 uppercase tracking-widest mb-4 max-lg:mb-2 max-lg:text-b-yellow">Horário de Funcionamento</p>
                  <div className="space-y-2">
                    <p className="text-xl font-black">Segunda a Segunda</p>
                    <p className="text-3xl font-black text-yellow-500 max-lg:font-b-display max-lg:text-[28px] max-lg:text-b-yellow">{openTime} às {closeTime}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Localização */}
            <div className="mt-12 bg-white border border-gray-100 rounded-3xl p-8 lg:p-12 max-lg:mt-4 max-lg:rounded-[20px] max-lg:border-0 max-lg:shadow-b-card max-lg:p-5">
              <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
                <div className="text-center lg:text-left">
                  <div className="w-16 h-16 rounded-2xl bg-[#E3A008]/10 text-[#E3A008] flex items-center justify-center mb-6 mx-auto lg:mx-0 max-lg:w-12 max-lg:h-12 max-lg:mb-3 max-lg:rounded-full max-lg:bg-[#FFE7A1] max-lg:text-b-red">
                    <MapPin className="h-8 w-8" />
                  </div>
                  <h2 className="text-3xl font-black text-gray-900 mb-2 max-lg:font-b-display max-lg:text-[24px] max-lg:leading-[30px] max-lg:text-b-ink">Onde estamos</h2>
                  <p className="text-gray-600 font-medium max-lg:font-bold max-lg:text-b-ink-secondary">Iacanga - SP</p>
                  <p className="text-gray-400 text-sm mt-4 max-lg:mt-2 max-lg:font-semibold max-lg:text-b-ink-muted">Atendemos toda a cidade com delivery rápido ou retirada no local!</p>
                </div>
                <div className="w-full lg:w-1/2 bg-[#F7F5F0] rounded-2xl border border-[#ECE7E0] p-6 lg:p-8 flex flex-col justify-between gap-5 max-lg:bg-b-cream max-lg:border-(--b-border) max-lg:rounded-[14px] max-lg:p-4">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E3A008]/15 text-[#C1440E] text-xs font-black uppercase tracking-wider max-lg:bg-b-yellow max-lg:text-b-ink">
                      <MapPin className="h-3.5 w-3.5" />
                      Retirada no Local
                    </span>
                    <p className="text-lg font-black text-gray-900 leading-snug pt-1 max-lg:text-base max-lg:font-extrabold max-lg:text-b-ink">
                      Rua Carlos Roberto Crepaldi, 120 - Centro, Iacanga - SP
                    </p>
                    <p className="text-sm font-semibold text-[#C1440E] max-lg:font-bold max-lg:text-b-red">
                      Referência: Portão de ferro preto
                    </p>
                  </div>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Rua+Carlos+Roberto+Crepaldi,+120,+Centro,+Iacanga+-+SP"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex"
                  >
                    <Button className="w-full sm:w-auto bg-[#E3A008] hover:bg-[#C1440E] text-white font-black rounded-xl px-6 h-12 flex items-center justify-center gap-2 transition-colors max-lg:bg-b-red max-lg:hover:bg-b-red-dark max-lg:rounded-full max-lg:font-extrabold b-press">
                      <MapPin className="h-4 w-4" />
                      Abrir no Google Maps
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
