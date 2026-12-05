"use client"

import Link from "next/link"
import Image from "next/image"
import { HelpHeaderB } from "@/components/help-header-b"
import { DesktopHeaderB, DesktopFooterB } from "@/components/desktop-b-chrome"
import { 
  ShieldCheck, 
  ArrowLeft, 
  Lock, 
  Database, 
  Eye, 
  Share2, 
  FileText, 
  Trash2, 
  Mail, 
  Clock, 
  Calendar,
  ExternalLink,
  Download,
  Globe2,
  CheckCircle2
} from "lucide-react"

export default function PrivacidadePage() {
  return (
    <div className="min-h-screen bg-[#F7F4EF] lg:bg-b-cream text-[#1F1B16] lg:text-b-ink flex flex-col justify-between py-8 px-4 sm:px-6 lg:p-0 lg:font-b-body antialiased selection:bg-[#E3A008] lg:selection:bg-b-yellow selection:text-white max-lg:p-0 max-lg:justify-start max-lg:bg-b-cream max-lg:text-b-ink max-lg:font-b-body">
      {/* Redesign B (< 1024px): topo vermelho com voltar (port de Batatop-app HelpHeaderB) */}
      <HelpHeaderB title="Privacidade" as="p" backHref="/" backLabel="Voltar para a página inicial" />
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
              Política de Privacidade e Proteção de Dados Pessoais
            </h1>
            <p className="text-xs font-bold text-[#B45309] lg:text-b-ink-secondary lg:normal-case lg:tracking-normal lg:font-semibold lg:text-[13px] uppercase tracking-wider mt-1.5 max-lg:font-black max-lg:text-b-red max-lg:leading-4">
              BatataTop Delivery • 66.599.795 QUEILA LAIS MARQUES DA SILVA • CNPJ: 66.599.795/0001-04
            </p>
            <p className="text-sm text-[#4B453F] lg:text-b-ink-secondary mt-2 font-medium">
              Elaborada em estrita conformidade com a Lei Geral de Proteção de Dados (LGPD — Lei Federal nº 13.709/2018) e o Marco Civil da Internet (Lei Federal nº 12.965/2014)
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 mt-4 lg:justify-start lg:gap-2 lg:mt-3 text-xs text-[#4B453F] lg:text-b-ink-secondary font-semibold">
              <span className="inline-flex items-center gap-1.5 bg-[#F7F4EF] lg:bg-b-yellow lg:text-b-ink lg:font-extrabold px-3 py-1.5 rounded-full border border-[#E8E2D9] lg:border-transparent max-lg:bg-b-cream max-lg:border-(--b-border)">
                <Calendar className="w-3.5 h-3.5 text-[#B45309] lg:text-b-red max-lg:text-b-red lg:hidden" aria-hidden="true" />
                Vigência: Atualizado em 4 de novembro de 2026
              </span>
              <span className="inline-flex items-center gap-1.5 bg-[#F7F4EF] lg:bg-b-yellow lg:text-b-ink lg:font-extrabold px-3 py-1.5 rounded-full border border-[#E8E2D9] lg:border-transparent max-lg:bg-b-cream max-lg:border-(--b-border)">
                <Clock className="w-3.5 h-3.5 text-[#B45309] lg:text-b-red max-lg:text-b-red lg:hidden" aria-hidden="true" />
                Tempo estimado de leitura: 7 minutos
              </span>
            </div>
          </header>

          {/* Redesign B desktop (Figma 68:2/68:437/68:864): índice "Nesta página" + conteúdo em card */}
          <nav aria-label="Nesta página" className="hidden lg:block lg:col-start-1 lg:row-start-2 lg:sticky lg:top-44 rounded-[24px] bg-white p-5 shadow-b-card">
            <p className="mb-3 text-[11px] font-extrabold uppercase tracking-wider text-b-ink-muted">Nesta página</p>
            <ul className="space-y-2.5 text-[13px] font-semibold leading-[18px] text-b-ink-secondary">
              <li><a href="#secao-0" className="text-b-red font-extrabold transition-colors">Compromisso com a sua Privacidade</a></li>
              <li><a href="#secao-1" className="hover:text-b-red transition-colors">1. Dados Coletados, Finalidades e Bases Legais (Art. 7º da LGPD)</a></li>
              <li><a href="#secao-2" className="hover:text-b-red transition-colors">2. Prazos de Armazenamento e Retenção</a></li>
              <li><a href="#secao-3" className="hover:text-b-red transition-colors">3. Compartilhamento e Transferência Internacional</a></li>
              <li><a href="#secao-4" className="hover:text-b-red transition-colors">4. Seus Direitos como Titular (Artigo 18 da LGPD)</a></li>
              <li><a href="#secao-5" className="hover:text-b-red transition-colors">5. Medidas Técnicas e Segurança da Informação</a></li>
              <li><a href="#secao-6" className="hover:text-b-red transition-colors">6. Encarregado pelo Tratamento de Dados Pessoais (DPO)</a></li>
            </ul>
          </nav>
          <div className="contents lg:block lg:col-start-2 lg:row-start-2 lg:rounded-[28px] lg:bg-white lg:p-8 lg:shadow-b-card">

          {/* Destaque Institucional */}
          <section id="secao-0" className="lg:scroll-mt-48 mb-10 p-5 rounded-2xl bg-[#FFFBF0] border border-[#FDE68A] lg:bg-transparent lg:border-0 lg:p-0 lg:mb-6 text-sm leading-relaxed text-[#1F1B16] lg:text-b-ink max-lg:mb-8 max-lg:p-4 max-lg:rounded-[20px] max-lg:bg-[#FFF0C2] max-lg:border-0 max-lg:text-b-ink">
            <div className="flex items-start gap-3">
              <div className="lg:hidden p-2 bg-[#B45309] text-white rounded-xl shrink-0 mt-0.5 shadow-sm max-lg:bg-b-red max-lg:rounded-full max-lg:shadow-none" aria-hidden="true">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-extrabold text-base text-[#1F1B16] lg:text-b-ink lg:font-b-display lg:font-black lg:text-[26px] lg:leading-8 lg:mb-3 mb-1 max-lg:font-b-display max-lg:font-black max-lg:text-b-ink">Compromisso com a sua Privacidade</h2>
                <p className="text-[#4B453F] lg:text-b-ink-secondary mb-2 leading-relaxed">
                  Para o <strong>BatataTop Delivery</strong>, operado sob o nome empresarial <strong>66.599.795 QUEILA LAIS MARQUES DA SILVA</strong> (CNPJ <strong>66.599.795/0001-04</strong>), com sede na <strong>Rua Carlos Roberto Crepaldi, 120, Sala, Jardim Alvorada, Iacanga - SP, CEP 17187-074</strong> e domínio <strong>batatatopiacanga.com.br</strong>, a privacidade, a segurança da informação e a autodeterminação informativa de nossos clientes são princípios intransigíveis.
                </p>
                <p className="text-[#4B453F] lg:text-b-ink-secondary leading-relaxed">
                  Este documento esclarece quais dados pessoais coletamos, as bases legais que legitimam o tratamento, com quem compartilhamos, os prazos de guarda e como você pode exercer livremente seus direitos de titular.
                </p>
              </div>
            </div>
          </section>

          {/* Seções de Conteúdo */}
          <div className="space-y-10 text-sm leading-relaxed text-[#4B453F] lg:text-b-ink-secondary max-lg:space-y-8 max-lg:text-[14px] max-lg:leading-[21px] max-lg:font-semibold max-lg:text-b-ink-secondary">

            {/* 1. Bases Legais e Finalidades (Art. 7º e 9º LGPD) */}
            <section id="secao-1" className="lg:scroll-mt-48 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <Database className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  1. Dados Coletados, Finalidades e Bases Legais (Art. 7º da LGPD)
                </h2>
              </div>
              <p>
                Coletamos unicamente os dados necessários à viabilização do serviço de delivery gastronômico e obrigações legais, conforme a tabela descritiva:
              </p>

              <div className="overflow-x-auto border border-[#E8E2D9] lg:border-(--b-border) rounded-xl max-lg:border-(--b-border) max-lg:rounded-[14px]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F7F4EF] lg:bg-b-cream text-[#1F1B16] lg:text-b-ink font-bold border-b border-[#E8E2D9] lg:border-(--b-border) max-lg:bg-b-cream max-lg:border-(--b-border) max-lg:font-extrabold">
                      <th className="p-3">Categoria de Dados</th>
                      <th className="p-3">Finalidade Específica</th>
                      <th className="p-3">Base Legal (Art. 7º LGPD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E2D9] lg:divide-(--b-border) max-lg:divide-b-border">
                    <tr>
                      <td className="p-3 font-semibold text-[#1F1B16] lg:text-b-ink">Identificação e Contato (Nome, E-mail, Celular/WhatsApp)</td>
                      <td className="p-3">Criação da conta de acesso, autenticação segura e comunicação direta sobre o andamento e entrega do pedido.</td>
                      <td className="p-3">Execução de Contrato (Art. 7º, V)</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-[#1F1B16] lg:text-b-ink">Endereço de Entrega (Logradouro, número, bairro, complemento, referência)</td>
                      <td className="p-3">Deslocamento logístico do entregador parceiro até o local exato do destinatário em Iacanga-SP.</td>
                      <td className="p-3">Execução de Contrato (Art. 7º, V)</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-[#1F1B16] lg:text-b-ink">Transação Financeira e Pagamento (PIX, Cartão)</td>
                      <td className="p-3">Processamento do pagamento criptografado via Mercado Pago. Não armazenamos números ou códigos CVV em nossos servidores.</td>
                      <td className="p-3">Execução de Contrato (Art. 7º, V) e Prevenção à Fraude (Art. 11, II, g)</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-[#1F1B16] lg:text-b-ink">Registros de Conexão e Acesso (IP, data, hora, porta)</td>
                      <td className="p-3">Guarda obrigatória de registros de aplicação na internet por 6 meses.</td>
                      <td className="p-3">Cumprimento de Obrigação Legal (Art. 7º, II c/c Art. 15 Marco Civil)</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-[#1F1B16] lg:text-b-ink">Cookies de Métricas e Desempenho (Opt-in)</td>
                      <td className="p-3">Mensuração anônima de acessos e usabilidade do site/aplicativo para melhorias técnicas contínuas.</td>
                      <td className="p-3">Consentimento (Art. 7º, I) / Legítimo Interesse (Art. 7º, IX)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* 2. Prazos de Retenção e Descarte */}
            <section id="secao-2" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <Clock className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  2. Prazos de Armazenamento e Retenção
                </h2>
              </div>
              <p>Os dados pessoais são guardados somente pelos períodos estritamente necessários:</p>
              <ul className="list-disc pl-5 space-y-2 marker:text-[#B45309] lg:marker:text-b-red max-lg:marker:text-b-red">
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Dados de Perfil e Cadastro:</strong> Conservados durante o vínculo ativo do usuário com o serviço ou até a solicitação formal de exclusão do titular.</li>
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Histórico de Pedidos e Notas Fiscais:</strong> Mantidos pelo prazo de 5 (cinco) anos para cumprimento de obrigações tributárias e fiscais (Artigo 173 do Código Tributário Nacional) e defesa em juízo (Código Civil).</li>
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Logs de Conexão de Aplicação:</strong> Armazenados pelo prazo legal de 6 (seis) meses sob sigilo e ambiente controlado, conforme determinação expressa do Art. 15 da Lei nº 12.965/2014 (Marco Civil da Internet).</li>
              </ul>
            </section>

            {/* 3. Compartilhamento de Dados com Terceiros e Operadores */}
            <section id="secao-3" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <Share2 className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  3. Compartilhamento e Transferência Internacional
                </h2>
              </div>
              <p>
                <strong>Não comercializamos, não alugamos e não vendemos dados pessoais sob nenhuma circunstância.</strong> O compartilhamento restringe-se estritamente às atividades operacionais indispensáveis:
              </p>
              <ul className="list-disc pl-5 space-y-2 marker:text-[#B45309] lg:marker:text-b-red max-lg:marker:text-b-red">
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Entregadores Locais:</strong> Acesso restrito ao primeiro nome, telefone operacional e endereço físico para a realização exclusiva da entrega.</li>
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Processador de Pagamentos (Mercado Pago):</strong> Ambiente seguro e certificado internacionalmente com o padrão PCI-DSS para autorização e antifraude de transações.</li>
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Infraestrutura de Nuvem e Banco de Dados (Supabase / Vercel):</strong> Hospedagem em servidores com criptografia em repouso e em trânsito (TLS 1.3), com cláusulas contratuais padrão de segurança alinhadas à LGPD e GDPR.</li>
                <li><strong className="text-[#1F1B16] lg:text-b-ink">Autoridades Públicas e Judiciais:</strong> Somente quando formalmente requisitado por ordem judicial ou determinação legal expressa.</li>
              </ul>
            </section>

            {/* 4. Direitos do Titular de Dados (Art. 18 LGPD) */}
            <section id="secao-4" className="lg:scroll-mt-48 space-y-4 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <Eye className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  4. Seus Direitos como Titular (Artigo 18 da LGPD)
                </h2>
              </div>
              <p>A qualquer momento e sem custos, você pode exercer os direitos previstos na legislação:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-[#FAFAF8] lg:bg-b-cream rounded-xl border border-[#E8E2D9] lg:border-(--b-border) max-lg:bg-b-cream max-lg:border-(--b-border) max-lg:rounded-[14px]">
                  <strong className="text-[#1F1B16] lg:text-b-ink block mb-1">Confirmação e Acesso:</strong>
                  Saber se tratamos seus dados e solicitar cópia integral dos seus registros.
                </div>
                <div className="p-3 bg-[#FAFAF8] lg:bg-b-cream rounded-xl border border-[#E8E2D9] lg:border-(--b-border) max-lg:bg-b-cream max-lg:border-(--b-border) max-lg:rounded-[14px]">
                  <strong className="text-[#1F1B16] lg:text-b-ink block mb-1">Correção:</strong>
                  Corrigir dados incompletos, inexatos ou desatualizados diretamente na tela "Meus Dados".
                </div>
                <div className="p-3 bg-[#FAFAF8] lg:bg-b-cream rounded-xl border border-[#E8E2D9] lg:border-(--b-border) max-lg:bg-b-cream max-lg:border-(--b-border) max-lg:rounded-[14px]">
                  <strong className="text-[#1F1B16] lg:text-b-ink block mb-1">Portabilidade de Dados:</strong>
                  Baixar seus dados pessoais em formato aberto e estruturado (JSON).
                </div>
                <div className="p-3 bg-[#FAFAF8] lg:bg-b-cream rounded-xl border border-[#E8E2D9] lg:border-(--b-border) max-lg:bg-b-cream max-lg:border-(--b-border) max-lg:rounded-[14px]">
                  <strong className="text-[#1F1B16] lg:text-b-ink block mb-1">Eliminação e Revogação:</strong>
                  Requerer a exclusão dos dados tratados sob consentimento e revogar autorizações prévias.
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/excluir-conta"
                  className="inline-flex items-center gap-2 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 max-lg:min-h-11 max-lg:rounded-full max-lg:bg-b-red max-lg:hover:bg-b-red-dark max-lg:font-extrabold max-lg:text-[13px] max-lg:shadow-none b-press"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Solicitar Exclusão de Conta e Dados
                </Link>
                <Link
                  href="/meus-dados"
                  className="inline-flex items-center gap-2 py-2.5 px-4 rounded-xl bg-[#F7F4EF] lg:bg-b-cream hover:bg-[#E8E2D9] text-[#1F1B16] lg:text-b-ink font-bold text-xs border border-[#E8E2D9] lg:border-(--b-border) transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red max-lg:min-h-11 max-lg:rounded-full max-lg:bg-white max-lg:border-[1.5px] max-lg:border-b-red max-lg:text-b-red max-lg:font-extrabold max-lg:text-[13px] b-press"
                >
                  <Download className="w-3.5 h-3.5 text-[#B45309] lg:text-b-red max-lg:text-b-red" aria-hidden="true" />
                  Acessar e Exportar Meus Dados
                </Link>
              </div>
            </section>

            {/* 5. Segurança da Informação */}
            <section id="secao-5" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <Lock className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  5. Medidas Técnicas e Segurança da Informação
                </h2>
              </div>
              <p>Adotamos medidas protetivas alinhadas às boas práticas de segurança cibernética:</p>
              <ul className="list-disc pl-5 space-y-2 marker:text-[#B45309] lg:marker:text-b-red max-lg:marker:text-b-red">
                <li>Comunicação 100% criptografada sob o protocolo HTTPS / TLS 1.3;</li>
                <li>Controle de acesso fundamentado no princípio do menor privilégio (least privilege);</li>
                <li>Isolamento de banco de dados com autenticação baseada em JWT seguro e Row Level Security (RLS) no Supabase.</li>
              </ul>
            </section>

            {/* 6. Canal do Encarregado de Dados (DPO) e Prazos de Resposta */}
            <section id="secao-6" className="lg:scroll-mt-48 space-y-3 pt-6 border-t border-[#E8E2D9] lg:border-(--b-border) max-lg:border-(--b-border)">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#F7F4EF] lg:bg-b-cream text-[#B45309] lg:text-b-red border border-[#E8E2D9] lg:border-(--b-border) max-lg:p-2 max-lg:rounded-full max-lg:border-0 max-lg:bg-[#FFE7A1] max-lg:text-b-red" aria-hidden="true">
                  <Mail className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold text-[#1F1B16] lg:text-b-ink max-lg:font-b-display max-lg:font-black max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink">
                  6. Encarregado pelo Tratamento de Dados Pessoais (DPO)
                </h2>
              </div>
              <p>
                Em observância ao Artigo 41 da LGPD, disponibilizamos canal de contato direto e exclusivo com o Encarregado de Dados (DPO) para receber comunicações, requisições dos titulares e prestar esclarecimentos à Autoridade Nacional de Proteção de Dados (ANPD):
              </p>
              <div className="p-4 rounded-xl bg-[#FAFAF8] lg:bg-b-cream border border-[#E8E2D9] lg:border-(--b-border) space-y-2 text-xs sm:text-sm max-lg:bg-b-cream max-lg:border-(--b-border) max-lg:rounded-[14px]">
                <div>
                  <strong className="text-[#1F1B16] lg:text-b-ink">Encarregada pelo Tratamento de Dados (DPO):</strong>{" "}
                  <span>Maraysis Pontes Baraldo</span>
                </div>
                <div>
                  <strong className="text-[#1F1B16] lg:text-b-ink">E-mail oficial da DPO:</strong>{" "}
                  <a 
                    href="mailto:maraysis9010@gmail.com" 
                    className="text-[#1F1B16] lg:text-b-ink font-bold underline hover:text-[#C1440E] lg:hover:text-b-red focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded max-lg:font-extrabold max-lg:text-b-red max-lg:no-underline"
                  >
                    maraysis9010@gmail.com
                  </a>
                </div>
                <div>
                  <strong className="text-[#1F1B16] lg:text-b-ink">Prazo de atendimento:</strong>{" "}
                  <span>As requisições serão respondidas imediatamente de forma simplificada ou em até 15 (quinze) dias úteis para declarações claras e completas (Art. 19, II da LGPD).</span>
                </div>
                <div>
                  <strong className="text-[#1F1B16] lg:text-b-ink">Endereço da sede:</strong>{" "}
                  <span>Rua Carlos Roberto Crepaldi, 120, Sala, Jardim Alvorada, Iacanga - SP, CEP 17187-074</span>
                </div>
              </div>
            </section>

          </div>
          </div>

        </div>
      </main>

      {/* Rodapé e Identificação da Empresa */}
      <footer className="lg:hidden text-center text-xs text-[#4B453F] lg:text-b-ink-secondary py-6 space-y-2 max-w-3xl mx-auto w-full lg:max-w-[920px] lg:pb-14 max-lg:px-5 max-lg:pb-[calc(240px+env(safe-area-inset-bottom))] max-lg:font-semibold max-lg:text-b-ink-secondary" role="contentinfo">
        <div className="flex justify-center items-center gap-4 font-semibold flex-wrap">
          <Link href="/privacidade" className="text-[#1F1B16] lg:text-b-ink font-bold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded px-1">
            Política de Privacidade
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/termos" className="hover:text-[#1F1B16] lg:hover:text-b-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B45309] lg:focus-visible:ring-b-red rounded px-1">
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
