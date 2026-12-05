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
    <div className="space-y-6 pb-28 max-lg:space-y-3.5 max-lg:pb-32 lg:space-y-5 lg:pb-0">
      {/* 1. Abas Segmentadas: Delivery vs Retirada */}
      <div className="p-1.5 border-[#ECE7E0] grid grid-cols-2 gap-1.5 max-lg:p-1 rounded-full border-0 bg-b-cream-dark">
        <button
          onClick={() => isDeliveryEnabled && setDeliveryType("delivery")}
          disabled={!isDeliveryEnabled}
          className={`h-12 flex items-center justify-center gap-2 transition-all cursor-pointer max-lg:h-11 rounded-full text-[14px] font-extrabold leading-[calc(1.25/0.875)] ${
            deliveryType === "delivery"
              ? "bg-b-red text-white shadow-b-card [&_svg]:text-white"
              : "text-b-ink-secondary hover:text-b-ink"
          } ${!isDeliveryEnabled ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          <Bike className="w-4 h-4 text-b-red" />
          <span>Entrega Delivery</span>
        </button>

        <button
          onClick={() => setDeliveryType("pickup")}
          className={`h-12 flex items-center justify-center gap-2 transition-all cursor-pointer max-lg:h-11 rounded-full text-[14px] font-extrabold leading-[calc(1.25/0.875)] ${
            deliveryType === "pickup"
              ? "bg-b-red text-white shadow-b-card [&_svg]:text-white"
              : "text-b-ink-secondary hover:text-b-ink"
          }`}
        >
          <Home className="w-4 h-4 text-b-red" />
          <span>Retirar na Casa</span>
        </button>
      </div>

      {/* 2. Conteúdo de Entrega / Retirada */}
      {deliveryType === "delivery" ? (
        <div className="space-y-4">
          {/* Card de Endereço Ativo */}
          {!useNewAddress && activeAddress ? (
            <div className="bg-white p-5 border-[#ECE7E0] space-y-4 border-0 rounded-[20px] shadow-b-card max-lg:p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 flex items-center justify-center flex-shrink-0 mt-0.5 rounded-full bg-[#FFE7A1] text-b-red">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-black uppercase block text-b-ink-muted tracking-[0.6px]">
                      Endereço de Entrega
                    </span>
                    <h3 className="font-black font-b-display text-lg leading-[23px] text-b-ink">
                      {activeAddress.street}, {activeAddress.number}
                    </h3>
                    <p className="mt-0.5 text-[13px] font-semibold text-b-ink-secondary leading-[calc(1/0.75)]">
                      {activeAddress.complement ? `${activeAddress.complement} - ` : ""}
                      {activeAddress.neighborhood}, {activeAddress.city || "Iacanga"} - {activeAddress.state || "SP"}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowAddressPicker(true)}
                  className="px-3 py-1.5 transition-colors flex-shrink-0 max-lg:min-h-11 max-lg:px-2 text-sm font-extrabold text-b-red hover:text-b-red-dark hover:bg-b-cream rounded-full"
                >
                  Trocar
                </button>
              </div>

              {/* Informações de Estimativa e Frete */}
              <div className="pt-3 border-t flex items-center justify-between border-(--b-border) text-[13px] font-semibold text-b-ink-secondary leading-[calc(1/0.75)]">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-b-ink-muted" />
                  <span>Previsão: <strong>30 - 45 min</strong></span>
                </div>
                <div>
                  <span>
                    Taxa:{" "}
                    {deliveryFee > 0 ? (
                      <strong className="text-b-ink">
                        R$ {deliveryFee.toFixed(2).replace(".", ",")}
                      </strong>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <span className="line-through text-[11px] font-normal text-b-ink-muted">R$ 3,00</span>
                        <strong className="px-1.5 py-0.5 border-emerald-200 text-[11px] text-b-green bg-[#E3F3E8] border-0 rounded-full max-lg:px-2 font-extrabold">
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
            <div className="bg-white p-5 border-[#ECE7E0] space-y-4 border-0 rounded-[20px] shadow-b-card max-lg:p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-black flex items-center gap-2 font-b-display text-xl leading-[26px] tracking-[-0.2px] text-b-ink">
                  <MapPin className="w-4 h-4 text-b-red" />
                  Cadastrar Endereço para Entrega
                </h3>
                {addresses.length > 0 && (
                  <button
                    onClick={() => {
                      setUseNewAddress(false)
                      setShowAddressPicker(false)
                    }}
                    className="max-lg:min-h-11 max-lg:px-1 text-sm font-extrabold text-b-red hover:text-b-red-dark"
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
                    className="w-full h-11 border-[#E3A008] flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer max-lg:h-12 rounded-full border-0 bg-b-cream hover:bg-b-cream-dark text-b-ink text-[13px] font-extrabold leading-[calc(1/0.75)]"
                  >
                    {isLocating ? (
                      <>
                        <Loader2 className="w-4 h-4 text-[#E3A008] animate-spin" />
                        <span>Obtendo localização...</span>
                      </>
                    ) : (
                      <>
                        <LocateFixed className="w-4 h-4 text-b-red" />
                        <span>Usar minha localização</span>
                      </>
                    )}
                  </button>

                  {onOpenAddressModal && (
                    <button
                      type="button"
                      onClick={onOpenAddressModal}
                      className="w-full h-11 border bg-white flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer max-lg:h-12 rounded-full border-[#F2A7A3] shadow-none hover:bg-b-cream text-b-red text-[13px] font-extrabold leading-[calc(1/0.75)]"
                    >
                      <MapPin className="w-4 h-4 text-b-red" />
                      <span>Selecionar no mapa</span>
                    </button>
                  )}
                </div>

                {/* CEP com Busca ViaCEP */}
                <div>
                  <label className="mb-1 block text-[13px] font-extrabold text-b-ink-secondary leading-[calc(1/0.75)]">
                    CEP em Iacanga - SP
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="17180-000"
                      value={cep}
                      onChange={(e) => handleCepChange(e.target.value)}
                      maxLength={9}
                      className="w-full h-12 px-4 border font-bold focus:outline-none focus:ring-2 rounded-[14px] border-(--b-border) bg-b-cream text-[15px] text-b-ink placeholder:text-b-ink-muted focus:ring-b-red leading-[calc(1.25/0.875)]"
                    />
                    {buscandoCep && (
                      <div className="absolute right-3.5 top-3.5 text-b-red">
                        <Loader2 className="w-5 h-5 animate-spin" />
                      </div>
                    )}
                  </div>
                </div>

                {enderecoError && (
                  <div className="p-3 border flex items-center gap-2 bg-[#FDE3E1] border-[#F2A7A3] rounded-[14px] text-b-red-dark text-[13px] font-extrabold leading-[calc(1/0.75)]">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{enderecoError}</span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="mb-1 block text-[13px] font-extrabold text-b-ink-secondary leading-[calc(1/0.75)]">
                      Rua / Logradouro
                    </label>
                    <input
                      type="text"
                      placeholder="Nome da rua"
                      value={rua}
                      onChange={(e) => setRua(e.target.value)}
                      className="w-full h-12 px-4 border font-bold focus:outline-none focus:ring-2 rounded-[14px] border-(--b-border) bg-b-cream text-[15px] text-b-ink placeholder:text-b-ink-muted focus:ring-b-red leading-[calc(1.25/0.875)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] font-extrabold text-b-ink-secondary leading-[calc(1/0.75)]">
                      Número
                    </label>
                    <input
                      ref={numeroRef}
                      type="text"
                      placeholder="123"
                      value={numero}
                      onChange={(e) => setNumero(e.target.value)}
                      className="w-full h-12 px-4 border font-bold focus:outline-none focus:ring-2 rounded-[14px] border-(--b-border) bg-b-cream text-[15px] text-b-ink placeholder:text-b-ink-muted focus:ring-b-red leading-[calc(1.25/0.875)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[13px] font-extrabold text-b-ink-secondary leading-[calc(1/0.75)]">
                      Bairro
                    </label>
                    <input
                      type="text"
                      placeholder="Centro"
                      value={bairro}
                      onChange={(e) => setBairro(e.target.value)}
                      className="w-full h-12 px-4 border font-bold focus:outline-none focus:ring-2 rounded-[14px] border-(--b-border) bg-b-cream text-[15px] text-b-ink placeholder:text-b-ink-muted focus:ring-b-red leading-[calc(1.25/0.875)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] font-extrabold text-b-ink-secondary leading-[calc(1/0.75)]">
                      Complemento (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Apto, Casa..."
                      value={complemento}
                      onChange={(e) => setComplemento(e.target.value)}
                      className="w-full h-12 px-4 border font-bold focus:outline-none focus:ring-2 rounded-[14px] border-(--b-border) bg-b-cream text-[15px] text-b-ink placeholder:text-b-ink-muted focus:ring-b-red leading-[calc(1.25/0.875)]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Card de Retirada na Casa */
        <div className="bg-white p-5 border-[#ECE7E0] space-y-4 border-0 rounded-[20px] shadow-b-card max-lg:p-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 flex items-center justify-center flex-shrink-0 mt-0.5 rounded-full bg-[#FFE7A1] text-b-red">
              <Home className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase block text-b-ink-muted tracking-[0.6px]">
                Local de Retirada
              </span>
              <h3 className="font-black font-b-display text-lg leading-[23px] text-b-ink">
                Retirada na Casa (Batata Top)
              </h3>
              <p className="mt-0.5 leading-relaxed text-[13px] font-semibold text-b-ink-secondary">
                Rua Carlos Roberto Crepaldi, 120 - Centro, Iacanga - SP
              </p>
              <p className="text-xs font-semibold text-b-ink-secondary">
                Portão de ferro preto
              </p>
              <p className="text-[11px] mt-1 font-semibold text-b-ink-muted">
                Retire seu pedido quentinho diretamente com a gente!
              </p>
            </div>
          </div>

          <div className="pt-3 border-t flex items-center justify-between border-(--b-border) text-[13px] font-semibold text-b-ink-secondary leading-[calc(1/0.75)]">
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-b-ink-muted" />
              <span>Tempo de preparo: <strong>15 a 25 min</strong></span>
            </div>
            <div>
              <span className="inline-block px-2 py-0.5 font-black bg-[#E3F3E8] text-b-green rounded-full">
                Grátis (R$ 0,00)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 3. Identificação do Cliente */}
      <div className="bg-white p-5 border-[#ECE7E0] space-y-4 border-0 rounded-[20px] shadow-b-card max-lg:p-4">
        <h3 className="font-black flex items-center gap-2 font-b-display text-xl leading-[26px] tracking-[-0.2px] text-b-ink">
          <User className="w-4 h-4 text-b-red" />
          Dados para Identificação
        </h3>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[13px] font-extrabold text-b-ink-secondary leading-[calc(1/0.75)]">
              Nome Completo
            </label>
            <input
              type="text"
              placeholder="Digite seu nome completo"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full h-12 px-4 border font-bold focus:outline-none focus:ring-2 rounded-[14px] border-(--b-border) bg-b-cream text-[15px] text-b-ink placeholder:text-b-ink-muted focus:ring-b-red leading-[calc(1.25/0.875)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-extrabold text-b-ink-secondary leading-[calc(1/0.75)]">
              Telefone / WhatsApp (com DDD)
            </label>
            <input
              type="tel"
              placeholder="(14) 99999-9999"
              value={telefone}
              onChange={(e) => handleTelefoneChange(e.target.value)}
              maxLength={15}
              className="w-full h-12 px-4 border font-bold focus:outline-none focus:ring-2 rounded-[14px] border-(--b-border) bg-b-cream text-[15px] text-b-ink placeholder:text-b-ink-muted focus:ring-b-red leading-[calc(1.25/0.875)]"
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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center backdrop-blur-xs p-0 sm:p-4 bg-[rgba(36,18,10,0.5)] font-b-body"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md sm:rounded-3xl p-6 shadow-2xl space-y-4 animate-in slide-in-from-bottom duration-200 rounded-t-[28px] max-lg:px-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-black font-b-display text-lg leading-[23px] text-b-ink">Selecione um Endereço</h3>
              <button
                onClick={() => setShowAddressPicker(false)}
                className="max-lg:min-h-11 max-lg:px-1 text-sm font-extrabold text-b-red hover:text-b-red-dark"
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
                  className={`p-3.5 rounded-[14px] border text-left cursor-pointer transition-all ${
                    selectedAddressId === addr.id && !useNewAddress
                      ? "ring-1 border-b-red ring-b-red bg-white"
                      : "border-(--b-border) bg-b-cream hover:bg-b-cream-dark"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-extrabold text-b-ink leading-[calc(1.25/0.875)]">
                      {addr.street}, {addr.number}
                    </span>
                    {selectedAddressId === addr.id && !useNewAddress && (
                      <Check className="w-4 h-4 text-b-red" />
                    )}
                  </div>
                  <p className="mt-0.5 text-[13px] font-semibold text-b-ink-secondary leading-[calc(1/0.75)]">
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
                className="w-full h-12 border-dashed border-[#E3A008] text-sm flex items-center justify-center gap-2 transition-colors rounded-full border-0 bg-b-cream hover:bg-b-cream-dark text-b-red font-extrabold"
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
                  className="w-full h-12 text-white flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer max-lg:h-[52px] rounded-[26px] bg-b-red hover:bg-b-red-dark font-extrabold text-[15px] b-press leading-[calc(1.25/0.875)]"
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
