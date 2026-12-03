# Catálogo de Visuais Power BI para Mockups HTML/SVG

> Referência da skill `html-mockup`. Leia junto com a skill `pbir`, `references/visual-design-system.md` §§1–4 (paleta, tipografia, configuração de página e grid com posições exatas), §§5–9 (templates) e §11 (storytelling SWD). Este catálogo **não** duplica grid, posições, paleta nem tipografia — a fonte canônica é sempre o design system.

## Bloco A — Visuais permitidos no mockup

Somente visuais nativos que a Fase 6 constrói com os templates do design system (§§5–9). Qualquer elemento do mockup deve ser um destes, e o `visualType` vai no mapa de construção (coluna "Tipo nativo"):

| Visual (`visualType`) | Quando usar | Representação fiel no HTML/SVG |
|---|---|---|
| Card KPI (`cardVisual`, multi-tile) | valor único com contexto | fundo branco, label 12px cinza no topo, valor 28px, Δ vs. período/meta abaixo (reference label), accent bar 4px na cor do KPI quando o projeto usar (design system §8) |
| Sparkline (`lineChart` ~160×48) | tendência inline ao lado do card | linha única sem chrome (título, eixos, legenda, gridlines OFF) |
| Barras horizontais (`barChart`) | ranking / categorias longas | ordenado descendente, data labels no fim das barras, **sem** eixo de valores, **sem** gridlines |
| Colunas (`clusteredColumnChart`) | comparação temporal curta / ≤ 6 categorias (até 13 pontos temporais) | data labels ON + eixo de valores OFF — nunca ambos visíveis |
| Linha (`lineChart`) | tendência temporal (≥ 7 pontos) | eixo Y sutil + gridlines sutis, **sem** data labels, sem marcadores (exceto 1 ponto de destaque) |
| Barras divergentes (`barChart` com medida Δ) | desvio vs. meta/período | centradas em zero, cor semântica bom/ruim, Δ e Δ% rotulados, baseline desenhada |
| Empilhadas 100 % (`hundredPercentStackedBarChart`) / Treemap (`treemap`) | composição | ≤ 6 categorias, % rotulado |
| Donut (`donutChart`) | composição com **≤ 5 fatias** | % rotulado em cada fatia; acima de 5 fatias → barras ou 100 % empilhado |
| Dispersão (`scatterChart`) | relação X × Y | eixos com título; bolha só se a 3.ª variável importa |
| Cascata (`waterfallChart`) | ponte início → fim | aumentos/reduções em cor semântica, total neutro |
| Árvore de decomposição (`decompositionTreeVisual`) | causa-raiz por dimensão | nós cinza, nó selecionado em destaque |
| Mapa (`azureMap`) | onde (geografia) | símbolos proporcionais com legenda de tamanho; só ranking por região → barras |
| Tabela / Matriz (`tableEx` / `pivotTable`) | detalhe linha a linha | cabeçalho destacado, ≥ 4 linhas, tipografia do design system §2; matriz se há hierarquia |
| Slicer dropdown (`slicer`) | filtro de página | 170×55 no header bar (ou rail lateral, dimensões §7), com rótulo do campo filtrado |
| Botão (`actionButton`) / Navegador (`pageNavigator`) | navegação, reset, drill | rótulo que "cheira" ao destino ("Ver lojas", não "Página 2") |
| TextBox (`textbox`) | título da página | 16px branco sobre o header bar, escrito como frase-insight |
| Shape (`shape`) | header bar | retângulo em largura total (1920×104 na §4B padrão; 1280×64 no legado §4) na cor primária da paleta do projeto |

## Bloco B — Tabela de decisão: pergunta de negócio → visual

| Pergunta | Visual | Regra |
|---|---|---|
| Qual o valor de X? | Card (+ sparkline) | sempre com Δ vs. período anterior ou meta, quando houver medida |
| Quem são os maiores/menores? (ranking) | Barras horizontais | ordenar por valor; nunca alfabético |
| Como X evolui no tempo? (tendência) | Linha | ≥ 7 pontos; ≤ 6 períodos → colunas |
| Como X se compara entre poucos períodos/categorias? | Colunas | ≤ 6 categorias |
| Quais os detalhes item a item? | Tabela/Matriz | matriz se há hierarquia |
| Como se distribui? | Colunas por faixa (histograma) | faixas via coluna de bin no modelo |
| Há relação entre X e Y? | Dispersão | nunca linha de eixo duplo |
| Qual a composição? | Empilhadas 100 % ou treemap | donut **só** com ≤ 5 fatias e % rotulado |
| Qual o desvio vs. meta? | Barras divergentes | Δ e Δ% lado a lado; baseline desenhada |
| Onde? (geografia) | `azureMap` | se a pergunta é só ranking por região → barras |
| Como flui / o que explica a variação? | Cascata ou árvore de decomposição | Sankey não é nativo |

