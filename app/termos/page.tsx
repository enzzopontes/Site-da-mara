"use client"

import Link from "next/link"
import Image from "next/image"
import { HelpHeaderB } from "@/components/help-header-b"
import { DesktopHeaderB, DesktopFooterB } from "@/components/desktop-b-chrome"
import { 
  FileCheck, 
  ArrowLeft, 
  Calendar, 
  MapPin, 
  UserCheck, 
  ShoppingBag, 
  CreditCard, 
  AlertCircle, 
  ShieldAlert, 
  Lock, 
  MessageCircle, 
  Mail, 
  Phone,
  Scale,
  RotateCcw
} from "lucide-react"

export default function TermosPage() {
  return (
    <div className="min-h-screen bg-[#F7F4EF] lg:bg-b-cream text-[#1F1B16] lg:text-b-ink flex flex-col justify-between py-8 px-4 sm:px-6 lg:p-0 lg:font-b-body antialiased selection:bg-[#E3A008] lg:selection:bg-b-yellow selection:text-white max-lg:p-0 max-lg:justify-start max-lg:bg-b-cream max-lg:text-b-ink max-lg:font-b-body">
      {/* Redesign B (< 1024px): topo vermelho com voltar (port de Batatop-app HelpHeaderB) */}
      <HelpHeaderB title="Termos de Uso" as="p" backHref="/" backLabel="Voltar para a página inicial" />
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
              Termos e Condições Gerais de Uso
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
                Comarca: Iacanga - SP
              </span>
            </div>
          </header>

          {/* Redesign B desktop (Figma 68:2/68:437/68:864): índice "Nesta página" + conteúdo em card */}
          <nav aria-label="Nesta página" className="hidden lg:block lg:col-start-1 lg:row-start-2 lg:sticky lg:top-44 rounded-[24px] bg-white p-5 shadow-b-card">
            <p className="mb-3 text-[11px] font-extrabold uppercase tracking-wider text-b-ink-muted">Nesta página</p>
            <ul className="space-y-2.5 text-[13px] font-semibold leading-[18px] text-b-ink-secondary">
              <li><a href="#secao-1" className="text-b-red font-extrabold transition-colors">1. Objeto, Qualificação e Aceitação dos Termos</a></li>
              <li><a href="#secao-2" className="hover:text-b-red transition-colors">2. Cadastro, Segurança e Deveres do Usuário</a></li>
              <li><a href="#secao-3" className="hover:text-b-red transition-colors">3. Pedidos, Modalidades de Entrega e Retirada</a></li>
              <li><a href="#secao-4" className="hover:text-b-red transition-colors">4. Preços, Taxas e Transações Financeiras</a></li>
              <li><a href="#secao-5" className="hover:text-b-red transition-colors">5. Cancelamentos, Reembolsos e Direito de Arrependimento</a></li>
              <li><a href="#secao-6" className="hover:text-b-red transition-colors">6. Limitações de Responsabilidade e Disponibilidade</a></li>
              <li><a href="#secao-7" className="hover:text-b-red transition-colors">7. Proteção de Dados e Privacidade</a></li>
              <li><a href="#secao-8" className="hover:text-b-red transition-colors">8. Legislação Aplicável e Foro de Eleição</a></li>
              <li><a href="#secao-9" className="hover:text-b-red transition-colors">9. Contato e Canais de Atendimento</a></li>
            </ul>
          </nav>
          <div className="contents lg:block lg:col-start-2 lg:row-start-2 lg:rounded-[28px] lg:bg-white lg:p-8 lg:shadow-b-card">

          {/* Conteúdo dos Termos */}
          <div className="space-y-10 text-sm leading-relaxed text-[#4B453F] lg:text-b-ink-secondary max-lg:space-y-8 max-lg:text-[14px] max-lg:leading-[21px] max-lg:font-semibold max-lg:text-b-ink-secondary">

            {/* 1. Objeto e Aceitação */}
            <section id="secao-1" className="lg:scroll-mt-48 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <FileCheck className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  1. Objeto, Qualificação e Aceitação dos Termos
                </h2>
              </div>
              <p>
                Estes Termos regulam os serviços e o acesso à plataforma eletrônica (web sob o domínio <strong>batatatopiacanga.com.br</strong> e aplicativo mobile) fornecida por <strong>66.599.795 QUEILA LAIS MARQUES DA SILVA</strong>, inscrita no CNPJ sob o nº <strong>66.599.795/0001-04</strong>, com sede na <strong>Rua Carlos Roberto Crepaldi, 120, Sala, Jardim Alvorada, Iacanga - SP, CEP 17187-074</strong>, doravante denominada simplesmente "BatataTop Delivery".
              </p>
              <p>
                Ao cadastrar-se, navegar ou concluir compras pela plataforma, você declara ser civilmente capaz segundo as leis brasileiras e anui expressamente com a totalidade das cláusulas dispostas neste instrumento.
              </p>
            </section>

            {/* 2. Cadastro e Responsabilidade do Usuário */}
            <section id="secao-2" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <UserCheck className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  2. Cadastro, Segurança e Deveres do Usuário
                </h2>
              </div>
              <ul className="list-disc pl-5 space-y-2 marker:text-[#B45309] lg:marker:text-b-red max-lg:marker:text-b-red">
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Exatidão Cadastral:</strong> O usuário compromete-se a fornecer dados verídicos, completos e atualizados (nome, telefone de contato ativo e endereço com número e referências precisas).</li>
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Guarda de Credenciais:</strong> A senha de acesso é pessoal e intransferível. O titular é exclusivamente responsável por atividades executadas sob seu login.</li>
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Uso de Boa-fé:</strong> É vedada a utilização fraudulenta de cupons promocionais, criação de múltiplas contas para burlar regras de desconto ou fornecimento doloso de dados inverídicos.</li>
              </ul>
            </section>

            {/* 3. Pedidos, Entrega e Horários */}
            <section id="secao-3" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  3. Pedidos, Modalidades de Entrega e Retirada
                </h2>
              </div>
              <ul className="list-disc pl-5 space-y-2 marker:text-[#B45309] lg:marker:text-b-red max-lg:marker:text-b-red">
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Delivery:</strong> A entrega é efetuada no perímetro atendido de Iacanga-SP. O cliente deve se atentar ao telefone informado e manter-se receptivo para atender o entregador no endereço cadastrado.</li>
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Retirada no Balcão:</strong> Quando selecionada essa opção, a refeição deverá ser retirada no balcão da loja assim que sinalizado o status de "Pronto para Retirada".</li>
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Ausência de Recebedor:</strong> Em virtude do perecimento imediato de alimentos quentes, caso o entregador permaneça no local de entrega e esgote os meios de contato (telefone/campainha) sem retorno do cliente em até 10 minutos, o pedido poderá ser retornado e descartado sem estorno.</li>
              </ul>
            </section>

            {/* 4. Pagamentos, Cupons e Transações */}
            <section id="secao-4" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <CreditCard className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  4. Preços, Taxas e Transações Financeiras
                </h2>
              </div>
              <ul className="list-disc pl-5 space-y-2 marker:text-[#B45309] lg:marker:text-b-red max-lg:marker:text-b-red">
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Transparência Total:</strong> O valor total, contemplando preço dos itens, opcionais, adicionais, descontos aplicados e taxa de entrega, é exibido detalhadamente antes da finalização.</li>
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Intermediação Segura:</strong> Operações com PIX e Cartões de Crédito ou Débito são operadas diretamente em ambiente seguro pelo Mercado Pago. O Batata Top não armazena dados de cartão do usuário.</li>
              </ul>
            </section>

            {/* 5. Cancelamento, Troca e Reembolso */}
            <section id="secao-5" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  5. Cancelamentos, Reembolsos e Direito de Arrependimento
                </h2>
              </div>
              <p>
                As normas que disciplinam cancelamento e estorno obedecem ao Código de Defesa do Consumidor e encontram-se descritas integralmente em nossa{" "}
                <Link href="/reembolso" className="font-bold underline text-[#1F1B16] lg:text-b-ink hover:text-[#C1440E] lg:hover:text-b-red focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded max-lg:font-extrabold max-lg:text-b-red max-lg:no-underline">
                  Política de Reembolso e Cancelamento
                </Link>.
              </p>
            </section>

            {/* 6. Limitação de Responsabilidade */}
            <section id="secao-6" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  6. Limitações de Responsabilidade e Disponibilidade
                </h2>
              </div>
              <ul className="list-disc pl-5 space-y-2 marker:text-[#B45309] lg:marker:text-b-red max-lg:marker:text-b-red">
                <li>O Batata Top empenha os melhores esforços técnicos para estabilidade contínua, porém não se responsabiliza por interrupções temporárias decorrentes de falhas em operadoras de telecomunicação, servidores externos ou casos fortuitos/força maior.</li>
                <li>A empresa responde estritamente pela qualidade, higiene e conformidade sanitária dos alimentos por ela confeccionados e entregues por sua equipe ou parceiros credenciados.</li>
              </ul>
            </section>

            {/* 7. Proteção de Dados (LGPD) */}
            <section id="secao-7" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <Lock className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  7. Proteção de Dados e Privacidade
                </h2>
              </div>
              <p>
                O tratamento de dados coletados opera sob a égide da Lei Geral de Proteção de Dados (Lei nº 13.709/2018), regulado por nossa{" "}
                <Link href="/privacidade" className="font-bold underline text-[#1F1B16] lg:text-b-ink hover:text-[#C1440E] lg:hover:text-b-red focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded max-lg:font-extrabold max-lg:text-b-red max-lg:no-underline">
                  Política de Privacidade
                </Link>.
              </p>
            </section>

            {/* 8. Foro e Legislação Aplicável */}
            <section id="secao-8" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <Scale className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  8. Legislação Aplicável e Foro de Eleição
                </h2>
              </div>
              <p>
                Estes Termos são regidos pelas leis da República Federativa do Brasil. Para dirimir quaisquer litígios decorrentes deste instrumento, fica eleito o <strong>Foro da Comarca de Iacanga - Estado de São Paulo</strong>, ressalvado expressamente ao consumidor o direito inalienável de optar pelo foro de seu próprio domicílio residencial, nos estritos termos do Artigo 101, Inciso I, da Lei Federal nº 8.078/1990 (Código de Defesa do Consumidor).
              </p>
            </section>

            {/* 9. Atendimento e Suporte */}
            <section id="secao-9" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  9. Contato e Canais de Atendimento
                </h2>
              </div>
              <div className="p-4 rounded-xl bg-[#FAFAF8] lg:bg-b-cream border border-[#E8E2D9] lg:border-(--b-border) space-y-2.5 text-xs sm:text-sm max-lg:bg-b-cream max-lg:border-(--b-border) max-lg:rounded-[14px]">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#B45309] lg:text-b-red shrink-0 max-lg:text-b-red" aria-hidden="true" />
                  <div>
                    <strong className="text-[#1F1B16] lg:text-b-ink">WhatsApp oficial:</strong>{" "}
                    <a href="https://wa.me/5514997361015" target="_blank" rel="noopener noreferrer" className="font-bold text-[#1F1B16] lg:text-b-ink underline hover:text-[#C1440E] lg:hover:text-b-red focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded max-lg:font-extrabold max-lg:text-b-red max-lg:no-underline">
                      (14) 99736-1015
                    </a>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#B45309] lg:text-b-red shrink-0 max-lg:text-b-red" aria-hidden="true" />
                  <div>
                    <strong className="text-[#1F1B16] lg:text-b-ink">E-mail oficial:</strong>{" "}
                    <a href="mailto:maraysis9010@gmail.com" className="font-bold text-[#1F1B16] lg:text-b-ink underline hover:text-[#C1440E] lg:hover:text-b-red focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded max-lg:font-extrabold max-lg:text-b-red max-lg:no-underline">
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

      {/* Rodapé */}
      <footer className="lg:hidden text-center text-xs text-[#4B453F] lg:text-b-ink-secondary py-6 space-y-2 max-w-3xl mx-auto w-full lg:max-w-[920px] lg:pb-14 max-lg:px-5 max-lg:pb-[calc(240px+env(safe-area-inset-bottom))] max-lg:font-semibold max-lg:text-b-ink-secondary" role="contentinfo">
        <div className="flex justify-center items-center gap-4 font-semibold flex-wrap">
          <Link href="/privacidade" className="hover:text-[#1F1B16] lg:hover:text-b-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded px-1">
            Política de Privacidade
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/termos" className="text-[#1F1B16] lg:text-b-ink font-bold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded px-1">
            Termos de Uso
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/reembolso" className="hover:text-[#1F1B16] lg:hover:text-b-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded px-1">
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
