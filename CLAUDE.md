# CLAUDE.md – Batata Top Delivery (BATATOP)

Documentação técnica do projeto **BATATOP** (Batata Top Delivery): delivery de batatas recheadas, massas, omeletes e saladas em Iacanga - SP, Brasil. Domínio em produção: `batatatopiacanga.com.br`.

---

## 1. Overview
- **Domínio de Negócio**: Food delivery / retirada, com adicionais, cupons, fidelidade e campanhas.
- **Público**: clientes finais (loja/cardápio/checkout) e operadores (painel `/admin`).
- **Estágio**: Produção. Banco Supabase real, pagamentos reais (Mercado Pago), progressão de pedidos e horário da loja no banco (`pg_cron`), push para admins, Meta Pixel + Conversions API.

---

## 2. Tech Stack
Versões reais do `package.json`:
- **Framework**: Next.js `16.4.6` (App Router), React `19.2.0`, TypeScript `^5`.
- **Estilo**: Tailwind CSS `^4.1.9` (sintaxe v4: `@import "tailwindcss"` + `@theme`), `tw-animate-css`, `tailwindcss-animate`, shadcn/ui (Radix), `lucide-react`, `sonner`, `vaul`, `embla-carousel-react`, `recharts`.
- **Formulários/Validação**: `react-hook-form`, `zod` `^4`, `@hookform/resolvers`.
- **Banco & Auth**: Supabase (`@supabase/supabase-js` `2.90.0`, `@supabase/ssr` `0.8.0`), PostgreSQL com RLS, `pg_cron`. Imagens no **Supabase Storage**.
- **Pagamentos**: Mercado Pago (Pix, cartão, parcelas, preferência, cartões salvos, webhook).
- **Mapas/Endereço**: OpenStreetMap + Leaflet (sem Google; área só Iacanga - SP em `lib/delivery-area.ts`), geocode via rota própria (`/api/geocode/*`), deep link Waze (`lib/waze.ts`).
- **Notificações para admins**: Bark (iOS, `api.day.app`) e Expo Push (`exp.host`). *CallMeBot/WhatsApp foi removido.*
- **Marketing/Analytics**: Meta Pixel (client) + Meta Conversions API (Purchase server-side, dedup por `event_id` = id do pedido), `@vercel/analytics`.
- **Impressão Térmica**: ESC/POS via Web Bluetooth / WebUSB (`lib/thermal-printer.ts`, Kapbom KA-1445 58mm).
- **Hospedagem**: Vercel (deploy contínuo via GitHub).

---

## 3. Project Structure

