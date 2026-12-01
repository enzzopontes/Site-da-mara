"use client";

import React, { useCallback, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft, Info, Loader2 } from "lucide-react";
import {
  manualAddressSchema,
  maskCep,
  isValidCep,
  cepDigits,
  parseViaCep,
  isDeliveryCity,
  DELIVERY_CITY,
  DELIVERY_UF,
  type ManualAddressValues,
} from "@/lib/address-fallback";

export interface ManualAddressFormProps {
  isSaving: boolean;
  onBack: () => void;
  onSubmit: (values: ManualAddressValues) => void | Promise<void>;
  /** Mostra o aviso de que o mapa não carregou. */
  showMapNotice?: boolean;
}

type CepStatus = "idle" | "loading" | "found" | "not-found" | "offline" | "out-of-area";

const inputBase =
  "w-full min-h-[48px] px-3.5 rounded-2xl border bg-white text-base text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E59500]/40 focus:border-[#E59500] disabled:opacity-60";

export const ManualAddressForm: React.FC<ManualAddressFormProps> = ({
  isSaving,
  onBack,
  onSubmit,
  showMapNotice = true,
}) => {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setFocus,
    formState: { errors },
  } = useForm<ManualAddressValues>({
    resolver: zodResolver(manualAddressSchema),
    defaultValues: {
      cep: "",
      street: "",
      number: "",
      semNumero: false,
      neighborhood: "",
      complement: "",
      semComplemento: false,
      reference_point: "",
    },
  });

  const [cepStatus, setCepStatus] = useState<CepStatus>("idle");
  const cepAbortRef = useRef<AbortController | null>(null);
  const semNumero = watch("semNumero");
  const semComplemento = watch("semComplemento");

  const lookupCep = useCallback(
    async (digits: string) => {
      cepAbortRef.current?.abort();
      const controller = new AbortController();
      cepAbortRef.current = controller;
      const timer = setTimeout(() => controller.abort(), 6000);
      setCepStatus("loading");
      try {
        const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("http");
        const found = parseViaCep(await res.json());
        if (!found) {
          setCepStatus("not-found");
          return;
        }
        if (!isDeliveryCity(found.city, found.state)) {
          setCepStatus("out-of-area");
          return;
        }
        if (found.street) setValue("street", found.street, { shouldValidate: true });
        if (found.neighborhood) {
          setValue("neighborhood", found.neighborhood, { shouldValidate: true });
        }
        setCepStatus("found");
        setFocus(found.street ? "number" : "street");
      } catch {
        if (cepAbortRef.current === controller) setCepStatus("offline");
      } finally {
        clearTimeout(timer);
      }
    },
    [setValue, setFocus]
  );

  const cepField = register("cep");

  const cepMessage: Record<Exclude<CepStatus, "idle" | "loading">, string> = {
    found: "CEP encontrado. Confira os dados abaixo.",
    "not-found": "CEP não encontrado. Preencha o endereço manualmente.",
    offline: "Não deu para buscar o CEP agora. Preencha o endereço manualmente.",
    "out-of-area": "Esse CEP é de outra cidade. Entregamos apenas em Iacanga - SP.",
  };

  return (
    <div className="flex flex-col h-full flex-1 bg-white">
      <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-slate-100 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="p-2 -m-2 text-[#E59500] hover:opacity-80 active:scale-95 transition-all cursor-pointer"
          aria-label="Voltar"
        >
          <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
        </button>
        <h1 className="text-[13px] font-extrabold tracking-wider text-slate-800 uppercase">
          Endereço de entrega
        </h1>
        <div className="w-6" />
      </div>

      <form
        noValidate
        onSubmit={handleSubmit((v) => {
          if (cepStatus === "out-of-area") {
            setFocus("cep");
            return;
          }
          return onSubmit(v);
        })}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
      >
        {showMapNotice && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-3 text-sm text-amber-900"
          >
            <Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <p>Não conseguimos carregar o mapa agora. Digite seu endereço abaixo.</p>
          </div>
        )}

        {/* CEP */}
        <div className="space-y-1.5">
          <label htmlFor="addr-cep" className="text-sm font-bold text-slate-700">
            CEP <span className="font-normal text-slate-400">(opcional)</span>
          </label>
          <div className="relative">
            <input
              id="addr-cep"
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="00000-000"
              maxLength={9}
              aria-invalid={Boolean(errors.cep)}
              aria-describedby="addr-cep-msg"
              className={`${inputBase} ${errors.cep ? "border-red-400" : "border-slate-200"}`}
              {...cepField}
              onChange={(e) => {
                const masked = maskCep(e.target.value);
                e.target.value = masked;
                cepField.onChange(e);
                if (isValidCep(masked)) {
                  void lookupCep(cepDigits(masked));
                } else {
                  cepAbortRef.current?.abort();
                  setCepStatus("idle");
                }
              }}
            />
            {cepStatus === "loading" && (
              <Loader2
                className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-[#E59500]"
                aria-hidden="true"
              />
            )}
          </div>
          <p
            id="addr-cep-msg"
            aria-live="polite"
            className={`text-xs min-h-4 ${
              cepStatus === "found" ? "text-emerald-700" : cepStatus === "out-of-area" ? "text-red-600" : "text-slate-500"
            }`}
          >
            {errors.cep?.message ||
              (cepStatus === "loading"
                ? "Buscando CEP..."
                : cepStatus !== "idle"
                  ? cepMessage[cepStatus]
                  : "")}
          </p>
        </div>

        {/* Rua */}
        <div className="space-y-1.5">
          <label htmlFor="addr-street" className="text-sm font-bold text-slate-700">
            Rua
          </label>
          <input
            id="addr-street"
            type="text"
            autoComplete="address-line1"
            aria-invalid={Boolean(errors.street)}
            className={`${inputBase} ${errors.street ? "border-red-400" : "border-slate-200"}`}
            {...register("street")}
          />
          {errors.street && <p className="text-xs text-red-600">{errors.street.message}</p>}
        </div>

        {/* Número */}
        <div className="space-y-1.5">
          <label htmlFor="addr-number" className="text-sm font-bold text-slate-700">
            Número
          </label>
          <input
            id="addr-number"
            type="text"
            inputMode="numeric"
            disabled={semNumero}
            aria-invalid={Boolean(errors.number)}
            className={`${inputBase} ${errors.number ? "border-red-400" : "border-slate-200"}`}
            {...register("number")}
          />
          {errors.number && <p className="text-xs text-red-600">{errors.number.message}</p>}
          <label className="flex items-center gap-2.5 min-h-[44px] text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              className="w-5 h-5 accent-[#E59500]"
              {...register("semNumero", {
                onChange: (e) => {
                  if (e.target.checked) setValue("number", "", { shouldValidate: true });
                },
              })}
            />
            Endereço sem número
          </label>
        </div>

        {/* Bairro */}
        <div className="space-y-1.5">
          <label htmlFor="addr-neighborhood" className="text-sm font-bold text-slate-700">
            Bairro
          </label>
          <input
            id="addr-neighborhood"
            type="text"
            autoComplete="address-level3"
            aria-invalid={Boolean(errors.neighborhood)}
            className={`${inputBase} ${errors.neighborhood ? "border-red-400" : "border-slate-200"}`}
            {...register("neighborhood")}
          />
          {errors.neighborhood && (
            <p className="text-xs text-red-600">{errors.neighborhood.message}</p>
          )}
        </div>

        {/* Complemento */}
        <div className="space-y-1.5">
          <label htmlFor="addr-complement" className="text-sm font-bold text-slate-700">
            Complemento
          </label>
          <input
            id="addr-complement"
            type="text"
            autoComplete="address-line2"
            placeholder="Casa, apto, bloco..."
            disabled={semComplemento}
            aria-invalid={Boolean(errors.complement)}
            className={`${inputBase} ${errors.complement ? "border-red-400" : "border-slate-200"}`}
            {...register("complement")}
          />
          {errors.complement && <p className="text-xs text-red-600">{errors.complement.message}</p>}
          <label className="flex items-center gap-2.5 min-h-[44px] text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              className="w-5 h-5 accent-[#E59500]"
              {...register("semComplemento", {
                onChange: (e) => {
                  if (e.target.checked) setValue("complement", "", { shouldValidate: true });
                },
              })}
            />
            Endereço sem complemento
          </label>
        </div>

        {/* Referência */}
        <div className="space-y-1.5">
          <label htmlFor="addr-reference" className="text-sm font-bold text-slate-700">
            Ponto de referência <span className="font-normal text-slate-400">(opcional)</span>
          </label>
          <input
            id="addr-reference"
            type="text"
            placeholder="Ex.: perto da praça"
            aria-invalid={Boolean(errors.reference_point)}
            className={`${inputBase} ${errors.reference_point ? "border-red-400" : "border-slate-200"}`}
            {...register("reference_point")}
          />
          {errors.reference_point && (
            <p className="text-xs text-red-600">{errors.reference_point.message}</p>
          )}
        </div>

        {/* Cidade fixa */}
        <div className="space-y-1.5">
          <label htmlFor="addr-city" className="text-sm font-bold text-slate-700">
            Cidade
          </label>
          <input
            id="addr-city"
            type="text"
            readOnly
            value={`${DELIVERY_CITY} - ${DELIVERY_UF}`}
            className={`${inputBase} border-slate-200 bg-slate-50 text-slate-500`}
          />
          <p className="text-xs text-slate-500">Entregamos apenas em Iacanga - SP.</p>
        </div>

        <div className="sticky bottom-0 -mx-4 px-4 pt-3 pb-4 bg-white/95 backdrop-blur border-t border-slate-100">
          <button
            type="submit"
            disabled={isSaving}
            className="w-full min-h-[48px] px-4 bg-[#E59500] hover:bg-[#D48600] active:scale-[0.99] text-white font-bold text-sm rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Salvando...</span>
              </>
            ) : (
              "Salvar endereço"
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