## Bloco C — Visuais proibidos no mockup

| Visual | Motivo / substituto |
|---|---|
| Gauge / velocímetro | anti-padrão da skill `dataviz-powerbi` (Princípios SWD, item 5); baixa densidade informacional — usar card com Δ ou barra divergente |
| Pie | anti-padrão SWD (item 5); ângulo é a pior codificação — usar barras horizontais. **Exceção:** donut para composição com ≤ 5 fatias e % rotulado (Bloco A) |
| Donut com > 5 fatias | mesma razão do pie — barras ou 100 % empilhado |
| Radar | fora dos templates da Fase 6; leitura difícil |
| Sankey | visual custom (não nativo); a Fase 6 não constrói — para fluxo, cascata ou árvore de decomposição |
| Word cloud | visual custom; sem valor analítico |
| Efeitos 3D / gradientes / sombras decorativas | clutter (SWD item 2) |
| Infográficos livres / ilustração como dado | não construível em PBIR |
| Sparkline solto fora de tabela | não é visual nativo standalone (o sparkline do Bloco A é um `lineChart` pequeno sem chrome, posicionado ao lado do card) |

> Exceção: micro-gráficos **dentro** de célula de tabela/matriz ou de cartão (sparkline, barra de progresso, bullet, pill) são construíveis via medida SVG (skill `svg-dax`, D-22) — no mockup, representá-los dentro da tabela/cartão correspondente e registrar no mapa de construção a medida SVG prevista.

Se o cliente pedir um visual proibido: registrar a solicitação como nota no mapa de construção, propor o equivalente permitido (Bloco B) e escalar ao orquestrador para decisão no Gate 5.

## Bloco D — Template do `mapa-construcao.md`

Gravar em `docs/mockups/mapa-construcao.md`, uma seção por página:

```markdown
# Mapa de Construção — <NomeDoProjeto>

> Contrato Fase 5 → Fase 6. Cada linha vira um visual PBIR. Posições em px no canvas da resolução definida no despacho (1920×1080 → grid §4B, padrão; 1280×720 → grid §4 do design system).

- **Resolução:** 1920×1080
- **Tema:** <theme.json do cliente | identidade visual (cores primária/secundária) | paleta padrão do design system>
- **Tom:** <corporativo sóbrio | operacional denso | editorial>
- **Mockup:** `docs/mockups/index.html`

## Página 1 — aba "Visão Executiva" · Receita fecha o trimestre 4 % acima da meta
- **Pergunta central / público:** está no trilho? · diretoria
- **Arquétipo · variante:** Executivo · A — 3–4 KPIs com Δ e 1 hero (receita mensal vs. meta)
- **Células vazias:** 12 % (alvo ≤ 15 %; executivo/narrativo ≤ 20 %)

| ID | Elemento | Tipo nativo (visualType) | Pergunta | Medida DAX | Campos (categoria/eixo) | x | y | w | h | Sort | Cor | Interação | Nota |
|----|----------|--------------------------|----------|------------|--------------------------|---|---|---|---|------|-----|-----------|------|
| P1-01 | Cards de receita | cardVisual | qual o valor? | [Receita Total], [Margem %] | — | 22 | 122 | 1878 | 128 | — | semântica (Δ) | tooltip page "Detalhe KPI" | reference label vs. meta |
| P1-02 | Ranking por UF | barChart | quem vende mais? | [Receita Total] | dGeografia[UF] | 22 | 265 | 928 | 390 | valor desc | mesma-medida | drill-through → aba "UF" | top 10 |
```

Regras do template:

1. Toda medida citada deve existir com status 🟢 ou 🟡 em `docs/dax/matriz-viabilidade.md`.
2. Toda posição deve vir da tabela "Posições exatas" do design system (§4B no padrão 1920×1080; §4 no legado 1280×720). Desvios exigem nota de justificativa abaixo da tabela da página.
3. Todo visual do HTML (`data-id` = coluna ID, com `data-x/y/w/h` iguais às colunas x, y, w, h) deve ter linha correspondente aqui — e vice-versa.
4. **Título da página = frase-insight** ("Receita fecha o trimestre 4 % acima da meta", não "Visão Geral"); nome de aba que "cheira" ao destino ("Lojas", não "Página 2").
5. **Sort:** ordem do visual (valor desc, cronológica, coluna de sort do modelo). Ranking nunca alfabético.
6. **Cor:** `mesma-medida` (mesma medida, mesma cor em todos os visuais), `gradiente` (valor contínuo) ou `semântica` (bom/ruim, Δ, limiares).
7. **Interação:** destino de drill-through, cross-filter (quais visuais), tooltip page, bookmark. Não anotada = não existe na Fase 6.
8. **Células vazias:** grade de 12 colunas × 6 linhas abaixo do header; conte as células sem visual. Acima do alvo (≤ 15 %; executivo/narrativo ≤ 20 %) → amplie o hero ou retire a página.