```text
Site-da-mara/
├── app/
│   ├── admin/                 # Painel: pedidos, produtos, categorias, cupons, promocoes, campanhas,
│   │                          #   caixa, feedbacks, imagens, administradores
│   ├── api/
│   │   ├── admin/             # coupons, products, images/migrate-webp-refs (server-side, admin only)
│   │   ├── bark/              # Push Bark para admins
│   │   ├── cron/store-status/ # DESATIVADO (410) – horário da loja roda no pg_cron
│   │   ├── feedbacks/public/  # Feedbacks públicos
│   │   ├── geocode/           # search / reverse (proxy de geocodificação, rate limit próprio)
│   │   ├── images/[id]/       # Legado: serve imagens base64 antigas da tabela uploaded_images
│   │   ├── mercadopago/       # pix, pix-status, card-payment, installments, preference,
│   │   │                      #   customer, cards, save-card, delete-card, webhook
│   │   ├── meta/purchase/     # Meta CAPI (Purchase)
│   │   ├── notify-new-order/  # Dispara Bark + Expo Push ao criar pedido
│   │   ├── orders/progress/   # DESATIVADO (410) – progressão roda no pg_cron
│   │   └── user/              # export-data, delete-data (LGPD)
│   ├── auth/callback/         # Callback OAuth Supabase
│   ├── cardapio/ carrinho/ cart/ checkout/ cupons/ selecionar-endereco/
│   ├── pedidos/ pedidos/[id]/ # Histórico e acompanhamento
│   ├── perfil/ (pagamentos, seguranca) meus-dados/ notificacoes/ excluir-conta/
│   ├── login/ cadastro/ reset-password/ setup-required/
│   ├── ajuda/ contato/ sobre/ seguranca/ privacidade/ termos/ reembolso/
│   ├── layout.tsx             # Providers globais (Auth, Cart, Theme, Sonner), Meta Pixel
│   └── page.tsx               # Home (grid configurável, banners, destaques)
├── components/
│   ├── ui/                    # shadcn/ui
│   ├── admin/                 # Busca do header admin, categorias
│   ├── checkout/              # Steps (itens, entrega, pagamento), cart sheet, payment modal
│   ├── payment/               # Wizard de cartão, bandeiras
│   ├── MapAddressPicker/ address-selection/ coupons/ notifications/ skeletons/
│   └── header, footer, hero, category-bar, product-card, pix-payment-box, meta-pixel, ...
├── hooks/                     # use-coupons, use-loyalty, use-payment-cards, use-current-location,
│                              #   use-map-geocoding, use-keyboard-viewport, use-unread-notifications, use-mobile
├── lib/
│   ├── supabase/              # client, server, service (service role), route-auth,
│   │                          #   admin.ts (client), admin-server.ts (server-only), types.ts
│   ├── *-manager.ts           # Singletons: orders, store-status, wait-time, cupons, adicionais,
│   │                          #   addresses, banners, loyalty, image-upload
│   ├── products-db*.ts categories-*.ts  # Catálogo (server/client)
│   ├── orders-config.ts orders-progression.ts order-mapper.ts order-status-helpers.ts
│   ├── coupon-rules.ts coupon-templates.ts home-grid-layout.ts category-icons.ts
│   ├── mercado-pago-client.ts meta-pixel.ts meta-capi.ts meta-capi-client.ts
│   ├── bark-service.ts push-notifications.ts maps-service.ts waze.ts thermal-printer.ts
│   ├── security-*.ts/.mjs     # auth, csrf, transport (CSP), validation, logger (.mjs usados nos testes)
│   ├── rate-limit.ts          # Rate limit distribuído (RPC) com fallback em memória
│   └── schemas/ validation.ts secure-random.ts product-image-*.ts
├── public/                    # assets/icones3d, products (imagens locais)
├── scripts/                   # SQL 001 → 036 + scripts Node (migrate-products-to-storage, sync-product-webp-names)
├── tests/                     # Testes node:test (*.test.mjs): segurança, red team, cupons, waze, naming
├── proxy.ts                   # Middleware: CSP com nonce, rate limit, guards de rota, refresh de sessão
├── next.config.mjs            # ignoreBuildErrors: false, headers de segurança, remotePatterns
└── .env.example               # Lista de variáveis
```

---

## 4. Setup & Commands
```bash
npm install
npm run dev        # next dev
npm run build      # next build
npm run start
npm run lint       # = tsc --noEmit (checagem de tipos, não ESLint)
npm test           # node --test tests/**/*.test.mjs
npm run test:e2e:install  # 1x: baixa o chromium do Playwright
npm run test:e2e   # E2E Playwright (mobile 375x812), sobe next dev na porta 3100
```

### Banco de Dados
Sem ORM nem Supabase CLI configurado. Rodar os SQL de `/scripts` em ordem no editor SQL do Supabase (`001` → `039`). Obs.: existem dois `010_*` (`010_add_address_map_columns.sql` e `010_fix_rls_for_anonymous_orders.sql`). Novas mudanças de schema = novo arquivo numerado (`040_...sql`). Antes de aplicar em produção: ler o estado real por SELECT e fazer dry-run em transação revertida (padrão usado nas `037`–`039`).

