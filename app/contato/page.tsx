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
    <div className="min-h-screen flex flex-col bg-white max-lg:bg-b-cream max-lg:font-b-body lg:bg-b-cream lg:font-b-body">
      <HeaderWrapper />
      
      <main className="flex-1">
        {/* Hero Section Simplificada */}
        <section className="py-16 bg-gray-50 lg:bg-b-cream lg:border-0 lg:pt-12 lg:pb-0 border-b border-gray-100 max-lg:pt-8 max-lg:pb-6 max-lg:bg-b-red max-lg:border-0">
          <div className="container mx-auto px-4 text-center lg:text-left lg:max-w-[1440px] lg:px-8 xl:px-16">
            <h1 className="text-4xl lg:text-[56px] lg:leading-[64px] lg:font-b-display lg:tracking-[-0.5px] font-black text-gray-900 lg:text-b-ink lg:mb-2 mb-4 tracking-tighter max-lg:font-b-display max-lg:text-[32px] max-lg:leading-[38px] max-lg:tracking-[-0.3px] max-lg:mb-2 max-lg:text-white">
              Fale com a <span className="text-yellow-500 lg:text-b-ink max-lg:text-b-yellow">batata top</span>
            </h1>
            <p className="text-lg text-gray-500 lg:text-b-ink-secondary lg:text-base lg:font-semibold lg:mx-0 max-w-2xl mx-auto font-medium max-lg:text-[15px] max-lg:leading-[21px] max-lg:font-semibold max-lg:text-white/90">
              Dúvidas, sugestões ou apenas quer bater um papo sobre batatas? Estamos aqui para você!
            </p>
          </div>
        </section>
        {/* Redesign B (< 1024px): queijo escorrendo sob o topo vermelho */}
        <div aria-hidden="true" className="lg:hidden bg-b-cream">
          <MeltDrips band={8} variant="hero" />
        </div>
        {/* Redesign B desktop (>= 1024px): queijo escorrendo sob o topo vermelho */}
        <div
          aria-hidden="true"
          className="hidden h-[46px] w-full bg-repeat-x"
          style={{ backgroundImage: "url(/images/b-desktop/queijo-topo.svg)", backgroundSize: "1440px 46px", backgroundPosition: "center top" }}
        />

        <section className="py-20 lg:pt-6 lg:pb-20 max-lg:pt-3 max-lg:pb-14">
          <div className="container mx-auto px-4 max-w-6xl lg:max-w-[1440px] lg:px-8 xl:px-16 max-lg:px-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
            <div className="grid grid-cols-1 gap-8 max-lg:gap-4 lg:contents">
              
              {/* Card WhatsApp - O Principal */}
              <div className="lg:col-start-1 lg:row-start-1 bg-white border-2 border-yellow-100 lg:border-0 lg:rounded-[28px] lg:shadow-b-card rounded-3xl p-8 lg:p-7 shadow-xl shadow-yellow-50 flex flex-col items-center lg:items-stretch gap-8 lg:gap-0 transition-transform hover:scale-[1.01] lg:hover:scale-100 max-lg:gap-4 max-lg:rounded-[20px] max-lg:border-0 max-lg:shadow-b-card max-lg:hover:scale-100 max-lg:p-5">
                <div className="relative w-24 h-24 lg:hidden flex-shrink-0">
                  <Image
                    src="/brand/logo.png"
                    alt="batata top"
                    fill
                    className="object-contain"
                  />
                </div>
                <div className="flex-1 text-center lg:text-left lg:flex lg:flex-col">
                  <div
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest mb-4 lg:order-2 lg:self-start lg:mb-3 ${
                      isStoreOpen
                        ? "bg-green-50 text-green-600"
                        : isStoreClosed
                          ? "bg-[#E3A008]/15 lg:bg-b-yellow/15 text-[#C1440E] lg:text-b-red"
                          : "bg-gray-100 lg:bg-b-cream-dark text-gray-600 lg:text-b-ink-secondary"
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
                              ? "bg-[#C1440E] lg:bg-b-red"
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
                  <h2 className="text-3xl font-black text-gray-900 lg:text-b-ink lg:font-b-display lg:order-1 lg:text-[26px] lg:leading-8 lg:mb-2 mb-4 max-lg:font-b-display max-lg:text-[24px] max-lg:leading-[30px] max-lg:mb-2 max-lg:text-b-ink">Atendimento via WhatsApp</h2>
                  <p className="text-gray-500 lg:text-b-ink-secondary lg:order-3 lg:text-sm lg:mb-5 font-medium mb-8 leading-relaxed max-lg:mb-5 max-lg:font-semibold max-lg:text-b-ink-secondary">
                    Nossa equipe está pronta para te atender. Clique no botão abaixo para iniciar uma conversa agora mesmo!
                  </p>
                  <a href="https://wa.me/5514997361015" target="_blank" rel="noopener noreferrer" className="lg:order-4">
                    <Button className="w-full bg-green-500 hover:bg-green-600 lg:bg-[#1E8E3E] lg:hover:bg-[#187634] lg:text-base lg:h-12 text-white font-black text-lg px-10 h-14 rounded-2xl lg:rounded-full lg:shadow-b-card shadow-lg shadow-green-100 flex items-center justify-center gap-3 max-lg:h-[52px] max-lg:rounded-full max-lg:text-base max-lg:shadow-b-card b-press">
                      <MessageCircle className="h-6 w-6" />
                      CHAMAR NO WHATSAPP
                    </Button>
                  </a>
                </div>
              </div>

              {/* Outros Contatos */}
              <div className="space-y-6 max-lg:space-y-4 lg:col-start-1 lg:row-start-2 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
                {/* Instagram */}
                <a 
                  href="https://www.instagram.com/batatatop_1/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="block group"
                >
                  <div className="bg-white border border-gray-100 lg:border-0 lg:rounded-[24px] lg:shadow-b-card lg:group-hover:bg-white lg:p-5 rounded-3xl p-6 flex items-center gap-4 transition-all group-hover:border-pink-200 group-hover:bg-pink-50/30 max-lg:p-4 max-lg:gap-3 max-lg:rounded-[20px] max-lg:border-0 max-lg:shadow-b-card max-lg:group-hover:bg-white">
                    <div className="lg:hidden w-14 h-14 rounded-2xl bg-pink-50 text-pink-500 lg:bg-b-yellow lg:text-b-ink lg:group-hover:bg-b-yellow lg:group-hover:text-b-ink flex items-center justify-center group-hover:bg-pink-500 group-hover:text-white transition-all max-lg:w-11 max-lg:h-11 shrink-0 max-lg:rounded-full max-lg:bg-[#FFE7A1] max-lg:text-b-red max-lg:group-hover:bg-[#FFE7A1] max-lg:group-hover:text-b-red">
                      <Instagram className="h-7 w-7" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-gray-400 lg:text-b-ink-muted uppercase tracking-widest max-lg:text-[11px] max-lg:text-b-ink-muted">Instagram</p>
                      <p className="text-lg font-black text-gray-900 lg:text-b-red lg:text-[15px] lg:font-extrabold max-lg:text-base max-lg:font-extrabold max-lg:text-b-ink">@batatatop_1</p>
                    </div>
                  </div>
                </a>

                {/* Email */}
                <a
                  href="mailto:maraysis9010@gmail.com"
                  className="block group"
                >
                  <div className="bg-white border border-gray-100 lg:border-0 lg:rounded-[24px] lg:shadow-b-card lg:group-hover:bg-white lg:p-5 rounded-3xl p-6 flex items-center gap-4 transition-all group-hover:border-[#E3A008]/40 group-hover:bg-[#FFFBF2] max-lg:p-4 max-lg:gap-3 max-lg:rounded-[20px] max-lg:border-0 max-lg:shadow-b-card max-lg:group-hover:bg-white">
                    <div className="lg:hidden w-14 h-14 rounded-2xl bg-blue-50 text-blue-500 lg:bg-b-yellow lg:text-b-ink lg:group-hover:text-b-ink flex items-center justify-center shrink-0 group-hover:bg-[#E3A008] lg:group-hover:bg-b-yellow group-hover:text-white transition-all max-lg:w-11 max-lg:h-11 max-lg:rounded-full max-lg:bg-[#FFE7A1] max-lg:text-b-red max-lg:group-hover:bg-[#FFE7A1] max-lg:group-hover:text-b-red">
                      <Mail className="h-7 w-7" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-gray-400 lg:text-b-ink-muted uppercase tracking-widest max-lg:text-[11px] max-lg:text-b-ink-muted">E-mail</p>
                      <p className="text-base lg:text-[15px] lg:font-extrabold font-black text-gray-900 lg:text-b-red break-all max-lg:font-extrabold max-lg:text-b-ink">maraysis9010@gmail.com</p>
                    </div>
                  </div>
                </a>

                {/* Horário */}
                <div className="bg-gray-900 lg:col-span-2 lg:bg-b-yellow lg:text-b-ink lg:p-7 lg:rounded-[24px] lg:shadow-b-card rounded-3xl p-8 text-white relative overflow-hidden max-lg:p-5 max-lg:bg-b-red max-lg:rounded-[20px] max-lg:shadow-b-card">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Clock className="w-24 h-24" />
                  </div>
                  <p className="text-xs font-black text-yellow-500 lg:text-b-ink lg:text-sm lg:normal-case lg:tracking-normal lg:mb-2 uppercase tracking-widest mb-4 max-lg:mb-2 max-lg:text-b-yellow">Horário de Funcionamento</p>
                  <div className="space-y-2">
                    <p className="text-xl font-black lg:text-sm lg:font-bold">Segunda a Segunda</p>
                    <p className="text-3xl font-black text-yellow-500 lg:text-b-ink lg:font-b-display max-lg:font-b-display max-lg:text-[28px] max-lg:text-b-yellow">{openTime} às {closeTime}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Localização */}
            <div className="mt-12 lg:mt-0 lg:col-start-2 lg:row-start-1 lg:row-span-2 bg-white border border-gray-100 lg:border-0 lg:rounded-[28px] lg:shadow-b-card rounded-3xl p-8 lg:p-7 max-lg:mt-4 max-lg:rounded-[20px] max-lg:border-0 max-lg:shadow-b-card max-lg:p-5">
              <div className="flex flex-col items-center lg:items-stretch justify-between gap-8 lg:gap-5">
                <div className="text-center lg:text-left">
                  <div className="w-16 h-16 rounded-2xl bg-[#E3A008]/10 lg:bg-b-yellow text-[#E3A008] lg:text-b-ink flex items-center justify-center mb-6 mx-auto lg:hidden max-lg:w-12 max-lg:h-12 max-lg:mb-3 max-lg:rounded-full max-lg:bg-[#FFE7A1] max-lg:text-b-red">
                    <MapPin className="h-8 w-8" />
                  </div>
                  <h2 className="text-3xl font-black text-gray-900 lg:text-b-ink lg:font-b-display lg:text-[26px] lg:leading-8 mb-2 max-lg:font-b-display max-lg:text-[24px] max-lg:leading-[30px] max-lg:text-b-ink">Onde estamos</h2>
                  <p className="text-gray-600 lg:text-b-red lg:font-extrabold font-medium max-lg:font-bold max-lg:text-b-ink-secondary">Iacanga - SP</p>
                  <p className="text-gray-400 lg:text-b-ink-muted text-sm mt-4 max-lg:mt-2 max-lg:font-semibold max-lg:text-b-ink-muted">Atendemos toda a cidade com delivery rápido ou retirada no local!</p>
                </div>
                <div className="w-full bg-[#F7F5F0] lg:bg-[#FFFBF0] rounded-2xl lg:rounded-[20px] border border-[#ECE7E0] lg:border-(--b-border) p-6 lg:p-5 flex flex-col justify-between gap-5 max-lg:bg-b-cream max-lg:border-(--b-border) max-lg:rounded-[14px] max-lg:p-4">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E3A008]/15 lg:bg-b-yellow/15 text-[#C1440E] lg:text-b-red text-xs font-black uppercase tracking-wider max-lg:bg-b-yellow max-lg:text-b-ink">
                      <MapPin className="h-3.5 w-3.5" />
                      Retirada no Local
                    </span>
                    <p className="text-lg font-black text-gray-900 lg:text-b-ink leading-snug pt-1 max-lg:text-base max-lg:font-extrabold max-lg:text-b-ink">
                      Rua Carlos Roberto Crepaldi, 120 - Centro, Iacanga - SP
                    </p>
                    <p className="text-sm font-semibold text-[#C1440E] lg:text-b-red max-lg:font-bold max-lg:text-b-red">
                      Referência: Portão de ferro preto
                    </p>
                  </div>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Rua+Carlos+Roberto+Crepaldi,+120,+Centro,+Iacanga+-+SP"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex lg:flex lg:w-full"
                  >
                    <Button className="w-full sm:w-auto lg:w-full bg-[#E3A008] lg:bg-white lg:text-b-red lg:border-[1.5px] lg:border-b-red hover:bg-[#C1440E] lg:hover:bg-b-cream lg:rounded-full lg:font-extrabold text-white font-black rounded-xl px-6 h-12 flex items-center justify-center gap-2 transition-colors max-lg:bg-b-red max-lg:hover:bg-b-red-dark max-lg:rounded-full max-lg:font-extrabold b-press">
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
