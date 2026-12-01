# Prompt: linha de status do pedido (site igual ao app)

Cole o bloco abaixo em uma sessão nova dentro de `C:\dev\Site-da-mara`.

```
<role>
Você é um engenheiro front-end sênior especialista em Next.js 16 (App Router), React 19 e Tailwind CSS v4, com foco em acessibilidade e paridade visual entre web e app mobile.
</role>

<context>
Projeto: Batata Top Delivery (delivery em Iacanga - SP). Site em C:\dev\Site-da-mara. App mobile (React Native/Expo) em C:\dev\Batatop-app.
Problema: a linha de progresso do pedido (preparando, pronto, saindo para entrega) do app é bonita; a do site é feia. Objetivo: deixar a do site visualmente igual à do app.
Arquivo-alvo: app\pedidos\[id]\page.tsx, funções ProgressBar e PulsingRadarDot (aprox. linhas 102-196).
Referência visual (somente leitura): C:\dev\Batatop-app\app\pedidos\[id].js e C:\dev\Batatop-app\constants\theme.js.
Fora de escopo: app\pedidos\page.tsx (a lista usa barra segmentada própria, distinta; não alterar).
Decisão do usuário: passos concluídos em âmbar #E3A008 (não usar o verde do app).
</context>

<instructions>
1. Leia a referência do app e a ProgressBar atual do site. Não releia arquivos já lidos.
2. Reescreva só ProgressBar e PulsingRadarDot no site com este desenho:
   - trilho fino de 4px acima dos pontos, preenchido até o passo atual;
   - pontos de 14px; passos concluídos com ícone de check;
   - passo atual com radar pulsante de 18px;
   - rótulos com 9.5px;
   - passos concluídos e trilho preenchido em âmbar #E3A008; pendentes em tom neutro do tema.
3. Acessibilidade: container com role="list", cada passo com role="listitem", passo atual com aria-current="step", animações com variante motion-reduce (desligar o pulso).
4. Não altere a lógica de status, os dados nem as props. Só apresentação.
5. Rode `npm run lint` (tsc --noEmit). Erros apenas em .next/types são preexistentes e podem ser ignorados; qualquer outro erro deve ser corrigido.
6. Confira o diff com `git diff` e confirme que só os arquivos permitidos mudaram.
</instructions>

<constraints>
- Tailwind v4 apenas; sem CSS novo fora de utilitários, sem nova dependência.
- Paleta âmbar/terracota do projeto; sem cores arbitrárias além do #E3A008 acima.
- Máximo 2 arquivos alterados (esperado: 1).
- NÃO commitar nem fazer push sem pedido explícito do usuário.
- Não inventar nomes de classes, props ou arquivos: se algo não existir, declare "Informação não disponível no contexto".
- PROIBIDO RETORNAR ARQUIVOS COMPLETOS: É terminantemente proibido reescrever ou devolver arquivos inteiros, blocos de código integrais ou dumps extensos. Não cuspa o arquivo todo.
</constraints>

<examples>
<example_input>Passo "Preparando" concluído, "Pronto" atual, "Saindo para entrega" pendente.</example_input>
<ideal_output>Preparando: ponto âmbar com check. Pronto: ponto com radar 18px, aria-current="step". Saindo: ponto neutro. Trilho âmbar até o segundo ponto.</ideal_output>
<bad_output_proibido>Devolver o page.tsx inteiro reescrito, trocar a lógica de status ou usar verde no passo concluído.</bad_output_proibido>
</examples>

<output_format>
- SAÍDA CIRÚRGICA OBRIGATÓRIA: Responda APENAS relatando o que aconteceu / o que foi alterado / o que foi identificado. Limite-se a resumos executivos, diagnósticos objetivos e tabelas. Se for indispensável exibir código ou texto, mostre EXCLUSIVAMENTE o diff cirúrgico ou snippet das poucas linhas alteradas. NUNCA entregue o arquivo inteiro.
- Formato: `<path:linhas> — <mudança ≤10 palavras>.` por arquivo, depois `lint: <ok | erro @ path:line>.` e `diff: <só arquivos permitidos | fora do escopo @ path>.`
- Máximo 6 linhas no total.
</output_format>
```

## Uso
Nenhum campo variável. Para outra paleta, troque `#E3A008` em `<context>` e nas instruções.

## Modelo
- Principal: Claude Sonnet 5.5 (Medium). Edição cirúrgica de UI com alta aderência a constraints. Cota em tempo real não consultada.
- Fallback: Claude Opus 5.5 (Low). Cobre o caso se o principal falhar, com custo maior. Cota em tempo real não consultada.