Marcos importantes:
- `011` / `013`: coluna `profiles.role`, trigger `protect_profiles_role`, RPCs `admin_add_admin`/`admin_remove_admin` restritas aos donos.
- `012` / `028`: horário da loja e tempo de espera via `pg_cron`; Pix atômico.
- `014` / `016`: isolamento de pedidos; insert direto em `orders` bloqueado (pedido nasce pela RPC `create_order`).
- `015` / `029` / `035`: escrita de catálogo só para admin; RLS de cupons/fidelidade; `is_admin()` unificado.
- `019` / `027`: fidelidade, LGPD, pedido mínimo.
- `030`–`034`: categorias dinâmicas, layout do grid da home, barra de categorias, escala de ícones.
- `036`: rate limit distribuído (`check_rate_limit`).
- `037`: corrige o bypass `CURRENT_USER` em funções SECURITY DEFINER (`protect_profiles_role`, `merge_order_metadata`, `dispatch_admin_new_order_push`); helper `is_privileged_caller()`; `apply_payment_result` só para `service_role`. **Nunca autorize por `CURRENT_USER` dentro de SECURITY DEFINER** (sempre é o dono da função).
- `038`: cupom com limite por usuário conta pedidos online `awaiting_payment`; máx. 10 tentativas de cartão por usuário/hora (`reserve_card_payment_attempt`); `delete_order_admin` por `is_admin()`; `handle_new_user` só dá admin com e-mail confirmado.
- `039`: rastreio de entrega (`delivery_tracking`) só para quem tem pedido em rota listado em `active_order_ids`; limite de cartão por horário da tentativa (`reserved_at`).

---

## 5. Environment Variables
Fonte: `.env.example` + uso real no código.

| Variável | Escopo | Descrição |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Público | URL do projeto Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Público | Anon key (client). |
| `SUPABASE_SERVICE_ROLE_KEY` | Privado | Bypass de RLS; só em rotas/server actions. |
| `MERCADO_PAGO_ACCESS_TOKEN` | Privado | Token da API Mercado Pago. |
| `MERCADO_PAGO_WEBHOOK_SECRET` | Privado | Validação de assinatura do webhook MP. |
| `NEXT_PUBLIC_MERCADO_PAGO_PUBLIC_KEY` | Público | Public key para tokenizar cartão no client. |
| `NEXT_PUBLIC_SITE_URL` | Público | URL base (redirects de OAuth/senha). |
| `ADMIN_EMAILS` | Privado | E-mails admin (CSV), lido só em `lib/supabase/admin-server.ts`. |
| `BARK_DEVICE_KEY` | Privado | Chave do dispositivo Bark (push iOS para admin). |
| `NEXT_PUBLIC_META_PIXEL_ID` | Público | ID do Meta Pixel. |
| `META_CAPI_ACCESS_TOKEN` | Privado | Token da Conversions API. |
| `META_CAPI_TEST_EVENT_CODE` | Privado | Opcional: código de teste no Events Manager. |
| `META_GRAPH_API_VERSION` | Privado | Opcional: versão da Graph API. |

Removidas: `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` e `GOOGLE_MAPS_API_KEY` (o mapa agora é OpenStreetMap, sem Google), `SISTER_WHATSAPP_NUMBER`, `CALLMEBOT_API_KEY`, `NEXT_PUBLIC_ADMIN_EMAILS`. `NEXT_PUBLIC_BARK_DEVICE_KEY` está no `.env.example` mas não é usada no código.

---

## 6. Architecture & Design Decisions

### Fluxo de dados
1. **Client → Supabase**: leitura pública e dados do próprio usuário via `getSupabaseBrowserClient()` (RLS protege).
2. **Client → `/app/api/*`**: tudo que precisa de segredo (Mercado Pago, Meta CAPI, Bark/Expo, service role, geocode).
3. **Managers** (`lib/*-manager.ts`): singletons que encapsulam acesso ao banco e mapeiam `snake_case` → `camelCase`.

