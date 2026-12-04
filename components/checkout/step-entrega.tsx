"use client"

import { useState, useRef, useEffect } from "react"
import {
  MapPin,
  Bike,
  Home,
  Store,
  Clock,
  ChevronRight,
  Plus,
  Check,
  Search,
  Loader2,
  AlertCircle,
  User,
  Phone,
  LocateFixed,
} from "lucide-react"
import { Address } from "@/lib/addresses-manager"
import { useCurrentLocation } from "@/hooks/use-current-location"

interface StepEntregaProps {
  deliveryType: "delivery" | "pickup"
  setDeliveryType: (type: "delivery" | "pickup") => void
  isDeliveryEnabled: boolean
  deliveryFee: number
  addresses: Address[]
  selectedAddressId: string
  setSelectedAddressId: (id: string) => void
  useNewAddress: boolean
  setUseNewAddress: (use: boolean) => void
  rua: string
  setRua: (v: string) => void
  numero: string
  setNumero: (v: string) => void
  complemento: string
  setComplemento: (v: string) => void
  bairro: string
  setBairro: (v: string) => void
  cep: string
  handleCepChange: (v: string) => void
  setCep?: (v: string) => void
  buscandoCep: boolean
  enderecoError: string
  setEnderecoError?: (v: string) => void
  setNewAddressCoords?: (coords: { lat: number | null; lng: number | null }) => void
  nome: string
  setNome: (v: string) => void
  telefone: string
  handleTelefoneChange: (v: string) => void
  onOpenAddressModal?: () => void
}

