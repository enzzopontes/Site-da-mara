"use client"

import Link from "next/link"
import Image from "next/image"
import { HelpHeaderB } from "@/components/help-header-b"
import { DesktopHeaderB, DesktopFooterB } from "@/components/desktop-b-chrome"
import { 
  ArrowLeft, 
  RotateCcw, 
  Calendar, 
  ShieldCheck, 
  Clock, 
  AlertCircle, 
  HelpCircle, 
  CheckCircle2, 
  Phone, 
  Mail, 
  MapPin 
} from "lucide-react"

export default function ReembolsoPage() {
  return (
    <div className="min-h-screen bg-[#F7F4EF] lg:bg-b-cream text-[#1F1B16] lg:text-b-ink flex flex-col justify-between py-8 px-4 sm:px-6 lg:p-0 lg:font-b-body antialiased selection:bg-[#E3A008] lg:selection:bg-b-yellow selection:text-white max-lg:p-0 max-lg:justify-start max-lg:bg-b-cream max-lg:text-b-ink max-lg:font-b-body">
      {/* Redesign B (< 1024px): topo vermelho com voltar (port de Batatop-app HelpHeaderB) */}
      <HelpHeaderB title="Reembolso" as="p" backHref="/" backLabel="Voltar para a página inicial" />
      {/* Botão de Retorno */}
      {/* Redesign B desktop (>= 1024px): header "queijo derretido" */}
      <DesktopHeaderB />
      <div className="max-w-3xl w-full mx-auto mb-4 max-lg:hidden lg:max-w-[1440px] lg:px-8 xl:px-16 lg:mt-10 lg:mb-5">
        <Link 
          href="/" 
          className="inline-flex items-center gap-1 text-[13px] font-extrabold text-[#4B453F] lg:text-b-red hover:text-[#1F1B16] lg:hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded-lg px-2 py-1"
          aria-label="Voltar para a página inicial"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Voltar para o Início
        </Link>
      </div>

      <main className="w-full max-w-3xl mx-auto my-auto lg:max-w-[1440px] lg:px-8 xl:px-16 lg:my-0 lg:pb-20 max-lg:px-5 max-lg:pt-1.5 max-lg:my-0" role="main">
        <div className="bg-white rounded-2xl shadow-lg border border-[#E8E2D9] lg:border-0 lg:rounded-none lg:bg-transparent lg:shadow-none p-6 lg:p-0 lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-x-6 transition-all max-lg:rounded-[20px] max-lg:border-0 max-lg:shadow-b-card max-lg:p-5">
          
          {/* Cabeçalho */}
          <header className="text-center mb-10 pb-8 border-b border-[#E8E2D9] lg:border-(--b-border) lg:col-span-2 lg:text-left lg:border-b-0 lg:mb-6 lg:pb-0 max-lg:mb-8 max-lg:pb-6 max-lg:border-(--b-border)">
            <Link 
              href="/" 
              className="inline-block relative w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-3 lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded-full"
              aria-label="Ir para a página inicial da Batata Top"
            >
              <Image
                src="/brand/logo.png"
                alt="Batata Top Delivery"
                fill
                className="object-contain"
                priority
              />
            </Link>
            <h1 className="text-2xl font-extrabold text-[#1F1B16] lg:text-b-ink lg:font-b-display lg:font-black lg:text-[40px] lg:leading-[48px] tracking-tight max-lg:font-b-display max-lg:font-black max-lg:text-[24px] max-lg:leading-[30px] max-lg:tracking-[-0.3px] max-lg:text-b-ink">
              Política de Cancelamento, Troca e Reembolso
            </h1>
            <p className="text-xs font-bold text-[#B45309] lg:text-b-ink-secondary lg:normal-case lg:tracking-normal lg:font-semibold lg:text-[13px] uppercase tracking-wider mt-1.5 max-lg:font-black max-lg:text-b-red max-lg:leading-4">
              BatataTop Delivery • 66.599.795 QUEILA LAIS MARQUES DA SILVA • CNPJ: 66.599.795/0001-04
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 mt-4 lg:justify-start lg:gap-2 lg:mt-3 text-xs text-[#4B453F] lg:text-b-ink-secondary font-semibold">
              <span className="inline-flex items-center gap-1.5 bg-[#F7F4EF] lg:bg-b-yellow lg:text-b-ink lg:font-extrabold px-3 py-1.5 rounded-full border border-[#E8E2D9] lg:border-transparent max-lg:bg-b-cream max-lg:border-(--b-border)">
                <Calendar className="w-3.5 h-3.5 text-[#B45309] lg:text-b-red max-lg:text-b-red lg:hidden" aria-hidden="true" />
                Vigência: Atualizado em 4 de novembro de 2026
              </span>
              <span className="inline-flex items-center gap-1.5 bg-[#F7F4EF] lg:bg-b-yellow lg:text-b-ink lg:font-extrabold px-3 py-1.5 rounded-full border border-[#E8E2D9] lg:border-transparent max-lg:bg-b-cream max-lg:border-(--b-border)">
                <MapPin className="w-3.5 h-3.5 text-[#B45309] lg:text-b-red max-lg:text-b-red lg:hidden" aria-hidden="true" />
                Operação: Iacanga - SP
              </span>
            </div>
          </header>

          {/* Redesign B desktop (Figma 68:2/68:437/68:864): índice "Nesta página" + conteúdo em card */}
          <nav aria-label="Nesta página" className="hidden lg:block lg:col-start-1 lg:row-start-2 lg:sticky lg:top-44 rounded-[24px] bg-white p-5 shadow-b-card">
            <p className="mb-3 text-[11px] font-extrabold uppercase tracking-wider text-b-ink-muted">Nesta página</p>
            <ul className="space-y-2.5 text-[13px] font-semibold leading-[18px] text-b-ink-secondary">
              <li><a href="#secao-0" className="text-b-red font-extrabold transition-colors">Direito de Arrependimento e Natureza dos Produtos Alimentícios</a></li>
              <li><a href="#secao-1" className="hover:text-b-red transition-colors">1. Cancelamento Antes do Início da Produção</a></li>
              <li><a href="#secao-2" className="hover:text-b-red transition-colors">2. Pedidos em Produção ou em Rota de Entrega</a></li>
              <li><a href="#secao-3" className="hover:text-b-red transition-colors">3. Produtos Avariados, Incorretos ou Não Entregues (Art. 18 do CDC)</a></li>
              <li><a href="#secao-4" className="hover:text-b-red transition-colors">4. Formas e Prazos Operacionais de Restituição</a></li>
              <li><a href="#secao-5" className="hover:text-b-red transition-colors">5. Como Acionar o Suporte</a></li>
            </ul>
          </nav>
          <div className="contents lg:block lg:col-start-2 lg:row-start-2 lg:rounded-[28px] lg:bg-white lg:p-8 lg:shadow-b-card">

          {/* Destaque Legal Art. 49 CDC */}
          <section id="secao-0" className="lg:scroll-mt-48 mb-10 p-5 rounded-2xl bg-[#FFFBF0] border border-[#FDE68A] lg:bg-transparent lg:border-0 lg:p-0 lg:mb-6 text-sm leading-relaxed text-[#1F1B16] lg:text-b-ink max-lg:mb-8 max-lg:p-4 max-lg:rounded-[20px] max-lg:bg-[#FFF0C2] max-lg:border-0 max-lg:text-b-ink">
            <div className="flex items-start gap-3">
              <div className="lg:hidden p-2 bg-[#B45309] text-white rounded-xl shrink-0 mt-0.5 shadow-sm max-lg:bg-b-red max-lg:rounded-full max-lg:shadow-none" aria-hidden="true">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div className="space-y-2">
                <h2 className="font-extrabold text-base text-[#1F1B16] lg:text-b-ink lg:font-b-display lg:font-black lg:text-[26px] lg:leading-8 lg:mb-3 max-lg:font-b-display max-lg:font-black max-lg:text-b-ink">
                  Direito de Arrependimento e Natureza dos Produtos Alimentícios
                </h2>
                <p className="text-[#4B453F] lg:text-b-ink-secondary">
                  Nos termos do <strong>Artigo 49 do Código de Defesa do Consumidor (CDC)</strong>, o consumidor tem o direito de desistir da contratação em até 7 (sete) dias corridos após a contratação ou recebimento de produtos adquiridos fora do estabelecimento comercial físico.
                </p>
                <p className="text-[#4B453F] lg:text-b-ink-secondary">
                  Todavia, em razão da <strong>natureza perecível e do preparo imediato e personalizado sob demanda</strong> de refeições quentes, alimentos prontos para consumo e bebidas, o exercício do direito de cancelamento sujeita-se às diretrizes operacionais e legais discriminadas abaixo, resguardando sempre o consumidor contra qualquer vício, avaria ou desconformidade na entrega.
                </p>
              </div>
            </div>
          </section>

          {/* Conteúdo Detalhado */}
          <div className="space-y-10 text-sm leading-relaxed text-[#4B453F] lg:text-b-ink-secondary max-lg:space-y-8 max-lg:text-[14px] max-lg:leading-[21px] max-lg:font-semibold max-lg:text-b-ink-secondary">

            {/* 1. Cancelamento Antes do Início do Preparo */}
            <section id="secao-1" className="lg:scroll-mt-48 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <Clock className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  1. Cancelamento Antes do Início da Produção
                </h2>
              </div>
              <p>
                Enquanto o pedido estiver no status de <strong>"Aguardando Confirmação"</strong> ou <strong>"Pendente"</strong> e a cozinha da <strong>BatataTop Delivery</strong> ainda não tiver iniciado o preparo ou selecionado insumos perecíveis dedicados, o cancelamento poderá ser solicitado de forma imediata pelo aplicativo ou pelo canal de atendimento, ensejando <strong>estorno integral (100%)</strong> do valor despendido, inclusive taxas de entrega eventualmente pagas.
              </p>
            </section>

            {/* 2. Pedidos em Preparo ou Rota de Entrega */}
            <section id="secao-2" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#C1440E] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FDE3E1] max-lg:text-b-red" aria-hidden="true">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  2. Pedidos em Produção ou em Rota de Entrega
                </h2>
              </div>
              <p>
                Após a confirmação e o ingresso do pedido na fase de <strong>"Em Preparo"</strong> ou <strong>"Saiu para Entrega"</strong>, não será admitido o cancelamento imotivado, considerando o descarte forçado de gênero alimentício perecível produzido exclusivamente para o pedido em questão.
              </p>
              <p>
                <strong>Exceção de Responsabilidade do Estabelecimento:</strong> Caso haja atraso manifestamente excessivo e não justificado imputável unicamente ao estabelecimento (superior ao dobro do tempo estimado comunicado no momento da compra) ou impossibilidade material de atendimento, o consumidor terá direito à desistência com restituição total e imediata dos valores pagos.
              </p>
            </section>

            {/* 3. Vício, Produto Incorreto, Avaria ou Falta de Item */}
            <section id="secao-3" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#27AE60] border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#E3F2E8] max-lg:text-b-green" aria-hidden="true">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  3. Produtos Avariados, Incorretos ou Não Entregues (Art. 18 do CDC)
                </h2>
              </div>
              <p>
                Garantimos a reposição ou o reembolso nas seguintes hipóteses devidamente comunicadas em até 2 (duas) horas após o recebimento:
              </p>
              <ul className="list-disc pl-5 space-y-2 marker:text-[#B45309] lg:marker:text-b-red max-lg:marker:text-b-red">
                <li>Item divergente do pedido realizado (recheio trocado, item faltante, bebida trocada);</li>
                <li>Embalagem violada ou refeição imprópria para o consumo;</li>
                <li>Não entrega da encomenda no endereço cadastrado por falha logística comprovada do estabelecimento ou entregador credenciado.</li>
              </ul>
              <p>
                Nestes casos, o cliente poderá optar, à sua livre escolha, por: <strong>(i) reenvio imediato do item correto sem custo adicional</strong>; <strong>(ii) cupom de crédito integral para compra futura</strong>; ou <strong>(iii) reembolso financeiro correspondente</strong>.
              </p>
            </section>

            {/* 4. Meios e Prazos de Restituição */}
            <section id="secao-4" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  4. Formas e Prazos Operacionais de Restituição
                </h2>
              </div>
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-[#FAFAF8] lg:bg-b-cream border border-[#E8E2D9] lg:border-(--b-border) space-y-2 max-lg:bg-b-cream max-lg:border-(--b-border) max-lg:rounded-[14px]">
                  <p className="font-bold text-[#1F1B16] lg:text-b-ink">Pagamentos via PIX:</p>
                  <p className="text-xs sm:text-sm">
                    Estorno processado diretamente na chave de origem ou conta corrente do pagador intermediado pelo Mercado Pago, efetuado em até 24 (vinte e quatro) horas úteis após a aprovação formal do cancelamento.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAFAF8] lg:bg-b-cream border border-[#E8E2D9] lg:border-(--b-border) space-y-2 max-lg:bg-b-cream max-lg:border-(--b-border) max-lg:rounded-[14px]">
                  <p className="font-bold text-[#1F1B16] lg:text-b-ink">Pagamentos via Cartão de Crédito:</p>
                  <p className="text-xs sm:text-sm">
                    A notificação de cancelamento é enviada à adquirente/operadora do cartão em até 48 (quarenta e oito) horas. O crédito efetivo na fatura depende dos prazos da administradora do cartão do cliente, ocorrendo comumente entre 1 (uma) e 2 (duas) faturas subsequentes.
                  </p>
                </div>
              </div>
            </section>

            {/* 5. Como Solicitar */}
            <section id="secao-5" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  5. Como Acionar o Suporte
                </h2>
              </div>
              <p>
                Para formalizar uma solicitação de cancelamento, troca ou estorno, forneça o número do pedido e relato da ocorrência por meio de nossos canais oficiais:
              </p>
              <div className="p-4 rounded-xl bg-[#FAFAF8] lg:bg-b-cream border border-[#E8E2D9] lg:border-(--b-border) space-y-2.5 text-xs sm:text-sm max-lg:bg-b-cream max-lg:border-(--b-border) max-lg:rounded-[14px]">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#B45309] lg:text-b-red shrink-0 max-lg:text-b-red" aria-hidden="true" />
                  <div>
                    <strong className="text-[#1F1B16] lg:text-b-ink">WhatsApp de Suporte ao Cliente:</strong>{" "}
                    <a 
                      href="https://wa.me/5514997361015" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="font-bold text-[#1F1B16] lg:text-b-ink underline hover:text-[#C1440E] lg:hover:text-b-red focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded max-lg:font-extrabold max-lg:text-b-red max-lg:no-underline"
                    >
                      (14) 99736-1015
                    </a>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#B45309] lg:text-b-red shrink-0 max-lg:text-b-red" aria-hidden="true" />
                  <div>
                    <strong className="text-[#1F1B16] lg:text-b-ink">E-mail de Atendimento e DPO:</strong>{" "}
                    <a 
                      href="mailto:maraysis9010@gmail.com" 
                      className="font-bold text-[#1F1B16] lg:text-b-ink underline hover:text-[#C1440E] lg:hover:text-b-red focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded max-lg:font-extrabold max-lg:text-b-red max-lg:no-underline"
                    >
                      maraysis9010@gmail.com
                    </a>
                  </div>
                </div>
              </div>
            </section>

          </div>
          </div>

        </div>
      </main>

      {/* Rodapé e Identificação Legal */}
      <footer className="lg:hidden text-center text-xs text-[#4B453F] lg:text-b-ink-secondary py-6 space-y-2 max-w-3xl mx-auto w-full lg:max-w-[920px] lg:pb-14 max-lg:px-5 max-lg:pb-[calc(240px+env(safe-area-inset-bottom))] max-lg:font-semibold max-lg:text-b-ink-secondary" role="contentinfo">
        <div className="flex justify-center items-center gap-4 font-semibold flex-wrap">
          <Link href="/privacidade" className="hover:text-[#1F1B16] lg:hover:text-b-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded px-1">
            Política de Privacidade
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/termos" className="hover:text-[#1F1B16] lg:hover:text-b-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded px-1">
            Termos de Uso
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/reembolso" className="text-[#1F1B16] lg:text-b-ink font-bold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded px-1">
            Política de Reembolso
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/excluir-conta" className="hover:text-[#1F1B16] lg:hover:text-b-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded px-1">
            Excluir Conta
          </Link>
        </div>
        <p>© {new Date().getFullYear()} 66.599.795 QUEILA LAIS MARQUES DA SILVA • CNPJ: 66.599.795/0001-04 • Rua Carlos Roberto Crepaldi, 120, Sala, Jardim Alvorada, Iacanga - SP, CEP 17187-074</p>
        <p className="text-[11px] text-[#6B635B] lg:text-b-ink-secondary max-lg:text-b-ink-muted">Todos os direitos reservados.</p>
      </footer>
      {/* Redesign B desktop (>= 1024px): rodapé "queijo derretido" */}
      <DesktopFooterB />
    </div>
  )
}