### Pedidos
- Criação **somente via RPC `create_order`** (`ordersManager`); insert direto bloqueado por RLS (`016`).
- Progressão `pending → preparing → ready → delivered` roda **no banco via `pg_cron`**. As rotas `/api/orders/progress` e `/api/cron/store-status` retornam 410. Base de tempo: `metadata.paid_at ?? created_at`; parâmetros em `lib/orders-config.ts`.
- Após criar pedido: `/api/notify-new-order` dispara Bark + Expo Push para admins; Purchase vai ao Meta pelo Pixel e pela CAPI (`/api/meta/purchase` e webhook MP), deduplicado pelo id do pedido.

### Tempo de espera e loja
- `waitTimeManager` (tabela `wait_time_state`): base 15 min, +5 min por pedido recente, decai após 10 min.
- `storeStatusManager`: aberto/fechado; abertura/fechamento automático via `pg_cron` (`012`).

### Imagens
- Produtos: Supabase Storage, bucket `Products` (nomes `.webp` padronizados por `lib/product-image-naming.ts`; sync em `lib/product-image-sync-server.ts` e `scripts/sync-product-webp-names.mjs`).
- Ícones de categoria: bucket `category-icons`.
- `/api/images/[id]`: legado, serve base64 antigo de `uploaded_images` (aceita só UUID ou id legado).

### Segurança
- **`proxy.ts`**: CSP com nonce por request (`lib/security-transport`), rate limit (60 req/min `/api/*`, 180 webhook MP, chave separada para geocode, 25 req/min `/login`, `/cadastro`, `/auth/*`), bloqueio de `/admin` e `/api/admin/*` para não-admin, rotas protegidas de usuário (`/pedidos/*`, `/perfil/*`, `/meus-dados`, `/checkout`) → redirect `/login?returnUrl=...`.
- **Rate limit** (`lib/rate-limit.ts`): `checkRateLimitDistributed` usa RPC `check_rate_limit` (`036`) com fallback em memória.
- **CSRF**: `assertSameOriginForCookieAuth` (`lib/security-csrf.ts`) nas rotas autenticadas por cookie.
- **Auth em rotas**: `authenticateRequestUser` (`lib/supabase/route-auth.ts`).
- **Headers globais** em `next.config.mjs` (X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy).
- **LGPD**: export/exclusão de dados em `/api/user/*`, página `/excluir-conta`, consentimento de cookies.

### Administradores
- Client: `isAdminUser(user)` de `lib/supabase/admin.ts` (checa `app_metadata.role === "admin"`); `isAdmin(userId)` confirma em `profiles.role`.
- Server: `isAdminUser(user)` de `lib/supabase/admin-server.ts` (`server-only`, também aceita `ADMIN_EMAILS` com e-mail confirmado). **Em rotas API use sempre o de `admin-server`.**
- Donos (únicos que gerenciam admins em `/admin/administradores` e nas RPCs): `enzzobaraldo2008@gmail.com`, `maraysis9010@gmail.com`.
- Trigger `protect_profiles_role` impede elevação de privilégio pelo client.

---

## 7. Code Conventions
- Arquivos de componente em kebab-case, componente em PascalCase.
- `/lib` em kebab-case, singletons em camelCase (`export const ordersManager = new OrdersManager()`).
- Banco em `snake_case`; mapeamento para camelCase nos managers/mappers (`order-mapper.ts`).
- Tipos do banco em `lib/supabase/types.ts`.
- Estilo só com Tailwind v4; tokens/cores `oklch` em `app/globals.css` (`@theme`). Paleta: âmbar dourado (primário) + terracota/vermelho (acento).
- Módulos de segurança têm versão `.mjs` espelhada (consumida pelos testes); mantenha `.ts` e `.mjs` em sincronia.
- Commits: mensagens curtas em português (ex: `admin mobile compacto`, `meta conversions api (purchase server-side) e pixel novo`).

---

