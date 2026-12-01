import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import {
  IACANGA_CENTER,
  IACANGA_BBOX,
  IACANGA_MAP_BOUNDS,
  MAP_MIN_ZOOM,
  MAP_MIN_POSITION_ZOOM,
  isInsideDeliveryBbox,
  isInsideBounds,
  isIacangaSP,
  decidePinConfirmation,
  isOutOfAreaDecision,
  shouldAbandonMap,
  expandBounds,
} from "../lib/delivery-area.ts"

test("centro de Iacanga fica dentro do bbox", () => {
  assert.equal(isInsideDeliveryBbox(IACANGA_CENTER.lat, IACANGA_CENTER.lng), true)
})

test("bbox: Bauru, Sao Paulo e Gulf of Guinea ficam fora", () => {
  assert.equal(isInsideDeliveryBbox(-22.3147, -49.0587), false) // Bauru
  assert.equal(isInsideDeliveryBbox(-23.55, -46.63), false) // São Paulo
  assert.equal(isInsideDeliveryBbox(0, 0), false)
})

test("bbox rejeita entradas inválidas", () => {
  assert.equal(isInsideDeliveryBbox(NaN, -49), false)
  assert.equal(isInsideDeliveryBbox(undefined, undefined), false)
  assert.equal(isInsideDeliveryBbox("-21.89", "-49.02"), false)
})

test("limites do mapa têm margem de 10% e contêm o bbox", () => {
  const w = IACANGA_BBOX.east - IACANGA_BBOX.west
  assert.ok(Math.abs(IACANGA_BBOX.west - IACANGA_MAP_BOUNDS.west - w * 0.1) < 1e-9)
  assert.equal(isInsideBounds(IACANGA_BBOX.south, IACANGA_BBOX.west, IACANGA_MAP_BOUNDS), true)
  assert.equal(isInsideBounds(IACANGA_MAP_BOUNDS.north + 0.001, -49, IACANGA_MAP_BOUNDS), false)
  const e = expandBounds({ south: 0, north: 10, west: 0, east: 10 }, 0.5)
  assert.deepEqual(e, { south: -5, north: 15, west: -5, east: 15 })
})

test("zoom: minZoom mostra a cidade e posicionamento usa zoom >= 15", () => {
  assert.ok(MAP_MIN_ZOOM >= 10 && MAP_MIN_ZOOM <= 13)
  assert.ok(MAP_MIN_POSITION_ZOOM >= 15)
})

test("isIacangaSP aceita variações e rejeita outras cidades/UF", () => {
  assert.equal(isIacangaSP("Iacanga", "SP"), true)
  assert.equal(isIacangaSP(" iacanga ", "São Paulo"), true)
  assert.equal(isIacangaSP("Bauru", "SP"), false)
  assert.equal(isIacangaSP("Iacanga", "MG"), false)
  assert.equal(isIacangaSP("", ""), false)
})

const inside = { lat: IACANGA_CENTER.lat, lng: IACANGA_CENTER.lng }

test("pino em Iacanga com reverse Iacanga/SP confirma", () => {
  assert.deepEqual(decidePinConfirmation({ ...inside, city: "Iacanga", state: "SP" }), { ok: true })
})

test("pino fora do bbox bloqueia mesmo se o reverse disser Iacanga", () => {
  const d = decidePinConfirmation({ lat: -22.31, lng: -49.05, city: "Iacanga", state: "SP" })
  assert.deepEqual(d, { ok: false, reason: "out_of_bbox" })
  assert.equal(isOutOfAreaDecision(d), true)
})

test("pino dentro do bbox mas reverse devolve outra cidade bloqueia", () => {
  const d = decidePinConfirmation({ ...inside, city: "Ibitinga", state: "SP" })
  assert.deepEqual(d, { ok: false, reason: "out_of_city" })
  assert.equal(isOutOfAreaDecision(d), true)
})

test("resolvendo e falha de geocode não contam como fora da área", () => {
  const r = decidePinConfirmation({ ...inside, isResolving: true })
  assert.deepEqual(r, { ok: false, reason: "resolving" })
  assert.equal(isOutOfAreaDecision(r), false)
  const f = decidePinConfirmation({ ...inside, geocodeFailed: true })
  assert.deepEqual(f, { ok: false, reason: "geocode_failed" })
  assert.equal(isOutOfAreaDecision(f), false)
  assert.equal(isOutOfAreaDecision({ ok: true }), false)
})

test("shouldAbandonMap: só quando nenhum tile carregou e há erros suficientes", () => {
  assert.equal(shouldAbandonMap({ loaded: 0, errors: 6 }), true)
  assert.equal(shouldAbandonMap({ loaded: 0, errors: 3 }), false)
  assert.equal(shouldAbandonMap({ loaded: 4, errors: 20 }), false)
})

test("reverse geocode: sem tier Google, ordem Photon > Nominatim > BigDataCloud", () => {
  const src = readFileSync(new URL("../app/api/geocode/reverse/route.ts", import.meta.url), "utf8")
  assert.equal(/google/i.test(src), false, "reverse não pode citar Google")
  const iPhoton = src.indexOf("photon.komoot.io/reverse")
  const iNom = src.indexOf("nominatim.openstreetmap.org/reverse")
  const iBdc = src.indexOf("api.bigdatacloud.net")
  assert.ok(iPhoton > 0 && iPhoton < iNom && iNom < iBdc)
  assert.ok(src.includes('source: "photon" | "nominatim" | "bigdatacloud"'))
})

test("fluxo de endereço não carrega Google Maps nem CSP libera maps.googleapis", () => {
  const flow = readFileSync(new URL("../components/MapAddressPicker/AddressFlow.tsx", import.meta.url), "utf8")
  assert.equal(/google\.maps|@vis\.gl|APIProvider|gm_authFailure/.test(flow), false)
  for (const f of ["../lib/security-transport.ts", "../lib/security-transport.mjs"]) {
    const csp = readFileSync(new URL(f, import.meta.url), "utf8")
    assert.equal(csp.includes("maps.googleapis.com"), false)
    assert.ok(csp.includes("tile.openstreetmap.org"))
  }
})
