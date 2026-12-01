import test from "node:test"
import assert from "node:assert/strict"
import {
  maskCep,
  cepDigits,
  isValidCep,
  shouldUseManualFallback,
  describeMapsError,
  parseViaCep,
  isDeliveryCity,
  manualAddressSchema,
  buildManualAddressPayload,
} from "../lib/address-fallback.ts"

const base = {
  cep: "17180-000",
  street: "Rua A",
  number: "10",
  semNumero: false,
  neighborhood: "Centro",
  complement: "Casa",
  semComplemento: false,
  reference_point: "",
}

test("maskCep aplica máscara e ignora letras", () => {
  assert.equal(maskCep("17180000"), "17180-000")
  assert.equal(maskCep("17a18"), "1718")
  assert.equal(maskCep("171800001234"), "17180-000")
  assert.equal(cepDigits("17.180-000"), "17180000")
  assert.equal(isValidCep("17180-00"), false)
})

test("shouldUseManualFallback: chave vazia, authFailed ou erro", () => {
  assert.equal(shouldUseManualFallback({ apiKey: "" }), true)
  assert.equal(shouldUseManualFallback({ apiKey: "  " }), true)
  assert.equal(shouldUseManualFallback({ apiKey: "k", authFailed: true }), true)
  assert.equal(shouldUseManualFallback({ apiKey: "k", error: "BillingNotEnabledMapError" }), true)
  assert.equal(shouldUseManualFallback({ apiKey: "k" }), false)
})

test("describeMapsError não vaza a chave", () => {
  const out = describeMapsError(new Error("fail https://x?key=AIzaSECRET&a=1"))
  assert.ok(!out.includes("AIzaSECRET"))
})

test("parseViaCep", () => {
  assert.equal(parseViaCep({ erro: true }), null)
  assert.deepEqual(
    parseViaCep({ logradouro: "Rua A", bairro: "Centro", localidade: "Iacanga", uf: "sp" }),
    { street: "Rua A", neighborhood: "Centro", city: "Iacanga", state: "SP" }
  )
})

test("isDeliveryCity", () => {
  assert.equal(isDeliveryCity("Iacanga", "SP"), true)
  assert.equal(isDeliveryCity("Bauru", "SP"), false)
})

test("schema: número e complemento obrigatórios salvo checkbox", () => {
  assert.equal(manualAddressSchema.safeParse(base).success, true)
  assert.equal(manualAddressSchema.safeParse({ ...base, number: "" }).success, false)
  assert.equal(manualAddressSchema.safeParse({ ...base, number: "", semNumero: true }).success, true)
  assert.equal(manualAddressSchema.safeParse({ ...base, complement: "" }).success, false)
  assert.equal(manualAddressSchema.safeParse({ ...base, neighborhood: "a" }).success, false)
  assert.equal(manualAddressSchema.safeParse({ ...base, cep: "123" }).success, false)
  assert.equal(manualAddressSchema.safeParse({ ...base, cep: "" }).success, true)
})

test("payload: sem coords => null; S/N; cidade fixa; CEP padrão", () => {
  const p = buildManualAddressPayload({
    ...base,
    cep: "",
    number: "",
    semNumero: true,
    semComplemento: true,
    complement: "",
  })
  assert.equal(p.number, "S/N")
  assert.equal(p.complement, "")
  assert.equal(p.city, "Iacanga")
  assert.equal(p.cep, "17180-000")
  assert.equal(p.latitude, null)
  assert.equal(p.longitude, null)
  assert.equal(p.reference_point, null)
})

test("payload: coords válidas mantidas, inválidas/parciais viram null", () => {
  assert.equal(buildManualAddressPayload(base, { lat: -21.9, lng: -49.0 }).latitude, -21.9)
  assert.equal(buildManualAddressPayload(base, { lat: 999, lng: -49 }).longitude, null)
  assert.equal(buildManualAddressPayload(base, { lat: -21.9, lng: null }).latitude, null)
})