## 8. Testing Strategy
- Runner nativo `node:test` (`npm test`), arquivos em `tests/*.test.mjs`: suíte de segurança por fases (`phase1`–`phase7`), red team (`redteam-batch1`–`5`), open redirect, pedidos malformados, cupom com pedido mínimo, naming de imagens, navegação Waze.
- **E2E (`npm run test:e2e`)**: Playwright/chromium em `e2e/*.spec.ts`, config em `playwright.config.ts`. Roda SÓ em `http://localhost:3100` (webServer, `reuseExistingServer`). Nunca usa produção, conta real nem pagamento real.
  - Supabase é falso: `next dev` sobe com `NEXT_PUBLIC_SUPABASE_URL=https://e2e-fake.supabase.co` (sobrescreve `.env.local`); `e2e/support/server-fetch-guard.cjs` (NODE_OPTIONS) reescreve esse host para o mock local `e2e/support/mock-supabase-server.mjs` (porta 3199) e BLOQUEIA qualquer outro fetch externo do servidor. No navegador, `page.route()` (`e2e/support/fixtures.ts`) manda o Supabase falso ao mock e aborta tudo fora de localhost (tiles OSM, ViaCEP e geocode têm resposta fixa). Segredos do MP/Meta/Bark ficam vazios.
  - Nenhum código de produção tem modo de teste; a rota real `/api/user/delete-data` roda, mas o backend é o mock (nada real é apagado).
  - Cobre: home 375px, cardápio, endereço/mapa/CEP, carrinho→pagamento (sem pagar), login OTP, exclusão de conta (sessão recente sem senha; antiga exige código novo).
  - Requer a porta 3100 livre e que não haja outro `next dev` usando a mesma pasta `.next`. `test-results/` e `playwright-report/` estão no `.gitignore`.
- Sem E2E de admin e de pagamento real: validar manualmente em `npm run dev` ou preview da Vercel.

---

## 9. Constraints & Guardrails
- 🚫 Nunca usar `SUPABASE_SERVICE_ROLE_KEY`, `MERCADO_PAGO_ACCESS_TOKEN`, `META_CAPI_ACCESS_TOKEN`, `BARK_DEVICE_KEY` ou `ADMIN_EMAILS` em arquivos `"use client"`. Código server-only importa `server-only`.
- 🚫 Não commitar `.env` / `.env.local`.
- ⚠️ `typescript.ignoreBuildErrors: false`: build da Vercel falha com erro de tipo. Rode `npm run lint` (`tsc --noEmit`) antes do push.
- ⚠️ Não reative timers/rotas de progressão no Node: progressão e horário da loja são do `pg_cron`.
- ⚠️ Pedidos só via RPC `create_order`; não inserir em `orders` direto.
- ⚠️ Admin: use os helpers de `lib/supabase/admin*.ts`; não chumbe e-mails nas telas.

---

## 10. Guidance for AI Assistants

### Ordem de investigação
1. Tipos: `lib/supabase/types.ts`.
2. Acesso a dados: `lib/*-manager.ts`, `lib/*-db*.ts`. Não criar cliente Supabase ad-hoc se já existir manager/helper.
3. Schema/RLS: último script relevante em `/scripts`.
4. Estilo: `app/globals.css`. Não usar cores arbitrárias fora da paleta.

### Check-list antes de propor código/PR
- [ ] Nova dependência? Justifique.
- [ ] Componente client tem `"use client"`? Segredo não vazou para o client?
- [ ] Mudou schema? Criou `scripts/0NN_*.sql`?
- [ ] `npm run lint` e `npm test` passam?
- [ ] Mexeu em checkout/pedido? Testou criação do pedido, notificação Bark/Expo e evento Purchase (Pixel + CAPI)?

---

## 11. Onde ver erros (checklist do dono)
- **Painel de saúde**: `/admin/saude` (menu "Saúde do Sistema"). Cartões verdes = ok; vermelhos = olhar os pedidos listados. Usa a RPC `admin_health_report` (`scripts/041`), só admin.
- **Vercel**: projeto → *Logs* (filtre por *Error*) e *Deployments* (build vermelho = deploy falhou).
- **Supabase**: *Logs & Analytics* → API / Postgres / Auth; *Advisors* → Security e Performance.
- **Mercado Pago**: painel → *Webhooks* → histórico de notificações (falhas de entrega).
