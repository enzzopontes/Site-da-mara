import { defineConfig, devices } from "@playwright/test"
import path from "node:path"

/**
 * E2E SÓ contra servidor local (porta 3100). Supabase/Mercado Pago/Meta/geocode são FALSOS:
 *  - o `next dev` sobe com env apontando para um host Supabase fictício (e2e-fake.supabase.co);
 *  - server-fetch-guard.cjs reescreve esse host para o mock local e bloqueia qualquer outro fetch externo;
 *  - o navegador é interceptado por page/context.route (ver e2e/support/fixtures.ts).
 * Nenhum segredo real é lido: as variáveis abaixo sobrescrevem .env.local.
 */
const PORT = 3100
const MOCK_PORT = 3199
const BASE_URL = `http://localhost:${PORT}`
const FAKE_SUPABASE_HOST = "e2e-fake.supabase.co"

// Trava dura: nunca apontar o E2E para outra coisa que não localhost.
if (new URL(BASE_URL).hostname !== "localhost") {
  throw new Error("E2E só pode rodar contra localhost.")
}

const guardPath = "./" + path.posix.join("e2e", "support", "server-fetch-guard.cjs")
const nodeOptions = [process.env.NODE_OPTIONS, `--require=${guardPath}`].filter(Boolean).join(" ")

// JWT de formato válido mas FALSO (assinatura inválida), só para passar validações de formato.
const FAKE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6ImUyZSJ9.e2e-fake-signature"

export default defineConfig({
  testDir: "./e2e",
  testMatch: /.*\.spec\.ts/,
  outputDir: "./test-results",
  fullyParallel: false,
  workers: 1, // estado do mock Supabase é compartilhado
  retries: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    ...devices["Pixel 5"],
    viewport: { width: 375, height: 812 },
  },
  projects: [{ name: "chromium-mobile", use: { browserName: "chromium" } }],
  webServer: [
    {
      command: "node e2e/support/mock-supabase-server.mjs",
      url: `http://127.0.0.1:${MOCK_PORT}/__e2e/health`,
      reuseExistingServer: true,
      timeout: 30_000,
      env: { E2E_MOCK_SUPABASE_PORT: String(MOCK_PORT) },
    },
    {
      command: `npx next dev -p ${PORT}`,
      url: BASE_URL,
      reuseExistingServer: false, // nunca reaproveita um dev server real (usaria o Supabase de verdade),
      timeout: 180_000,
      stdout: "pipe",
      stderr: "pipe",
      env: {
        NODE_OPTIONS: nodeOptions,
        E2E_FAKE_SUPABASE_HOST: FAKE_SUPABASE_HOST,
        E2E_MOCK_SUPABASE_ORIGIN: `http://127.0.0.1:${MOCK_PORT}`,
        NEXT_TELEMETRY_DISABLED: "1",
        NEXT_PUBLIC_SUPABASE_URL: `https://${FAKE_SUPABASE_HOST}`,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: FAKE_JWT,
        SUPABASE_SERVICE_ROLE_KEY: FAKE_JWT,
        NEXT_PUBLIC_SITE_URL: BASE_URL,
        NEXT_PUBLIC_MERCADO_PAGO_PUBLIC_KEY: "TEST-e2e-public-key",
        // Vazios de propósito: nenhuma chamada real a MP/Meta/Bark/admin.
        MERCADO_PAGO_ACCESS_TOKEN: "",
        MERCADO_PAGO_WEBHOOK_SECRET: "",
        META_CAPI_ACCESS_TOKEN: "",
        NEXT_PUBLIC_META_PIXEL_ID: "",
        BARK_DEVICE_KEY: "",
        ADMIN_EMAILS: "",
      },
    },
  ],
})