export function StepEntrega({
  deliveryType,
  setDeliveryType,
  isDeliveryEnabled,
  deliveryFee,
  addresses,
  selectedAddressId,
  setSelectedAddressId,
  useNewAddress,
  setUseNewAddress,
  rua,
  setRua,
  numero,
  setNumero,
  complemento,
  setComplemento,
  bairro,
  setBairro,
  cep,
  handleCepChange,
  buscandoCep,
  enderecoError,
  setEnderecoError,
  setNewAddressCoords,
  nome,
  setNome,
  telefone,
  handleTelefoneChange,
  onOpenAddressModal,
  setCep,
}: StepEntregaProps) {
  const [showAddressPicker, setShowAddressPicker] = useState(false)
  const numeroRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!showAddressPicker) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowAddressPicker(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [showAddressPicker])

  const { isLocating, requestLocation } = useCurrentLocation({
    numberInputRef: numeroRef,
    onSuccess: (loc) => {
      const normalize = (value: string) =>
        (value || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .trim()

      const cityNorm = normalize(loc.city)
      const stateNorm = normalize(loc.state)
      const isValidState = !stateNorm || stateNorm === "sp" || stateNorm === "sao paulo"

      if (cityNorm !== "iacanga" || !isValidState) {
        setEnderecoError?.("No momento entregamos exclusivamente em Iacanga - SP.")
        return
      }

      setEnderecoError?.("")
      if (loc.street) setRua(loc.street)
      if (loc.neighborhood) setBairro(loc.neighborhood)
      if (loc.cep) {
        if (setCep) setCep(loc.cep)
        else handleCepChange(loc.cep)
      }
      const coords = loc as { lat?: number | null; lng?: number | null }
      if (typeof coords.lat === "number" && typeof coords.lng === "number") {
        setNewAddressCoords?.({ lat: coords.lat, lng: coords.lng })
      }
    },
  })

  const activeAddress = addresses.find((a) => a.id === selectedAddressId)

  return (
    <div className="space-y-6 pb-28 max-lg:space-y-3.5 max-lg:pb-32">
      {/* 1. Abas Segmentadas: Delivery vs Retirada */}
      <div className="bg-[#F7F5F0] p-1.5 rounded-2xl border border-[#ECE7E0] grid grid-cols-2 gap-1.5 max-lg:p-1 max-lg:rounded-full max-lg:border-0 max-lg:bg-b-cream-dark">
        <button
          onClick={() => isDeliveryEnabled && setDeliveryType("delivery")}
          disabled={!isDeliveryEnabled}
          className={`h-12 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition-all cursor-pointer max-lg:h-11 max-lg:rounded-full max-lg:text-[14px] max-lg:font-extrabold ${
            deliveryType === "delivery"
              ? "bg-white text-[#1F1B16] shadow-sm max-lg:bg-b-red max-lg:text-white max-lg:shadow-b-card max-lg:[&_svg]:text-white"
              : "text-[#6B6157] hover:text-[#1F1B16] max-lg:text-b-ink-secondary max-lg:hover:text-b-ink"
          } ${!isDeliveryEnabled ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          <Bike className="w-4 h-4 text-[#E3A008] max-lg:text-b-red" />
          <span>Entrega Delivery</span>
        </button>

        <button
          onClick={() => setDeliveryType("pickup")}
          className={`h-12 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition-all cursor-pointer max-lg:h-11 max-lg:rounded-full max-lg:text-[14px] max-lg:font-extrabold ${
            deliveryType === "pickup"
              ? "bg-white text-[#1F1B16] shadow-sm max-lg:bg-b-red max-lg:text-white max-lg:shadow-b-card max-lg:[&_svg]:text-white"
              : "text-[#6B6157] hover:text-[#1F1B16] max-lg:text-b-ink-secondary max-lg:hover:text-b-ink"
          }`}
        >
          <Home className="w-4 h-4 text-[#E3A008] max-lg:text-b-red" />
          <span>Retirar na Casa</span>
        </button>
      </div>

      {/* 2. Conteúdo de Entrega / Retirada */}
      {deliveryType === "delivery" ? (
        <div className="space-y-4">
          {/* Card de Endereço Ativo */}
          {!useNewAddress && activeAddress ? (
            <div className="bg-white rounded-3xl p-5 border border-[#ECE7E0] shadow-xs space-y-4 max-lg:border-0 max-lg:rounded-[20px] max-lg:shadow-b-card max-lg:p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 text-[#E3A008] flex items-center justify-center flex-shrink-0 mt-0.5 max-lg:rounded-full max-lg:bg-[#FFE7A1] max-lg:text-b-red">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black text-[#8C827A] uppercase tracking-wider block max-lg:text-b-ink-muted max-lg:tracking-[0.6px]">
                      Endereço de Entrega
                    </span>
                    <h3 className="text-base font-black text-[#1F1B16] max-lg:font-b-display max-lg:text-lg max-lg:leading-[23px] max-lg:text-b-ink">
                      {activeAddress.street}, {activeAddress.number}
                    </h3>
                    <p className="text-xs text-[#6B6157] mt-0.5 max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary">
                      {activeAddress.complement ? `${activeAddress.complement} - ` : ""}
                      {activeAddress.neighborhood}, {activeAddress.city || "Iacanga"} - {activeAddress.state || "SP"}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowAddressPicker(true)}
                  className="text-xs font-bold text-[#E3A008] hover:text-[#C1440E] px-3 py-1.5 rounded-lg hover:bg-amber-50 transition-colors flex-shrink-0 max-lg:min-h-11 max-lg:px-2 max-lg:text-sm max-lg:font-extrabold max-lg:text-b-red max-lg:hover:text-b-red-dark max-lg:hover:bg-b-cream max-lg:rounded-full"
                >
                  Trocar
                </button>
              </div>

              {/* Informações de Estimativa e Frete */}
              <div className="pt-3 border-t border-[#F3F0EB] flex items-center justify-between text-xs font-medium text-[#6B6157] max-lg:border-(--b-border) max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#8C827A] max-lg:text-b-ink-muted" />
                  <span>Previsão: <strong>30 - 45 min</strong></span>
                </div>
                <div>
                  <span>
                    Taxa:{" "}
                    {deliveryFee > 0 ? (
                      <strong className="text-[#1F1B16] max-lg:text-b-ink">
                        R$ {deliveryFee.toFixed(2).replace(".", ",")}
                      </strong>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <span className="line-through text-stone-400 text-[11px] font-normal max-lg:text-b-ink-muted">R$ 3,00</span>
                        <strong className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 text-[11px] max-lg:text-b-green max-lg:bg-[#E3F3E8] max-lg:border-0 max-lg:rounded-full max-lg:px-2 max-lg:font-extrabold">
                          Grátis
                        </strong>
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Formulário de Novo Endereço Inline */
            <div className="bg-white rounded-3xl p-5 border border-[#ECE7E0] shadow-xs space-y-4 max-lg:border-0 max-lg:rounded-[20px] max-lg:shadow-b-card max-lg:p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#1F1B16] flex items-center gap-2 max-lg:font-b-display max-lg:text-xl max-lg:leading-[26px] max-lg:tracking-[-0.2px] max-lg:text-b-ink">
                  <MapPin className="w-4 h-4 text-[#E3A008] max-lg:text-b-red" />
                  Cadastrar Endereço para Entrega
                </h3>
                {addresses.length > 0 && (
                  <button
                    onClick={() => {
                      setUseNewAddress(false)
                      setShowAddressPicker(false)
                    }}
                    className="text-xs font-bold text-[#6B6157] hover:text-[#1F1B16] max-lg:min-h-11 max-lg:px-1 max-lg:text-sm max-lg:font-extrabold max-lg:text-b-red max-lg:hover:text-b-red-dark"
                  >
                    Usar salvo
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {/* Botões de Localização Atual e Seleção no Mapa */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => requestLocation()}
                    disabled={isLocating}
                    className="w-full h-11 rounded-2xl border border-[#E3A008] bg-[#E3A008]/10 hover:bg-[#E3A008]/20 text-[#1F1B16] text-xs font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer max-lg:h-12 max-lg:rounded-full max-lg:border-0 max-lg:bg-b-cream max-lg:hover:bg-b-cream-dark max-lg:text-b-ink max-lg:text-[13px] max-lg:font-extrabold"
                  >
                    {isLocating ? (
                      <>
                        <Loader2 className="w-4 h-4 text-[#E3A008] animate-spin" />
                        <span>Obtendo localização...</span>
                      </>
                    ) : (
                      <>
                        <LocateFixed className="w-4 h-4 text-[#E3A008] max-lg:text-b-red" />
                        <span>Usar minha localização</span>
                      </>
                    )}
                  </button>

                  {onOpenAddressModal && (
                    <button
                      type="button"
                      onClick={onOpenAddressModal}
                      className="w-full h-11 rounded-2xl border border-[#ECE7E0] bg-white hover:bg-[#F7F5F0] text-[#1F1B16] text-xs font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer shadow-xs max-lg:h-12 max-lg:rounded-full max-lg:border-[#F2A7A3] max-lg:shadow-none max-lg:hover:bg-b-cream max-lg:text-b-red max-lg:text-[13px] max-lg:font-extrabold"
                    >
                      <MapPin className="w-4 h-4 text-[#E3A008] max-lg:text-b-red" />
                      <span>Selecionar no mapa</span>
                    </button>
                  )}
                </div>

                {/* CEP com Busca ViaCEP */}
                <div>
                  <label className="text-xs font-bold text-[#6B6157] mb-1 block max-lg:text-[13px] max-lg:font-extrabold max-lg:text-b-ink-secondary">
                    CEP em Iacanga - SP
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="17180-000"
                      value={cep}
                      onChange={(e) => handleCepChange(e.target.value)}
                      maxLength={9}
                      className="w-full h-12 px-4 rounded-xl border border-[#ECE7E0] bg-[#F7F5F0] text-sm font-bold text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#E3A008] max-lg:rounded-[14px] max-lg:border-(--b-border) max-lg:bg-b-cream max-lg:text-[15px] max-lg:text-b-ink max-lg:placeholder:text-b-ink-muted max-lg:focus:ring-b-red"
                    />
                    {buscandoCep && (
                      <div className="absolute right-3.5 top-3.5 text-[#E3A008] max-lg:text-b-red">
                        <Loader2 className="w-5 h-5 animate-spin" />
                      </div>
                    )}
                  </div>
                </div>

                {enderecoError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs font-bold text-red-600 max-lg:bg-[#FDE3E1] max-lg:border-[#F2A7A3] max-lg:rounded-[14px] max-lg:text-b-red-dark max-lg:text-[13px] max-lg:font-extrabold">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{enderecoError}</span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="text-xs font-bold text-[#6B6157] mb-1 block max-lg:text-[13px] max-lg:font-extrabold max-lg:text-b-ink-secondary">
                      Rua / Logradouro
                    </label>
                    <input
                      type="text"
                      placeholder="Nome da rua"
                      value={rua}
                      onChange={(e) => setRua(e.target.value)}
                      className="w-full h-12 px-4 rounded-xl border border-[#ECE7E0] bg-[#F7F5F0] text-sm font-bold text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#E3A008] max-lg:rounded-[14px] max-lg:border-(--b-border) max-lg:bg-b-cream max-lg:text-[15px] max-lg:text-b-ink max-lg:placeholder:text-b-ink-muted max-lg:focus:ring-b-red"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#6B6157] mb-1 block max-lg:text-[13px] max-lg:font-extrabold max-lg:text-b-ink-secondary">
                      Número
                    </label>
                    <input
                      ref={numeroRef}
                      type="text"
                      placeholder="123"
                      value={numero}
                      onChange={(e) => setNumero(e.target.value)}
                      className="w-full h-12 px-4 rounded-xl border border-[#ECE7E0] bg-[#F7F5F0] text-sm font-bold text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#E3A008] max-lg:rounded-[14px] max-lg:border-(--b-border) max-lg:bg-b-cream max-lg:text-[15px] max-lg:text-b-ink max-lg:placeholder:text-b-ink-muted max-lg:focus:ring-b-red"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-[#6B6157] mb-1 block max-lg:text-[13px] max-lg:font-extrabold max-lg:text-b-ink-secondary">
                      Bairro
                    </label>
                    <input
                      type="text"
                      placeholder="Centro"
                      value={bairro}
                      onChange={(e) => setBairro(e.target.value)}
                      className="w-full h-12 px-4 rounded-xl border border-[#ECE7E0] bg-[#F7F5F0] text-sm font-bold text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#E3A008] max-lg:rounded-[14px] max-lg:border-(--b-border) max-lg:bg-b-cream max-lg:text-[15px] max-lg:text-b-ink max-lg:placeholder:text-b-ink-muted max-lg:focus:ring-b-red"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#6B6157] mb-1 block max-lg:text-[13px] max-lg:font-extrabold max-lg:text-b-ink-secondary">
                      Complemento (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Apto, Casa..."
                      value={complemento}
                      onChange={(e) => setComplemento(e.target.value)}
                      className="w-full h-12 px-4 rounded-xl border border-[#ECE7E0] bg-[#F7F5F0] text-sm font-bold text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#E3A008] max-lg:rounded-[14px] max-lg:border-(--b-border) max-lg:bg-b-cream max-lg:text-[15px] max-lg:text-b-ink max-lg:placeholder:text-b-ink-muted max-lg:focus:ring-b-red"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Card de Retirada na Casa */
        <div className="bg-white rounded-3xl p-5 border border-[#ECE7E0] shadow-xs space-y-4 max-lg:border-0 max-lg:rounded-[20px] max-lg:shadow-b-card max-lg:p-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-[#E3A008] flex items-center justify-center flex-shrink-0 mt-0.5 max-lg:rounded-full max-lg:bg-[#FFE7A1] max-lg:text-b-red">
              <Home className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-black text-[#8C827A] uppercase tracking-wider block max-lg:text-b-ink-muted max-lg:tracking-[0.6px]">
                Local de Retirada
              </span>
              <h3 className="text-base font-black text-[#1F1B16] max-lg:font-b-display max-lg:text-lg max-lg:leading-[23px] max-lg:text-b-ink">
                Retirada na Casa (Batata Top)
              </h3>
              <p className="text-xs text-[#6B6157] mt-0.5 leading-relaxed max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary">
                Rua Carlos Roberto Crepaldi, 120 - Centro, Iacanga - SP
              </p>
              <p className="text-xs text-[#6B6157] font-medium max-lg:font-semibold max-lg:text-b-ink-secondary">
                Portão de ferro preto
              </p>
              <p className="text-[11px] text-[#8C827A] mt-1 font-medium max-lg:font-semibold max-lg:text-b-ink-muted">
                Retire seu pedido quentinho diretamente com a gente!
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#F3F0EB] flex items-center justify-between text-xs font-medium text-[#6B6157] max-lg:border-(--b-border) max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary">
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#8C827A] max-lg:text-b-ink-muted" />
              <span>Tempo de preparo: <strong>15 a 25 min</strong></span>
            </div>
            <div>
              <span className="inline-block px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-black max-lg:bg-[#E3F3E8] max-lg:text-b-green max-lg:rounded-full">
                Grátis (R$ 0,00)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 3. Identificação do Cliente */}
      <div className="bg-white rounded-3xl p-5 border border-[#ECE7E0] shadow-xs space-y-4 max-lg:border-0 max-lg:rounded-[20px] max-lg:shadow-b-card max-lg:p-4">
        <h3 className="text-sm font-black text-[#1F1B16] flex items-center gap-2 max-lg:font-b-display max-lg:text-xl max-lg:leading-[26px] max-lg:tracking-[-0.2px] max-lg:text-b-ink">
          <User className="w-4 h-4 text-[#E3A008] max-lg:text-b-red" />
          Dados para Identificação
        </h3>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-[#6B6157] mb-1 block max-lg:text-[13px] max-lg:font-extrabold max-lg:text-b-ink-secondary">
              Nome Completo
            </label>
            <input
              type="text"
              placeholder="Digite seu nome completo"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-[#ECE7E0] bg-[#F7F5F0] text-sm font-bold text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#E3A008] max-lg:rounded-[14px] max-lg:border-(--b-border) max-lg:bg-b-cream max-lg:text-[15px] max-lg:text-b-ink max-lg:placeholder:text-b-ink-muted max-lg:focus:ring-b-red"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#6B6157] mb-1 block max-lg:text-[13px] max-lg:font-extrabold max-lg:text-b-ink-secondary">
              Telefone / WhatsApp (com DDD)
            </label>
            <input
              type="tel"
              placeholder="(14) 99999-9999"
              value={telefone}
              onChange={(e) => handleTelefoneChange(e.target.value)}
              maxLength={15}
              className="w-full h-12 px-4 rounded-xl border border-[#ECE7E0] bg-[#F7F5F0] text-sm font-bold text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#E3A008] max-lg:rounded-[14px] max-lg:border-(--b-border) max-lg:bg-b-cream max-lg:text-[15px] max-lg:text-b-ink max-lg:placeholder:text-b-ink-muted max-lg:focus:ring-b-red"
            />
          </div>
        </div>
      </div>

      {/* Modal / Seleção de Endereços Salvos */}
      {showAddressPicker && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Selecione um Endereço"
          onClick={() => setShowAddressPicker(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 max-lg:bg-[rgba(36,18,10,0.5)] max-lg:font-b-body"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl space-y-4 animate-in slide-in-from-bottom duration-200 max-lg:rounded-t-[28px] max-lg:px-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-[#1F1B16] max-lg:font-b-display max-lg:text-lg max-lg:leading-[23px] max-lg:text-b-ink">Selecione um Endereço</h3>
              <button
                onClick={() => setShowAddressPicker(false)}
                className="text-xs font-bold text-[#6B6157] hover:text-[#1F1B16] max-lg:min-h-11 max-lg:px-1 max-lg:text-sm max-lg:font-extrabold max-lg:text-b-red max-lg:hover:text-b-red-dark"
              >
                Fechar
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  onClick={() => {
                    setSelectedAddressId(addr.id)
                    setUseNewAddress(false)
                    setShowAddressPicker(false)
                  }}
                  className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                    selectedAddressId === addr.id && !useNewAddress
                      ? "border-[#E3A008] bg-amber-50/50 ring-1 ring-[#E3A008] max-lg:rounded-[14px] max-lg:border-b-red max-lg:ring-b-red max-lg:bg-white"
                      : "border-[#ECE7E0] bg-[#F7F5F0] hover:bg-gray-100 max-lg:rounded-[14px] max-lg:border-(--b-border) max-lg:bg-b-cream max-lg:hover:bg-b-cream-dark"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-[#1F1B16] max-lg:text-[15px] max-lg:font-extrabold max-lg:text-b-ink">
                      {addr.street}, {addr.number}
                    </span>
                    {selectedAddressId === addr.id && !useNewAddress && (
                      <Check className="w-4 h-4 text-[#E3A008] max-lg:text-b-red" />
                    )}
                  </div>
                  <p className="text-xs text-[#6B6157] mt-0.5 max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary">
                    {addr.complement ? `${addr.complement} - ` : ""}
                    {addr.neighborhood}, {addr.city}/{addr.state}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2">
              <button
                onClick={() => {
                  setUseNewAddress(true)
                  setShowAddressPicker(false)
                }}
                className="w-full h-12 rounded-2xl border-2 border-dashed border-[#E3A008] text-[#E3A008] font-bold text-sm flex items-center justify-center gap-2 hover:bg-amber-50/50 transition-colors max-lg:rounded-full max-lg:border-0 max-lg:bg-b-cream max-lg:hover:bg-b-cream-dark max-lg:text-b-red max-lg:font-extrabold"
              >
                <Plus className="w-4 h-4" />
                Digitar Novo Endereço
              </button>

              {onOpenAddressModal && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAddressPicker(false)
                    onOpenAddressModal()
                  }}
                  className="w-full h-12 rounded-2xl bg-[#E3A008] hover:bg-[#C1440E] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer max-lg:h-[52px] max-lg:rounded-[26px] max-lg:bg-b-red max-lg:hover:bg-b-red-dark max-lg:font-extrabold max-lg:text-[15px] b-press"
                >
                  <MapPin className="w-4 h-4 text-white" />
                  Buscar ou Selecionar no Mapa
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
