# Visual Design System — Padrão para Páginas PBIR

Este arquivo é a **fonte de verdade** para criação de novas páginas e visuais no formato PBIR.
Sempre que o usuário pedir para criar uma página, gráfico, card ou qualquer visual,
use os templates e configurações abaixo como base.

> **Projeto de referência:** os valores exatos deste arquivo foram extraídos do relatório ValeVerdeBI
> (5 páginas: 4 em 1280×720 + 1 exemplo em 1920×1080), que é o padrão visual aprovado do kit.

> **Paleta e posições** são a identidade visual do kit. Se o cliente tiver design system próprio
> (tokens, tipografia, tema), ele substitui a §1, a §2 e o §10 — a mecânica PBIR (§5–§9, §12) não muda.
> Nomes de propriedade conferidos com `powerbi-report-author formatting describe-object` (fonte de verdade).

## Sumário

0. Perguntas obrigatórias · 1. Paleta · 2. Tipografia · 3. Página · 4. Grid 1280×720 (padrão) ·
4B. Grid 1920×1080 · 4C. Grid de 12 colunas × 8 px · 4D. Chassi de barra lateral de navegação ·
4E. Botão de navegação · 5. Header bar · 6. TextBox · 7. Slicer · 8. Card · 9. Gráficos ·
9.9 Tabela e matriz · 10. Tema · 11. Storytelling · 12. SWD em JSON · 13. Interatividade ·
14. Acessibilidade · 15. Checklist de criação de página

---

## 0. Perguntas obrigatórias ANTES de gerar páginas/visuais

Antes de gerar qualquer página ou conjunto de visuais, **sempre pergunte ao usuário** (via `AskUserQuestion` quando disponível):

1. **"O relatório tem tema (custom theme JSON)?"**
   - **Tem tema** → use as **cores do tema**: `ThemeDataColor` para preenchimentos (ex.: tile do cardVisual), `dataColors` do tema para séries, e as cores estruturais (`background`, `foreground`, `tableAccent`) para os demais elementos. A paleta da §1 vira apenas fallback.
   - Como verificar: `definition/report.json` → `themeCollection.customTheme`, e o arquivo JSON correspondente em `StaticResources/RegisteredResources/`.
   - **Não tem tema** → use a paleta da §1 e ofereça criar o tema (§10).
2. **"Página em 1280×720 ou 1920×1080?"**
   - **1280×720** → grid da §4 (padrão).
   - **1920×1080** → grid da §4B (posições e fontes maiores — não basta escalar ×1.5 cegamente; use os valores da tabela). Alternativa suportada; para o chassi de barra lateral use a §4D.
   - Misturar tamanhos de página no mesmo relatório é anti-padrão.

Não pule essas duas perguntas nem assuma resposta — elas mudam posições, fontes e cores de todos os templates abaixo.

**Guided Pipeline:** quando rodando como subagente de fase, as respostas chegam no handoff do orquestrador
(ou no cabeçalho de `mapa-construcao.md`) — subagentes não abrem `AskUserQuestion`. Se faltarem, devolva o
handoff pedindo a coleta em vez de chutar.

**Terceira decisão — o chassi da página (você decide, mas diga qual escolheu; no pipeline, siga o que o
mockup/`mapa-construcao.md` definiu):** relatório com **várias páginas que o usuário percorre** → pode usar a
**barra lateral de navegação** (§4D, 1920×1080), com botões repetidos em todas as páginas e o item atual
destacado. Página única, drillthrough, tooltip ou consumo majoritariamente no celular → **header horizontal**
(§4 / §4B, padrão do kit). Um chassi por relatório: não misture as duas formas entre páginas irmãs.

---

## 1. Paleta de Cores

| Token | Hex | Contraste sobre branco | Uso |
|-------|-----|---|-----|
| GREEN_DARK | `#1A3C34` | 12,4:1 | Header bar, títulos de gráfico, accent bar de card |
| GREEN_MID | `#2E7D32` | 5,1:1 | Cor primária: barras de gráfico, linhas, accent bar principal; serve como texto |
| GREEN_LIGHT | `#558B2F` | 3,9:1 | Variação verde: 4ª cor de dados, accent bar alternativo (preenchimento; não use como texto) |
| GREEN_SOFT | `#81C784` | 1,9:1 | Verde suave para backgrounds ou 4ª série (só preenchimento) |
| GREEN_PALE | `#A5D6A7` | 1,5:1 | Verde claro para áreas de destaque (só preenchimento) |
| ORANGE_ACC | `#F57C00` | 2,7:1 | Cor de destaque: cancelamentos, alertas, 2ª série — em **preenchimento** (barra, tile); nunca como texto |
| ORANGE_LIGHT | `#FFB74D` | — | Laranja suave para variações (só preenchimento) |
| AMBER_TEXT | `#B45309` | 5,0:1 | Alerta em **texto** (rótulo, delta, referenceLabel) — par textual do ORANGE_ACC |
| RED_TEXT | `#B42318` | 6,2:1 | Ruim/negativo em texto e preenchimento |
| NEUTRAL_SERIES | `#999999` | — | Série de contexto/referência (ano anterior, benchmark) |
| BG_PAGE | `#F4F6F5` | — | Fundo da página (cinza muito claro) |
| WHITE | `#FFFFFF` | — | Fundo dos cards e visuais |
| TEXT_DARK | `#1A1A1A` | 17,4:1 | Texto principal |
| TEXT_GRAY | `#757575` | 4,6:1 | Texto secundário, labels, eixos (limite do AA — não clareie) |
| BORDER_COL | `#E0E4E2` | — | Bordas de visuais |
| SHADOW_COL | `#B0BEC5` | — | Cor da sombra |
| GRIDLINE | `#EEEEEE` | — | Linhas de grade dos gráficos |

Cores **semânticas** (bom / alerta / ruim) para texto: `#2E7D32` / `#B45309` / `#B42318`. Nunca use verde ou
vermelho como única forma de transmitir status — pareie com ícone, seta, rótulo ou posição (§11.3, §14).
Rótulos de dados são sempre neutros (`#757575`), nunca na cor de destaque.

### Ordem de cores para séries de dados (dataColors)
```json
["#2E7D32", "#F57C00", "#558B2F", "#81C784", "#1A3C34", "#A5D6A7", "#F57C00", "#FFB74D"]
```

> Observação: o slot 6 repete `#F57C00` (slot 1). Se precisar de 7+ séries distintas, troque o slot 6 por
> `#B45309` (AMBER_TEXT) — decisão de identidade visual, registre como D-xx antes de mudar.

### Estratégia de cor por medida (`color_map`)
- **Mesma medida = mesma cor** em todo visual da página e do relatório (card, linha, barra, tabela): mantenha um mapa medida → cor por `queryRef` e aplique via `dataPoint`/`selector.metadata` (§9). O `dataColors` do tema é consumido por **índice de projeção**, então a mesma medida muda de cor entre visuais se você não fixar (`pbir-structure.md` §10.5).
- Breakdown de uma medida (por categoria) = gradiente da **mesma** família de cor.
- Medida diferente = próximo slot de `dataColors`; cards consomem os slots primeiro.
- Máximo de 7–8 matizes distintos por página; mais de 4 séries num gráfico → small multiples ou agrupar.

---

## 2. Tipografia

> Sufixos `L` (inteiro) e `D` (decimal) são apenas o tipo do literal JSON — o valor é sempre em **pontos** (9L = 9pt).
> A coluna "1920×1080" mostra o tamanho equivalente na página grande (§4B); demais valores valem para 1280×720.
> Piso de **9 pt** para qualquer texto que precise ser lido; 8 pt só em legendas não críticas com contraste forte.
> No máximo **4 tamanhos** de fonte por página (valor de card, título, texto, rótulo).

| Classe | Fonte | 1280×720 | 1920×1080 | Cor | Uso |
|--------|-------|----------|-----------|-----|-----|
| Callout (valor do card) | wf_standard-font, helvetica, arial, sans-serif | 22L | 26D | (herdado) | Valor principal do cardVisual |
| Title (título de gráfico) | Segoe UI Semibold | 10D | 14D | #1A3C34 | Título dentro do visualContainerObjects |
| Header (cabeçalho da página) | Segoe UI Semibold | 16px | 24pt | #FFFFFF | TextBox no header bar (textRuns usa unidade explícita) |
| Label (label do card) | Segoe UI | 9L | 14D | #757575 | Label do cardVisual |
| Eixos de gráfico | (herdado do tema) | 9D | 9–10D | (herdado) | categoryAxis, valueAxis |
| Rótulos de dados (`labels`) | (herdado do tema) | 9D | 9D | #757575 | Nos gráficos de barra/coluna |
| Tabelas (tableEx) | (herdado do tema) | 9D | 10D | #1A1A1A | columnHeaders e values |
| Slicer header | Segoe UI | 9L | 11D | #1A1A1A | Cabeçalho do slicer |
| Slicer items | Segoe UI | 9L | 11D | #1A1A1A | Itens do dropdown |

Fontes com renderização idêntica em Desktop, Service, mobile e embedded: Segoe UI, DIN, Georgia, Consolas,
Arial, Calibri, Tahoma, Verdana. Fonte fora da lista exige cadeia de fallback (`'MinhaFonte', "Segoe UI", sans-serif`).

---

## 3. Configuração da Página

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/page/2.1.0/schema.json",
  "name": "<PAGE_HEX_ID>",
  "displayName": "<Nome da Página>",
  "displayOption": "FitToPage",
  "height": 720,
  "width": 1280,
  "objects": {
    "background": [{
      "properties": {
        "color": { "solid": { "color": { "expr": { "Literal": { "Value": "'#F4F6F5'" } } } } },
        "transparency": { "expr": { "Literal": { "Value": "0D" } } }
      }
    }]
  }
}
```

- Para 1920×1080: `"height": 1080, "width": 1920`.
- `background` de página **não tem `show`**; página sem `objects.background` renderiza branca.
- Copie o `$schema` de um `page.json` existente do mesmo relatório (a versão pode ser maior).

---

## 4. Grid de Layout Padrão (1280 × 720)

```
┌──────────────────────────────────────────────────────────────────┐
│ HEADER BAR (shape verde)  TextBox 16px    [Slicer Ano][Slicer Mês]│ y:0   h:64
├──────────────────────────────────────────────────────────────────┤
│ CARD STRIP — 1 único cardVisual com N tiles (2 a 6 KPIs)         │ y:76  h:90
├────────────────────────────────┬─────────────────────────────────┤
│ Visual sup. esquerdo (606w)    │ Visual sup. direito (605w)      │ y:178 h:240
├────────────────────────────────┼─────────────────────────────────┤
│ Visual inf. esquerdo (606w)    │ Visual inf. direito (605w)      │ y:430 h:275
└────────────────────────────────┴─────────────────────────────────┘
```

### Posições exatas

| Elemento | x | y | width | height | z |
|----------|---|---|-------|--------|---|
| Header bar (shape) | 0 | 0 | 1280 | 64 | 0 |
| TextBox título | 30 | 14 | 580 | 42 | 11000 |
| Slicer Ano | 900 | **3** | 170 | **57** | 10000 |
| Slicer Mês | 1085 | **3** | 170 | **57** | 9000 |
| Card strip (1 cardVisual multi-tile) | 30 | 76 | 1225 | 90 | 5000–8000 |
| Visual sup. esquerdo | 30 | 178 | 606 | 240 | 1000–4000 |
| Visual sup. direito | 651 | 178 | 605 | 240 | 1000–4000 |
| Visual inf. esquerdo | 30 | 430 | 606 | 275 | 1000–4000 |
| Visual inf. direito | 651 | 430 | 605 | 275 | 1000–4000 |

### Convenção de z-order (usar sempre)

`shape header = 0` → `gráficos/tabelas = 1000–4000` → `cardVisual = 5000–8000` → `slicers = 9000–10000` → `textbox título = 11000`.

### Margem padrão
- Margem esquerda/direita: **30px**
- Gap entre gráficos: **~15px** (coluna esquerda termina em x=636, direita começa em x=651)
- Cards: o gap entre tiles é interno ao cardVisual (`cellPadding: 15`), não há gap de posicionamento

### Quantidade variável de visuais (3, 5, …)

O padrão é 2×2, mas a quantidade de gráficos varia conforme o projeto:

- **3 visuais** → 2 na linha superior (y=178, h=240) + 1 em **largura total** na linha inferior (x=30, y=430, w=1226, h=275) — padrão usado na página "Financeiro e Logística" do projeto de referência.
- **5+ visuais** → mantenha as duas linhas e divida uma delas em 3 colunas (w≈398 cada, gaps de ~15px), priorizando a linha inferior para o detalhamento.
- Nunca deixe "buracos" no grid: um visual sozinho numa linha ocupa a largura total (w=1226).
- Mais que 6 visuais → é outra página (ou small multiples num único visual).
- **Não sobreposição (computável):** para cada visual, `right = x + width`, `bottom = y + height`; visuais irmãos no mesmo layer não se sobrepõem, exceto o fundo decorativo (shape do header) atrás de título e slicers. Subir o `z` **não** corrige sobreposição — só decide quem esconde quem.

---

## 4B. Grid de Layout 1920 × 1080

Página de exemplo "1920 x 1080" do projeto de referência. **Não é uma escala ×1.5 cega** — use os valores abaixo.

### Posições exatas

| Elemento | x | y | width | height | z |
|----------|---|---|-------|--------|---|
| Header bar (shape) | 0 | 0 | 1920 | 104 | 0 |
| TextBox título (24pt) | 30 | 25 | 708 | 66 | 11000 |
| Slicer Ano | 1527 | 14 | 172 | 78 | 10000 |
| Slicer Mês | 1713 | 14 | 185 | 78 | 9000 |
| Card strip (1 cardVisual multi-tile) | 22 | 122 | 1878 | 128 | 5000–8000 |
| Visual sup. esquerdo | 22 | 265 | 928 | 390 | 1000–4000 |
| Visual sup. direito | 968 | 265 | 930 | 390 | 1000–4000 |
| Visual inf. esquerdo | 22 | 673 | 928 | 390 | 1000–4000 |
| Visual inf. direito | 970 | 673 | 928 | 390 | 1000–4000 |

### Fontes na página 1920×1080 (o que muda vs. 1280×720)

| Elemento | 1280×720 | 1920×1080 |
|---|---|---|
| TextBox do header | `"16px"` | `"24pt"` |
| Título de visual (`title.fontSize`) | 10D | **14D** |
| tableEx `columnHeaders`/`values` | 9D | **10D** |
| `categoryAxis` | 9D | **10D** |
| `valueAxis` / data labels | 9D | 9D |
| Slicer `header`/`items` | 9L | **11D** |
| cardVisual `value` | 22L | **26D** |
| cardVisual `label` | 9L | **14D** |

Todo o resto (cores, bordas 8px, sombra, paddings de contêiner 14/16/16/16, padrões SWD) permanece idêntico ao 1280×720.

---

## 4C. Grid de 12 colunas × 8 px (para layouts fora do padrão)

Para layouts que fogem do 2×2 das §4/§4B, alinhe `x`, `y`, `width` e `height` a múltiplos de **8** — é o que
faz páginas diferentes parecerem da mesma família e evita o "pixel drift" (visuais 3 px fora de alinhamento).
Os grids de referência §4/§4B (ValeVerdeBI) continuam sendo o padrão do kit para as páginas-tipo.

| Canvas | Margem | Gutter | Largura útil | Track (1 coluna) |
|---|---|---|---|---|
| 1920×1080 | 32 | 24 | 1856 | 132,7 → spans arredondados a 8 |
| 1280×720 | 24 | 16 | 1232 | 88 |

| Span | 1920×1080 | 1280×720 | Uso típico |
|---|---|---|---|
| 12 col | 1856 | 1232 | hero, tabela, linha inteira |
| 8 col | 1232 | 816 | gráfico principal (com 4 col ao lado) |
| 7 col | 1072 | 712 | gráfico + anotações (7/5) |
| 6 col | 912 | 608 | metade (2×2) |
| 5 col | 760 | 504 | par do 7 |
| 4 col | 600 | 400 | terço (3 colunas) |
| 3 col | 448 | 296 | quarto (4 cards separados) |

- Faixas reservadas: header 72–104 px; faixa de cards 128 px; slicers na faixa do header ou num rail vertical de 3 col.
- Espaçamento em três níveis: **16** (entre elementos relacionados), **24** (entre grupos), **32** (margens e entre seções).
- Espaço vazio: ≤ 15 % das células do grid (executivo/narrativo até 20 %); a região não-hero ocupa ≤ 45 % das células. Gráfico de apoio nunca menor que 3 × 3 células.

**Variante 2×2 em 1920×1080 alinhada ao grid de 8 px** (alternativa à §4B, só quando o relatório adotar o grid de 8 px inteiro):

| Elemento | x | y | width | height | z |
|----------|---|---|-------|--------|---|
| Header bar (shape) | 0 | 0 | 1920 | 104 | 0 |
| TextBox título (24pt) | 32 | 24 | 704 | 64 | 11000 |
| Slicer Ano | 1528 | 14 | 176 | 78 | 10000 |
| Slicer Mês | 1720 | 14 | 176 | 78 | 9000 |
| Card strip (1 cardVisual multi-tile) | 32 | 120 | 1856 | 128 | 5000–8000 |
| Visual sup. esquerdo / direito | 32 / 976 | 272 | 912 | 392 | 1000–4000 |
| Visual inf. esquerdo / direito | 32 / 976 | 688 | 912 | 360 | 1000–4000 |

3 visuais → linha inferior inteira (`x:32, y:688, w:1856, h:360`); 5–6 → uma linha em 3 colunas (`w:600`, `x: 32, 660, 1288`).
Os slicers (y=14 / h=78) são exceção deliberada ao grid de 8 px; `powerbi-report-author validate` pode avisar
`PBIR_SLICER_HEIGHT_BELOW_FLOOR` — ignore só para eles.

---

## 4D. Chassi "app shell": barra lateral de navegação (1920 × 1080)

Alternativa ao header horizontal (§4 / §4B), para **relatório com várias páginas que o usuário percorre
o tempo todo**: a navegação fica visível e no mesmo lugar em todas as páginas, como num aplicativo
web. Custo: 224 px de largura útil. Não use em página única, em página de drillthrough nem quando
o relatório for consumido principalmente no celular.

```
┌──────────┬──────────────────────────────────────────────────────────┐
│ MARCA    │ BARRA DE FILTROS (shape branca)   [slicer]×4             │ y:0   h:96
│          ├──────────────────────────────────────────────────────────┤
│ MENU     │ Título 20pt + subtítulo 10pt                             │ y:120 h:80
│ ▸ botão  ├──────────────────────────────────────────────────────────┤
│ ▸ botão  │ FAIXA DE KPI — 1 cardVisual multi-tile                   │ y:216 h:132
│ ▸ botão  ├────────────────────────────┬─────────────────────────────┤
│          │ Visual sup. esquerdo       │ Visual sup. direito         │ y:372 h:340
│ SEÇÃO 2  ├────────────────────────────┼─────────────────────────────┤
│ ▸ botão  │ Visual inf. esquerdo       │ Visual inf. direito         │ y:736 h:280
│          ├──────────────────────────────────────────────────────────┤
│ [alerta] │ Rodapé: fonte e escopo dos dados                         │ y:1032 h:32
└──────────┴──────────────────────────────────────────────────────────┘
```

| Elemento | x | y | width | height | z |
|---|---|---|---|---|---|
| Shape da barra lateral (branca) | 0 | 0 | 224 | 1080 | 0 |
| Shape da barra de filtros (branca) | 224 | 0 | 1696 | 96 | 1 |
| TextBox de marca (13pt semibold + 9pt) | 24 | 28 | 176 | 56 | 11000 |
| Rótulo de seção ("MENU", 8pt bold cinza) | 24 | 104 | 176 | 28 | 11000 |
| Botão de navegação (n itens, passo 48) | 16 | 136 + 48·i | 192 | 40 | 12000 |
| Rótulo da 2ª seção | 24 | último botão + 56 | 176 | 28 | 11000 |
| Shape do bloco de alerta (radius 8) | 16 | 856 | 192 | 200 | 100 |
| TextBox do alerta (10pt + 8pt) | 32 | 872 | 160 | **76** | 11000 |
| Card do alerta (**1 tile**) | 32 | 956 | 160 | 84 | 5000 |
| Slicers (4, passo 416) | 248 + 416·i | **8** | 392 | **78** | 9000+i |
| TextBox de título | 248 | 120 | 1000 | 80 | 11000 |
| Faixa de KPI (1 cardVisual) | 248 | 216 | 1648 | 132 | 6000 |
| Visual sup. esquerdo / direito | 248 / 1084 | 372 | 812 | 340 | 1000–4000 |
| Visual inf. esquerdo / direito | 248 / 1084 | 736 | 812 | 280 | 1000–4000 |
| Rodapé (8pt cinza) | 248 | 1032 | 1648 | 32 | 11000 |

Grid derivado: conteúdo começa em **x = 248** (224 da lateral + 24 de margem), largura útil
**1648**, duas colunas de **812** com gutter 24 (segunda em x = 1084). Margem direita 24 (o
conteúdo termina em 1896). Tudo múltiplo de 8, exceto a altura 78 dos slicers (exceção calibrada
do §7 / §4B) e o y = 8 deles dentro da barra de filtros.

Regras desta variante, todas verificadas em captura do Desktop:

- **As shapes de fundo ficam por baixo de tudo** (`z` 0 e 1) e a sobreposição com marca, botões e
  slicers é deliberada — é a exceção prevista na regra de não-sobreposição (§4 / §4C).
- **Fundo branco da lateral sobre `BG_PAGE`**: a separação vem do contraste sutil, sem borda nem
  sombra. Bloco de alerta é o único elemento com `radius: 8` e fundo tonal dentro da lateral.
- **Slicers moram na barra de filtros**, não na lateral: `y: 8` e `height: 78` cabem nos 96 px da
  faixa. Sincronize entre páginas com `syncGroup` (um grupo por campo) para o filtro seguir o
  usuário na navegação.
- **Card de alerta: um tile só.** Em 160 px de largura, dois tiles truncam o valor (`R$ 5,2 …`).
  Se precisar de dois números, use duas linhas de textbox + um tile, ou alargue a lateral.
- **TextBox de duas linhas precisa de 76 px** quando a segunda linha quebra (10pt + 8pt em 160 px
  de largura) — com 56 px aparece barra de rolagem (fórmula em §6).
- **Rodapé com fonte e escopo** ("Fonte: … · Faturamento exclui pedidos cancelados · Comparativos
  contra 2024") — o que a faixa de KPI afirma precisa de procedência visível.

## 4E. Template: botão de navegação da barra lateral

`actionButton` com ação `PageNavigation`. O item da página atual não navega: ele é o indicador de
onde o usuário está. Os objetos de estado exigem **dupla entrada** — uma estática e uma com
`selector.id` (`pbir-structure.md` §7.4); sem a entrada com `id`, a cor é descartada em silêncio.

| Estado | Fundo | Texto |
|---|---|---|
| Item atual (sem `visualLink`) | tinta clara da primária (`#E8F0E9`) | `#2E7D32`, **bold** |
| Itens inativos | `WHITE` | `TEXT_GRAY` |
| `hover` dos inativos | `BG_PAGE` | `#2E7D32` |

```json
{
  "visualType": "actionButton",
  "objects": {
    "shape": [{"properties":{"tileShape":{"expr":{"Literal":{"Value":"'rectangleRoundedByPixel'"}}},"roundEdge":{"expr":{"Literal":{"Value":"8L"}}}}}],
    "fill": [
      {"properties":{"show":{"expr":{"Literal":{"Value":"true"}}},"fillColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#FFFFFF'"}}}}},"transparency":{"expr":{"Literal":{"Value":"0D"}}}}},
      {"properties":{"show":{"expr":{"Literal":{"Value":"true"}}},"fillColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#FFFFFF'"}}}}},"transparency":{"expr":{"Literal":{"Value":"0D"}}}},"selector":{"id":"default"}},
      {"properties":{"show":{"expr":{"Literal":{"Value":"true"}}},"fillColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#F4F6F5'"}}}}},"transparency":{"expr":{"Literal":{"Value":"0D"}}}},"selector":{"id":"hover"}}
    ],
    "text": [
      {"properties":{"show":{"expr":{"Literal":{"Value":"true"}}},"text":{"expr":{"Literal":{"Value":"'Visão de Vendas'"}}},"fontFamily":{"expr":{"Literal":{"Value":"'Segoe UI'"}}},"fontSize":{"expr":{"Literal":{"Value":"10D"}}},"bold":{"expr":{"Literal":{"Value":"false"}}},"fontColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#757575'"}}}}},"horizontalAlignment":{"expr":{"Literal":{"Value":"'left'"}}},"verticalAlignment":{"expr":{"Literal":{"Value":"'middle'"}}},"leftMargin":{"expr":{"Literal":{"Value":"14L"}}}}},
      {"properties":{"show":{"expr":{"Literal":{"Value":"true"}}},"text":{"expr":{"Literal":{"Value":"'Visão de Vendas'"}}},"fontSize":{"expr":{"Literal":{"Value":"10D"}}},"fontColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#757575'"}}}}},"horizontalAlignment":{"expr":{"Literal":{"Value":"'left'"}}},"leftMargin":{"expr":{"Literal":{"Value":"14L"}}}},"selector":{"id":"default"}}
    ],
    "outline": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}},{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}},"selector":{"id":"default"}}],
    "icon": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}},{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}},"selector":{"id":"default"}}]
  },
  "visualContainerObjects": {
    "visualLink": [{"properties":{"show":{"expr":{"Literal":{"Value":"true"}}},"type":{"expr":{"Literal":{"Value":"'PageNavigation'"}}},"navigationSection":{"expr":{"Literal":{"Value":"'pgVendas'"}}},"tooltip":{"expr":{"Literal":{"Value":"'Ir para Visão de Vendas'"}}}}}],
    "background": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}}],
    "border": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}}],
    "padding": [{"properties":{"top":{"expr":{"Literal":{"Value":"0D"}}},"bottom":{"expr":{"Literal":{"Value":"0D"}}},"left":{"expr":{"Literal":{"Value":"0D"}}},"right":{"expr":{"Literal":{"Value":"0D"}}}}}],
    "general": [{"properties":{"altText":{"expr":{"Literal":{"Value":"'Ir para a página Visão de Vendas'"}}}}}]
  },
  "drillFilterOtherVisuals": true
}
```

- **`navigationSection` é o `name` da página** (o id da pasta em `pages/`, ex.: `pgVendas`), nunca
  o `displayName`. Destino inexistente = botão morto, sem erro de validação: confira cada
  `navigationSection` contra as pastas de `pages/` antes de entregar.
- `icon.show: false` e alinhamento à esquerda com `leftMargin: 14` — o catálogo de ícones do
  `actionButton` (`blank`, `leftArrow`, `back`, `reset`, `help`…) não tem glifos de menu; inventar
  um ícone por item exige imagem em `StaticResources`, que raramente compensa.
- Alvo de clique mínimo 24 px (§14): 40 px de altura com passo 48 atende com folga.

---

## 5. Template: Header Bar (Shape)

⚠️ **REGRA CRÍTICA para shapes:** `fill.fillColor` só é aplicado quando a entrada de `fill` traz `"selector": {"id": "default"}` — `fill` e `outline` são objetos de instance selector (`powerbi-report-author formatting describe-object shape fill` reporta `_selectorHint: ["default"]`). Sem o seletor, a propriedade é descartada silenciosamente e o Desktop renderiza a cor padrão do tema (geralmente roxa). **Padrão do kit:** `fill.show: false` + `outline.show: false` nos `objects` e a cor via `visualContainerObjects.background.color` — o background do container não exige seletor e independe do tema.

Cor do header no projeto de referência: `#2F6848`. **Se o relatório tiver tema, derive a cor do header do tema** (cor primária escura) em vez de fixar esse hex. Em página 1920×1080, use `height: 104`.

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.8.0/schema.json",
  "name": "<HEX_ID>",
  "position": { "x": 0, "y": 0, "z": 0, "height": 64, "width": 1280 },
  "visual": {
    "visualType": "shape",
    "objects": {
      "fill": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}}],
      "outline": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}}]
    },
    "visualContainerObjects": {
      "background": [{"properties":{"show":{"expr":{"Literal":{"Value":"true"}}},"color":{"solid":{"color":{"expr":{"Literal":{"Value":"'#2F6848'"}}}}},"transparency":{"expr":{"Literal":{"Value":"0L"}}}}}],
      "border": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}}]
    },
    "drillFilterOtherVisuals": true
  }
}
```

Para linhas divisórias finas use `shape` (respeita alturas pequenas); o textbox tem altura mínima renderizada de ~24 px.

---

## 6. Template: TextBox (Título da Página)

⚠️ **REGRA CRÍTICA para textbox:** O campo `paragraphs` deve ser um **array nativo de objetos JSON**, NÃO uma string JSON encodada dentro de `expr.Literal`. Se você usar `{"expr":{"Literal":{"Value":"[{...}]"}}}`, o Power BI não consegue parsear e renderiza o textbox vazio. O formato correto é `"paragraphs": [{"textRuns": [...]}]` — array direto, sem wrapper de expressão.

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.8.0/schema.json",
  "name": "<HEX_ID>",
  "position": { "x": 30, "y": 14, "z": 11000, "height": 42, "width": 580 },
  "visual": {
    "visualType": "textbox",
    "objects": {
      "general": [{"properties":{
        "paragraphs": [{"textRuns":[{"value":"<TÍTULO DA PÁGINA>","textStyle":{"fontFamily":"Segoe UI Semibold","fontSize":"16px","fontWeight":"bold","color":"#FFFFFF"}}]}]
      }}]
    },
    "visualContainerObjects": {
      "background": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}}]
    },
    "drillFilterOtherVisuals": true
  }
}
```

Em página **1920×1080**: `position { "x": 30, "y": 25, "z": 11000, "height": 66, "width": 708 }` e `fontSize: "24pt"` no textStyle.

**Altura mínima do textbox (sem scrollbar):** `h_min = max(18, ⌈pt × 25/16⌉) + padding_top + padding_bottom`.

| Fonte | Altura de linha | Com padding 4/4 |
|---|---|---|
| 10 pt | 18 | 26 |
| 14 pt | 22 | 30 |
| 20 pt | 32 | 40 |
| 24 pt | 38 | 46 |
| 28 pt | 44 | 52 |

Borda via VCO não conta (renderiza fora); negrito e família não mudam o limiar. Texto que pode crescer
(título dinâmico) recebe folga de uma linha.

---

## 7. Template: Slicer (Dropdown)

⚠️ **REGRA CRÍTICA de altura/posição do slicer em 1280×720:** No header bar, os slicers ficam em **y = 3** com **altura máxima de 57px** (57 é o padrão; nunca ultrapasse). Quando o header do slicer está visível (`header.show: true`), a altura mínima deve ser **55px** — com `height: 40`, o Power BI não consegue renderizar o título + o dropdown juntos (o título fica cortado ou o dropdown some). Use `height: 40` APENAS se `header.show: false` (slicer sem título).

| header.show | height | y | Uso |
|-------------|--------|---|-----|
| `true` | **55–57 (máx. 57)** | **3** | Padrão — slicer com título visível no header bar 1280×720 |
| `false` | 40 | 3 | Slicer compacto sem título |

Em página **1920×1080**: `y: 14`, `height: 78`, `width: 172–185` (Ano em x=1527, Mês em x=1713), fontes `header`/`items` em **11D**. No chassi de barra lateral (§4D): `y: 8`, `height: 78`, dentro da faixa de filtros de 96 px.

**De onde vêm esses valores:** a fórmula da Microsoft para o dropdown é `h = 60 + padding_top + padding_bottom`
(com padding 2/0 → 62, arredondado a 64 no grid de 8). Os valores 57 (1280×720) e 78 (1920×1080) são
calibrados para renderizar título + dropdown sem corte; não encolha para caber (encolher só esconde o clipping).

**Tipo de slicer pela cardinalidade e pelo grão:**

| Situação | Visual | Modo |
|---|---|---|
| ≤ 10 valores (status, região) | `advancedSlicerVisual` (tiles/botões) | — |
| 10–50 valores | `listSlicer` | lista |
| > 50 valores (cliente, produto) | `slicer` | `Dropdown`, com busca |
| Ano / período em página executiva | `slicer` | `Dropdown` (padrão do kit) ou tile — nunca `Between` |
| Intervalo de datas real (análise) | `slicer` | `Between` sobre coluna Date/DateTime |

Até 3 slicers inline no header; 4 ou mais → rail vertical à esquerda (ou chassi de barra lateral, §4D). Slicer
nunca em x < 200 e y < 100 fora do header (colide com o título). Tooltips do slicer só aparecem com
`visualContainerObjects.visualTooltip.show: true`.

**Sincronização entre páginas (padrão do kit):** todo slicer de Ano/Mês replica em todas as páginas com o mesmo `syncGroup` (`SyncAno` / `SyncMes`), com `fieldChanges` e `filterChanges` `true` — ver bloco no template abaixo.

**Pré-seleção opcional:** para abrir o relatório já filtrado (ex.: ano corrente), adicione em `objects.general.filter` um filtro `In` sobre a coluna do slicer (padrão usado no slicer de Ano do projeto de referência).

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.8.0/schema.json",
  "name": "<HEX_ID>",
  "position": { "x": "<X>", "y": 3, "z": 9000, "height": 57, "width": 170 },
  "visual": {
    "visualType": "slicer",
    "query": {
      "queryState": {
        "Values": {
          "projections": [{
            "field": { "Column": { "Expression": { "SourceRef": { "Entity": "<ENTIDADE>" } }, "Property": "<COLUNA>" } },
            "queryRef": "<ENTIDADE>.<COLUNA>",
            "nativeQueryRef": "<COLUNA>",
            "active": true
          }]
        }
      }
    },
    "objects": {
      "data": [{"properties":{"mode":{"expr":{"Literal":{"Value":"'Dropdown'"}}}}}],
      "header": [{"properties":{
        "show":{"expr":{"Literal":{"Value":"true"}}},
        "fontFamily":{"expr":{"Literal":{"Value":"'Segoe UI'"}}},
        "textSize":{"expr":{"Literal":{"Value":"9L"}}},
        "fontColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#1A1A1A'"}}}}}
      }}],
      "selection": [{"properties":{"selectAllCheckboxEnabled":{"expr":{"Literal":{"Value":"true"}}}}}],
      "items": [{"properties":{
        "textSize":{"expr":{"Literal":{"Value":"9L"}}},
        "fontColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#1A1A1A'"}}}}}
      }}]
    },
    "visualContainerObjects": {
      "dropShadow": [{"properties":{
        "show":{"expr":{"Literal":{"Value":"true"}}},
        "color":{"solid":{"color":{"expr":{"Literal":{"Value":"'#B0BEC5'"}}}}},
        "preset":{"expr":{"Literal":{"Value":"'Custom'"}}},
        "shadowSpread":{"expr":{"Literal":{"Value":"0L"}}},
        "shadowBlur":{"expr":{"Literal":{"Value":"8L"}}},
        "angle":{"expr":{"Literal":{"Value":"90L"}}},
        "shadowDistance":{"expr":{"Literal":{"Value":"3L"}}},
        "transparency":{"expr":{"Literal":{"Value":"75L"}}}
      }}],
      "background": [{"properties":{"show":{"expr":{"Literal":{"Value":"true"}}},"color":{"solid":{"color":{"expr":{"Literal":{"Value":"'#FFFFFF'"}}}}}}}],
      "border": [{"properties":{
        "show":{"expr":{"Literal":{"Value":"true"}}},
        "color":{"solid":{"color":{"expr":{"Literal":{"Value":"'#E0E4E2'"}}}}},
        "radius":{"expr":{"Literal":{"Value":"8L"}}}
      }}],
      "subTitle": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}}],
      "padding": [{"properties":{
        "top":{"expr":{"Literal":{"Value":"2L"}}},
        "bottom":{"expr":{"Literal":{"Value":"0L"}}},
        "left":{"expr":{"Literal":{"Value":"4L"}}},
        "right":{"expr":{"Literal":{"Value":"4L"}}}
      }}]
    },
    "syncGroup": {
      "groupName": "Sync<CAMPO>",
      "fieldChanges": true,
      "filterChanges": true
    },
    "drillFilterOtherVisuals": true
  }
}
```

### Modos de slicer e restrições de tipo de dado (mecânica)

| Tipo / modo | Uso | Observação técnica |
|---|---|---|
| `slicer` + `data.mode: 'Dropdown'` | padrão do kit | — |
| `slicer` + `data.mode: 'Basic'` | lista visível | — |
| `slicer` + `data.mode: 'Between'` | range de datas | o date picker requer coluna Date/DateTime renderizável; sobre chave inteira/texto pode não renderizar |
| `listSlicer` | slicer moderno de lista/hierarquia | tipo moderno; roles `Values` + `Tooltips` |
| `advancedSlicerVisual` | slicer moderno de botões/tiles | tipo moderno; roles `Values` (1 coluna), `Label` (1 medida), `Tooltips` |

⚠️ **Armadilha `Between` + chave numérica/texto:** `Between` sobre coluna inteira (ex.: `AnoMesNumero`, convenção deste kit) ou coluna texto **pode falhar silenciosamente** — o date picker pode não renderizar (sem erro), degradando para um controle inutilizável; trate como não suportado. Para range temporal, aponte o slicer para a coluna de data real da `dCalendario`; para grão ano/mês use `Dropdown`.

**Altura mecânica do `Between`:** com width 216 as duas datas renderizam lado a lado (altura ≈60px + paddings); com width 200 empilham verticalmente (altura ≈84px + paddings) — o breakpoint fica entre esses valores. Nota: o slicer padrão deste kit tem width 170, faixa em que o `Between` empilha; reserve altura/largura em vez de encolher o controle (encolher apenas esconde o clipping, não o resolve).

`syncGroup` só funciona entre slicers do **mesmo tipo e da mesma coluna** (não está no schema publicado; o Desktop grava e honra).
Ao definir qualquer VCO no slicer, mantenha `padding` no mesmo bloco — sem ele o slicer volta a padding 0 e corta a última linha.

---

## 8. Template: Card Visual (KPI) — faixa única multi-tile

### ⚠️ REGRA PRINCIPAL: mais de 1 KPI = UM ÚNICO `cardVisual` com N tiles

**Sempre que a página tiver mais de 1 card de KPI, use UM ÚNICO visual `cardVisual` com todas as medidas em `Data.projections`** (um tile por medida) — NUNCA vários visuais de card separados lado a lado. O `autoGrid: true` distribui os tiles na faixa automaticamente.

- **Quantidade de tiles varia por página**: 2, 3, 4, 5 ou 6 KPIs — basta adicionar/remover projections; nenhum recálculo de posição é necessário.
- **`displayName` na projection** renomeia o rótulo do tile (ex.: `"Clientes Compradores no Período"` → `"Compradores no Período"`).
- **Gap entre tiles** = `layout.cellPadding: 15` (interno ao visual, não é gap de posicionamento).
- **1 KPI apenas**: mesmo template, com 1 projection.
- **Posição da faixa**: 1280×720 → `x:30, y:76, w:1225, h:90` · 1920×1080 → `x:22, y:122, w:1878, h:128`.
- O visual "quadro de cards" (chrome branco, cantos arredondados, contorno) é desenhado pelo **tile** (`fillCustom` + `shapeCustomRectangle` + `outline`), e o **contêiner fica 100% limpo** (background/border/dropShadow/title/subTitle `show: false`, padding 0).

### Regra do "hero nu"

Um card de valor único **nunca é a maior região da página**. KPI hero só existe como **composto**: valor + delta
(`referenceLabel`) + tendência (sparkline `lineChart` de 160×48 sem chrome ao lado, ou SVG via medida — skill
`svg-dax`) + um gráfico que explica o número. Prefira que todo tile mostre contexto (`referenceLabel` com meta,
período anterior ou limiar); número sem contexto é decoração.

### Configurações do Card (extraídas do padrão de referência)

| Propriedade | Valor | Notas |
|-------------|-------|-------|
| visualType | `cardVisual` | Tipo moderno de card (não `card` legado) |
| Data.projections | 1 medida por tile (2–6 tiles) | `displayName` opcional renomeia o rótulo |
| layout.maxTiles | `10L` | |
| layout.cellPadding | `15L` | Gap entre tiles |
| layout.calloutSize | `54D` | |
| layout.showFixedSize | `false` | |
| layout.contentOrder | `'callout_referenceLabel_image'` | |
| layout.autoGrid | `true` | Distribui os tiles na faixa |
| layout.paddingUniform (selector default) | `0L` | |
| value (selector default) | `22L`, bold, `wf_standard-font, helvetica, arial, sans-serif` | **26D** no 1920×1080 |
| label (selector default) | show true, `9L`, `Segoe UI`, bold false, matchValueAlignment true | **14D** no 1920×1080 |
| spacing.verticalSpacing (selector default) | `3L` | |
| padding (selector default) | `'Custom'`: top 15, left 10, right 5, bottom 5; paddingUniform 15; paddingIndividual false | |
| **fillCustom** | global `show: true` + default `fillColor` = **`ThemeDataColor {ColorId: 0, Percent: 0}`**, transparency 0 | fundo do tile **herda do TEMA** — nunca hardcode |
| **shapeCustomRectangle** (selector default) | `rectangleRoundedCurve: 8L` | cantos arredondados do tile |
| **outline** | global `show: false` + default `show: true, weight: 1D` | contorno do tile (a entrada com `id` é a que vale; a estática é o que o Desktop grava) |
| accentBar (selector default) | `show: false` | ligar por medida via `selector.metadata` se quiser destaque |
| divider / border (objects, selector default) | `show: false` | |
| Container (visualContainerObjects) | title, subTitle, background, dropShadow, border → TODOS `show: false`; padding 0/0/0/0 | o chrome é do tile, não do container |

> Lembrete (também nas gotchas da SKILL) — **correção:** os objetos do cardVisual que exigem o instance selector `{"id": "default"}` no visual.json são `accentBar`, `divider`, `fillCustom`, `glowCustom`, `image`, `label`, `layout`, `outline`, `padding`, `referenceLabelDetail`, `referenceLabelTitle`, `referenceLabelValue`, `shadowCustom`, `spacing`, `value` (`powerbi-report-author formatting list-objects cardVisual`) — **inclusive `label` e `value`** (a versão anterior desta nota dizia que eles cascateavam do tema). Sem o seletor a entrada pode ser ignorada silenciosamente. O que cascateia do tema é assunto separado (verificar caso a caso); na dúvida, defina per-visual com o seletor, como no template.

### Accent bars por KPI (opcional — padrão é OFF)

No padrão de referência a accent bar fica **desligada** (`show: false` no selector default). Se o projeto pedir destaque por KPI, ligue por medida via `selector.metadata`:

| KPI | Cor | Hex |
|-----|-----|-----|
| Receita / Faturamento | Verde primário | `#2E7D32` |
| Margem / Percentual | Laranja accent | `#F57C00` |
| Ticket Médio / Valor médio | Verde escuro | `#1A3C34` |
| Volume / Quantidade | Verde oliva | `#558B2F` |

### JSON completo (faixa multi-tile — padrão)

> ⚠️ **`cardCalloutArea` só renderiza em cards multi-valor** (2+ medidas em `Data`) — neste template multi-tile ele é ativo. Padrão **dual-entry** do `outline` e do `fillCustom`: a entrada com `selector {"id": "default"}` carrega os valores (é ela que precisa existir); a entrada estática ao lado é o formato que o Desktop grava — inofensiva, mantenha por consistência.

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.8.0/schema.json",
  "name": "<HEX_ID>",
  "position": { "x": 30, "y": 76, "z": 6000, "height": 90, "width": 1225 },
  "visual": {
    "visualType": "cardVisual",
    "query": {
      "queryState": {
        "Data": {
          "projections": [
            {
              "field": { "Measure": { "Expression": { "SourceRef": { "Entity": "<TABELA_MEDIDAS>" } }, "Property": "<MEDIDA_1>" } },
              "queryRef": "<TABELA_MEDIDAS>.<MEDIDA_1>",
              "nativeQueryRef": "<MEDIDA_1>",
              "displayName": "<RÓTULO_CURTO_1>"
            },
            {
              "field": { "Measure": { "Expression": { "SourceRef": { "Entity": "<TABELA_MEDIDAS>" } }, "Property": "<MEDIDA_2>" } },
              "queryRef": "<TABELA_MEDIDAS>.<MEDIDA_2>",
              "nativeQueryRef": "<MEDIDA_2>"
            }
          ]
        }
      },
      "sortDefinition": {
        "sort": [{ "field": { "Measure": { "Expression": { "SourceRef": { "Entity": "<TABELA_MEDIDAS>" } }, "Property": "<MEDIDA_1>" } }, "direction": "Descending" }],
        "isDefaultSort": true
      }
    },
    "objects": {
      "accentBar": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}},"selector":{"id":"default"}}],
      "outline": [
        {"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}},
        {"properties":{"show":{"expr":{"Literal":{"Value":"true"}}},"weight":{"expr":{"Literal":{"Value":"1D"}}}},"selector":{"id":"default"}}
      ],
      "layout": [
        {"properties":{
          "maxTiles":{"expr":{"Literal":{"Value":"10L"}}},
          "cellPadding":{"expr":{"Literal":{"Value":"15L"}}},
          "calloutSize":{"expr":{"Literal":{"Value":"54D"}}},
          "showFixedSize":{"expr":{"Literal":{"Value":"false"}}},
          "contentOrder":{"expr":{"Literal":{"Value":"'callout_referenceLabel_image'"}}},
          "autoGrid":{"expr":{"Literal":{"Value":"true"}}}
        }},
        {"properties":{"paddingUniform":{"expr":{"Literal":{"Value":"0L"}}}},"selector":{"id":"default"}}
      ],
      "label": [{"properties":{
        "show":{"expr":{"Literal":{"Value":"true"}}},
        "fontFamily":{"expr":{"Literal":{"Value":"'Segoe UI'"}}},
        "fontSize":{"expr":{"Literal":{"Value":"9L"}}},
        "bold":{"expr":{"Literal":{"Value":"false"}}},
        "matchValueAlignment":{"expr":{"Literal":{"Value":"true"}}}
      },"selector":{"id":"default"}}],
      "spacing": [{"properties":{"verticalSpacing":{"expr":{"Literal":{"Value":"3L"}}}},"selector":{"id":"default"}}],
      "value": [{"properties":{
        "fontFamily":{"expr":{"Literal":{"Value":"'wf_standard-font, helvetica, arial, sans-serif'"}}},
        "fontSize":{"expr":{"Literal":{"Value":"22L"}}},
        "bold":{"expr":{"Literal":{"Value":"true"}}}
      },"selector":{"id":"default"}}],
      "padding": [{"properties":{
        "paddingSelection":{"expr":{"Literal":{"Value":"'Custom'"}}},
        "leftMargin":{"expr":{"Literal":{"Value":"10L"}}},
        "rightMargin":{"expr":{"Literal":{"Value":"5L"}}},
        "topMargin":{"expr":{"Literal":{"Value":"15L"}}},
        "bottomMargin":{"expr":{"Literal":{"Value":"5L"}}},
        "paddingUniform":{"expr":{"Literal":{"Value":"15L"}}},
        "paddingIndividual":{"expr":{"Literal":{"Value":"false"}}}
      },"selector":{"id":"default"}}],
      "divider": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}},"selector":{"id":"default"}}],
      "cardCalloutArea": [{"properties":{
        "paddingIndividual":{"expr":{"Literal":{"Value":"false"}}},
        "paddingTop":{"expr":{"Literal":{"Value":"0L"}}},
        "paddingBottom":{"expr":{"Literal":{"Value":"0L"}}}
      },"selector":{"id":"default"}}],
      "border": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}},"selector":{"id":"default"}}],
      "fillCustom": [
        {"properties":{"show":{"expr":{"Literal":{"Value":"true"}}}}},
        {"properties":{
          "fillColor":{"solid":{"color":{"expr":{"ThemeDataColor":{"ColorId":0,"Percent":0}}}}},
          "transparency":{"expr":{"Literal":{"Value":"0D"}}}
        },"selector":{"id":"default"}}
      ],
      "shapeCustomRectangle": [{"properties":{"rectangleRoundedCurve":{"expr":{"Literal":{"Value":"8L"}}}},"selector":{"id":"default"}}]
    },
    "visualContainerObjects": {
      "title": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}}],
      "subTitle": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}}],
      "padding": [{"properties":{
        "top":{"expr":{"Literal":{"Value":"0L"}}},
        "bottom":{"expr":{"Literal":{"Value":"0L"}}},
        "left":{"expr":{"Literal":{"Value":"0L"}}},
        "right":{"expr":{"Literal":{"Value":"0L"}}}
      }}],
      "background": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}}],
      "dropShadow": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}}],
      "border": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}}}}],
      "spacing": [
        {"properties":{
          "customizeSpacing":{"expr":{"Literal":{"Value":"true"}}},
          "spaceBelowSubTitle":{"expr":{"Literal":{"Value":"16D"}}},
          "spaceAbovePlotArea":{"expr":{"Literal":{"Value":"16D"}}}
        }},
        {"properties":{"verticalSpacing":{"expr":{"Literal":{"Value":"2D"}}}},"selector":{"id":"default"}}
      ]
    },
    "drillFilterOtherVisuals": true
  }
}
```

Adicione uma projection por KPI (2 a 6). Em **1920×1080**: `position { "x": 22, "y": 122, "z": 6000, "height": 128, "width": 1878 }`, `value.fontSize: 26D`, `label.fontSize: 14D`.

**Unidade por tile — o padrão automático mente.** Sem `labelDisplayUnits` explícito, o card abrevia tudo pela
mesma régua e 8.376 pedidos viram `8,4 Mil`. Defina a unidade do caso geral na entrada `{"id": "default"}` e
sobrescreva por medida com `selector.metadata` (o `queryRef` da projection) — moeda grande em milhões,
contagens e ticket no valor cheio. Trecho parcial de `objects.value`:

```json
{
  "value": [
    {"properties":{"fontSize":{"expr":{"Literal":{"Value":"22L"}}},"bold":{"expr":{"Literal":{"Value":"true"}}},
      "labelDisplayUnits":{"expr":{"Literal":{"Value":"1000000D"}}},"labelPrecision":{"expr":{"Literal":{"Value":"1L"}}}},
     "selector":{"id":"default"}},
    {"properties":{"labelDisplayUnits":{"expr":{"Literal":{"Value":"1D"}}},"labelPrecision":{"expr":{"Literal":{"Value":"0L"}}}},
     "selector":{"metadata":"<TABELA_MEDIDAS>.<MEDIDA_CONTAGEM>"}}
  ]
}
```

`labelDisplayUnits`: `0` automático, `1` nenhum (valor cheio), `1000`, `1000000`, `1000000000`. A mesma dupla
`labelDisplayUnits` + `labelPrecision` existe em `labels` (rótulos de gráfico) e, por coluna, em
`columnFormatting` de `tableEx`/`pivotTable`.

### Reference label (comparativo abaixo do valor — opcional)

Padrão usado no projeto de referência para exibir um comparativo (ex.: "Ano Anterior") dentro de um tile, com cor condicional verde/vermelha. Três objetos por tile-alvo, todos com `selector.metadata` apontando para a medida do tile:

```json
"referenceLabel": [{
  "properties": { "value": { "expr": { "Measure": { "Expression": { "SourceRef": { "Entity": "<TABELA_MEDIDAS>" } }, "Property": "<MEDIDA_COMPARATIVA>" } } } },
  "selector": { "data": [{"dataViewWildcard":{"matchingOption":0}}], "metadata": "<TABELA_MEDIDAS>.<MEDIDA_DO_TILE>", "id": "field-<UUID>", "order": 0 }
}],
"referenceLabelTitle": [{
  "properties": {
    "titleContentType": { "expr": { "Literal": { "Value": "'custom'" } } },
    "titleText": { "expr": { "Literal": { "Value": "'Ano Anterior'" } } }
  },
  "selector": { "metadata": "<TABELA_MEDIDAS>.<MEDIDA_DO_TILE>", "id": "field-<UUID>" }
}],
"referenceLabelValue": [
  {
    "properties": { "valueFontColor": { "solid": { "color": { "expr": { "Conditional": { "Cases": [
      { "Condition": { "Comparison": { "ComparisonKind": 2, "Left": { "Measure": { "Expression": { "SourceRef": { "Entity": "<TABELA_MEDIDAS>" } }, "Property": "<MEDIDA_CONDICAO>" } }, "Right": { "Literal": { "Value": "<LIMIAR>D" } } } }, "Value": { "Literal": { "Value": "'#499f79'" } } },
      { "Condition": { "Comparison": { "ComparisonKind": 3, "Left": { "Measure": { "Expression": { "SourceRef": { "Entity": "<TABELA_MEDIDAS>" } }, "Property": "<MEDIDA_CONDICAO>" } }, "Right": { "Literal": { "Value": "<LIMIAR>D" } } } }, "Value": { "Literal": { "Value": "'#A50000'" } } }
    ] } } } } } },
    "selector": { "data": [{"dataViewWildcard":{"matchingOption":0}}], "metadata": "<TABELA_MEDIDAS>.<MEDIDA_DO_TILE>" }
  },
  { "properties": { "valueBold": { "expr": { "Literal": { "Value": "true" } } } }, "selector": { "metadata": "<TABELA_MEDIDAS>.<MEDIDA_DO_TILE>" } }
]
```

Cores do padrão: `#499f79` (positivo) e `#A50000` (negativo). `ComparisonKind`: 2 = `>=`, 3 = `<`. O `id: "field-<UUID>"` é um UUID novo prefixado com `field-`, repetido entre `referenceLabel` e `referenceLabelTitle`.

> **Acessibilidade:** `#499f79` tem ~3,4:1 sobre branco (abaixo do AA 4,5:1 para texto pequeno). Se o projeto
> exigir AA, use `#2E7D32` (positivo) / `#B42318` (negativo). Como a cor não deve ser o único canal, traga o
> sinal no próprio valor via format string da medida comparativa (`+0.0%;-0.0%` → `+3,4%` / `-1,2%`).

---

## 9. Template: Gráfico (Chart)

### Princípios de visualização limpa (SWD — Storytelling with Data)

1. **Sem título de eixo** — `showAxisTitle: false` em categoryAxis e valueAxis (o título do gráfico já dá contexto)
2. **Sem subtítulo** — `subTitle show: false` no `visualContainerObjects`
3. **Font dos eixos: 9D** — pequena e discreta, cor cinza (#757575)
4. **Rótulos de dados (objeto `labels`) vs Eixo — NUNCA ambos** — se `labels` ON → valueAxis OFF + gridlines OFF. Se valueAxis ON → `labels` OFF + gridlines sutis (#EEEEEE). (O objeto chama-se `labels`; `dataLabels` não existe e é ignorado.)
5. **Rótulos de dados** — preferencialmente em gráficos de barra/coluna, tamanho 9D, cor #757575 (sempre neutros, nunca na cor de destaque). Quando ativados, ocultar valueAxis.
6. **Legenda** — posição Top, tamanho 9D, apenas quando há 2+ séries. Para 2 séries, prefira label direto na série.
7. **Título narrativo** — `Segoe UI Semibold`, 10D, cor #1A3C34. Comunique o insight ("Receita cresceu 12%") ao invés de apenas o tema ("Receita Mensal"). Sempre com `titleWrap: true`.
8. **Sort** — sempre explícito (Ascending para temporal, Descending para ranking)
9. **Cor estratégica** — cinza (#999999) para contexto/referência, cor primária (#2E7D32) para destaque. Máximo 3 cores por gráfico.
10. **Sem marcadores em linhas** — `showMarker: false` por padrão (exceto ponto de destaque isolado)
11. **Barras > espaço** — barras devem ser mais largas que o gap entre elas
12. **Sem 3D, gradientes ou sombras em barras** — simplicidade sempre
13. **Sem borda do gráfico** se não agrega informação — use espaço branco para separar
14. **Colunas até 6 períodos; linha a partir de 7 pontos** — 12 meses é linha
15. **Barras começam em zero** — `valueAxis.start: 0` quando o eixo de valores estiver visível; `innerPadding` 20–30
16. **Gradiente só para reforçar ordenação** (entre barras): FillRule `linearGradient2` com hex `Literal` — `ThemeDataColor` dentro de FillRule renderiza preto

### ⚠️ Query Wells — REGRA CRÍTICA

| visualType | Well do Eixo/Categoria | Well dos Valores | Outros roles |
|------------|------------------------|------------------|---|
| `lineChart` | `Category` | `Y` | `Series`, `Y2` (só lineChart), `Tooltips` |
| `clusteredBarChart` / `clusteredColumnChart` | `Category` | `Y` | `Series`, `Rows` (small multiples), `Tooltips` |
| `slicer` / `listSlicer` | `Values` | — | `Tooltips` |
| `cardVisual` | — | `Data` | `Rows` (small multiples), `Tooltips` |
| `tableEx` | — | `Values` | — |
| `pivotTable` | `Rows`, `Columns` | `Values` | — |

**NUNCA use `"Values"` como query well em gráficos (lineChart, clusteredBarChart, clusteredColumnChart).** O well correto para medidas nesses visuais é `"Y"`. Se usar "Values", o gráfico renderiza sem dados. Confirme com `powerbi-report-author catalog describe <visualType>`.

`"active": true` só em projeções de hierarquia de drill em gráficos cartesianos — **nunca** em `tableEx`/`pivotTable` (colunas somem).

### Template de query para gráficos (1 série)

```json
"query": {
  "queryState": {
    "Category": {
      "projections": [{
        "field": { "Column": { "Expression": { "SourceRef": { "Entity": "<ENTIDADE_CATEGORIA>" } }, "Property": "<COLUNA_CATEGORIA>" } },
        "queryRef": "<ENTIDADE_CATEGORIA>.<COLUNA_CATEGORIA>",
        "nativeQueryRef": "<COLUNA_CATEGORIA>",
        "active": true
      }]
    },
    "Y": {
      "projections": [{
        "field": { "Measure": { "Expression": { "SourceRef": { "Entity": "<TABELA_MEDIDAS>" } }, "Property": "<NOME_MEDIDA>" } },
        "queryRef": "<TABELA_MEDIDAS>.<NOME_MEDIDA>",
        "nativeQueryRef": "<NOME_MEDIDA>"
      }]
    }
  },
  "sortDefinition": {
    "sort": [{ "field": { "Measure": { "Expression": { "SourceRef": { "Entity": "<TABELA_MEDIDAS>" } }, "Property": "<NOME_MEDIDA>" } }, "direction": "<Ascending|Descending>" }]
  }
}
```

`sortDefinition` é propriedade de `query` — fora dali é ignorado e o gráfico ordena alfabeticamente. Meses em
texto ordenam alfabeticamente: use a coluna de data ou `AnoMesNumero` numérico com `sortByColumn` no TMDL.

### Template de query para gráficos (2 séries no Y)

```json
"query": {
  "queryState": {
    "Category": {
      "projections": [{
        "field": { "Column": { "Expression": { "SourceRef": { "Entity": "<ENTIDADE_CATEGORIA>" } }, "Property": "<COLUNA_CATEGORIA>" } },
        "queryRef": "<ENTIDADE_CATEGORIA>.<COLUNA_CATEGORIA>",
        "nativeQueryRef": "<COLUNA_CATEGORIA>",
        "active": true
      }]
    },
    "Y": {
      "projections": [
        {
          "field": { "Measure": { "Expression": { "SourceRef": { "Entity": "<TABELA_MEDIDAS>" } }, "Property": "<MEDIDA_1>" } },
          "queryRef": "<TABELA_MEDIDAS>.<MEDIDA_1>",
          "nativeQueryRef": "<MEDIDA_1>"
        },
        {
          "field": { "Measure": { "Expression": { "SourceRef": { "Entity": "<TABELA_MEDIDAS>" } }, "Property": "<MEDIDA_2>" } },
          "queryRef": "<TABELA_MEDIDAS>.<MEDIDA_2>",
          "nativeQueryRef": "<MEDIDA_2>"
        }
      ]
    }
  },
  "sortDefinition": {
    "sort": [{ "field": { "Column": { "Expression": { "SourceRef": { "Entity": "<ENTIDADE_CATEGORIA>" } }, "Property": "<COLUNA_CATEGORIA>" } }, "direction": "Ascending" }]
  }
}
```

Coluna agregada (sem medida): `"Aggregation": {"Expression": {"Column": {...}}, "Function": 0}` com
`queryRef: "Sum(<TABELA>.<COLUNA>)"` e `nativeQueryRef: "Sum of <COLUNA>"` — sem esse `nativeQueryRef` o visual
fica em branco (ver `pbir-structure.md` §5.1).

### VisualContainerObjects padrão (aplicar em TODOS os gráficos)

```json
"visualContainerObjects": {
  "dropShadow": [{"properties":{
    "show":{"expr":{"Literal":{"Value":"true"}}},
    "color":{"solid":{"color":{"expr":{"Literal":{"Value":"'#B0BEC5'"}}}}},
    "preset":{"expr":{"Literal":{"Value":"'Custom'"}}},
    "shadowSpread":{"expr":{"Literal":{"Value":"0L"}}},
    "shadowBlur":{"expr":{"Literal":{"Value":"8L"}}},
    "angle":{"expr":{"Literal":{"Value":"90L"}}},
    "shadowDistance":{"expr":{"Literal":{"Value":"3L"}}},
    "transparency":{"expr":{"Literal":{"Value":"75L"}}}
  }}],
  "background": [{"properties":{
    "show":{"expr":{"Literal":{"Value":"true"}}},
    "color":{"solid":{"color":{"expr":{"Literal":{"Value":"'#FFFFFF'"}}}}},
    "transparency":{"expr":{"Literal":{"Value":"0D"}}}
  }}],
  "border": [{"properties":{
    "show":{"expr":{"Literal":{"Value":"true"}}},
    "color":{"solid":{"color":{"expr":{"Literal":{"Value":"'#E0E4E2'"}}}}},
    "radius":{"expr":{"Literal":{"Value":"8L"}}},
    "width":{"expr":{"Literal":{"Value":"1D"}}}
  }}],
  "title": [{"properties":{
    "show":{"expr":{"Literal":{"Value":"true"}}},
    "text":{"expr":{"Literal":{"Value":"'<TÍTULO DO GRÁFICO>'"}}},
    "titleWrap":{"expr":{"Literal":{"Value":"true"}}},
    "fontColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#1A3C34'"}}}}},
    "fontSize":{"expr":{"Literal":{"Value":"10D"}}},
    "bold":{"expr":{"Literal":{"Value":"true"}}},
    "fontFamily":{"expr":{"Literal":{"Value":"'''Segoe UI Semibold'', wf_segoe-ui_semibold, helvetica, arial, sans-serif'"}}}
  }}],
  "subTitle": [{"properties":{"show":{"expr":{"Literal":{"Value":"false"}}},"fontSize":{"expr":{"Literal":{"Value":"'12'"}}}}}],
  "spacing": [{"properties":{
    "customizeSpacing":{"expr":{"Literal":{"Value":"true"}}},
    "verticalSpacing":{"expr":{"Literal":{"Value":"2D"}}},
    "spaceBelowSubTitle":{"expr":{"Literal":{"Value":"16D"}}}
  }}],
  "padding": [{"properties":{
    "top":{"expr":{"Literal":{"Value":"14D"}}},
    "bottom":{"expr":{"Literal":{"Value":"16D"}}},
    "left":{"expr":{"Literal":{"Value":"16D"}}},
    "right":{"expr":{"Literal":{"Value":"16D"}}}
  }}],
  "general": [{"properties":{
    "altText":{"expr":{"Literal":{"Value":"'<INSIGHT E VALOR — ex.: Receita mensal dos últimos 12 meses, crescimento de 12% sobre o ano anterior>'"}}}
  }}]
}
```

- Em 1920×1080: `title.fontSize: 14D` (§4B).
- **Cascata de formatação:** um grupo em `objects` com **uma** propriedade explícita deixa de herdar as demais cores do tema para aquele grupo. Ao definir `title.fontSize`, defina também `fontColor`; ao definir `valueAxis.fontSize`, defina `labelColor`.
- Ao definir qualquer propriedade em `visualContainerObjects`, defina também `padding` no mesmo bloco (senão o visual pode voltar ao padding de ~5 px do padrão).
- `altText` (VCO `general`) aceita `Literal` ou medida para texto dinâmico — escreva o insight, nunca só o tipo do gráfico (§14).

### Objects padrão para eixos (aplicar em TODOS os gráficos)

```json
"objects": {
  "categoryAxis": [{"properties":{
    "showAxisTitle":{"expr":{"Literal":{"Value":"false"}}},
    "fontSize":{"expr":{"Literal":{"Value":"9D"}}},
    "labelColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#757575'"}}}}},
    "innerPadding":{"expr":{"Literal":{"Value":"30L"}}}
  }}],
  "valueAxis": [{"properties":{
    "showAxisTitle":{"expr":{"Literal":{"Value":"false"}}},
    "fontSize":{"expr":{"Literal":{"Value":"9D"}}},
    "labelColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#757575'"}}}}},
    "gridlineShow":{"expr":{"Literal":{"Value":"true"}}},
    "gridlineColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#EEEEEE'"}}}}}
  }}]
}
```

### Cores por série (dataPoint)

Para gráficos com 2 séries (ex: valor atual vs comparação):
```json
"dataPoint": [
  {"properties":{"fill":{"solid":{"color":{"expr":{"Literal":{"Value":"'#2E7D32'"}}}}}},"selector":{"metadata":"<TABELA_MEDIDAS>.<MEDIDA_1>"}},
  {"properties":{"fill":{"solid":{"color":{"expr":{"Literal":{"Value":"'#F57C00'"}}}}}},"selector":{"metadata":"<TABELA_MEDIDAS>.<MEDIDA_2>"}}
]
```

> **Correção:** `selector.metadata` é o **queryRef** da projection (`Tabela.Medida` ou `Sum(Tabela.Coluna)`), nunca o nome curto nem o `displayName`. Em visuais não cartesianos (pie, donut, treemap, scatter, funnel) o `metadata` é ignorado — use `scopeId`. `ThemeDataColor` com seletor `metadata` resolve branco/preto: em `dataPoint` por série use hex `Literal` (o `color_map`, §1).

**Série vinda de coluna (`Series` = categoria, não medida): `metadata` não serve, o seletor é `scopeId`.** Sem
isso as cores saem na ordem do tema pela ordem **alfabética** dos valores. Uma entrada por valor, com o hex do `color_map`:

```json
"dataPoint": [
  {"properties":{"fill":{"solid":{"color":{"expr":{"Literal":{"Value":"'#1A3C34'"}}}}}},
   "selector":{"data":[{"scopeId":{"Comparison":{"ComparisonKind":0,
     "Left":{"Column":{"Expression":{"SourceRef":{"Entity":"<TABELA>"}},"Property":"<COLUNA_SERIE>"}},
     "Right":{"Literal":{"Value":"'<VALOR_1>'"}}}}}]}},
  {"properties":{"fill":{"solid":{"color":{"expr":{"Literal":{"Value":"'#2E7D32'"}}}}}},
   "selector":{"data":[{"scopeId":{"Comparison":{"ComparisonKind":0,
     "Left":{"Column":{"Expression":{"SourceRef":{"Entity":"<TABELA>"}},"Property":"<COLUNA_SERIE>"}},
     "Right":{"Literal":{"Value":"'<VALOR_2>'"}}}}}]}}
]
```

`ComparisonKind: 0` é igualdade; o valor vai entre aspas simples dentro do `Literal`. Fixar cor por valor de dado
é aceitável para dimensões estáveis e poucas (canal, status, segmento) — acima de 4 valores, prefira a paleta do
tema e destaque uma série só.

Para gráficos com 1 série:

⚠️ **`fill` sem selector em gráfico de 1 série deixa as barras/colunas INVISÍVEIS** (os dados só aparecem no tooltip). `fill` exige selector `metadata`; para a cor base de série única a propriedade correta é `dataPoint.defaultColor`:

```json
"dataPoint": [{"properties":{"defaultColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#2E7D32'"}}}}}}}]
```

### Rótulos de dados — objeto `labels` (apenas para gráficos de barra)

> **Correção:** o objeto de rótulos de dados dos gráficos cartesianos chama-se **`labels`** (propriedades `show`, `fontSize`, `color`, `labelPrecision`, `labelDisplayUnits`, `labelPosition`). **`dataLabels` não existe** — uma entrada com esse nome é ignorada silenciosamente (`powerbi-report-author formatting describe-object clusteredColumnChart labels`).

```json
"labels": [{"properties":{
  "show":{"expr":{"Literal":{"Value":"true"}}},
  "fontSize":{"expr":{"Literal":{"Value":"9D"}}},
  "color":{"solid":{"color":{"expr":{"Literal":{"Value":"'#757575'"}}}}}
}}]
```

Formato: abreviado em card e eixo (`labelDisplayUnits` milhões/milhares), exato em tabela e tooltip; percentual
com 0 decimais acima de 10 %, 1 decimal abaixo.

### Legenda (para gráficos com 2+ séries)

```json
"legend": [{"properties":{
  "show":{"expr":{"Literal":{"Value":"true"}}},
  "fontSize":{"expr":{"Literal":{"Value":"9D"}}},
  "position":{"expr":{"Literal":{"Value":"'Top'"}}}
}}]
```

### Line chart: estilos de linha

```json
"lineStyles": [
  {"properties":{"strokeWidth":{"expr":{"Literal":{"Value":"3D"}}},"lineStyle":{"expr":{"Literal":{"Value":"'solid'"}}}},"selector":{"metadata":"<MEDIDA_PRINCIPAL>"}},
  {"properties":{"strokeWidth":{"expr":{"Literal":{"Value":"2D"}}},"lineStyle":{"expr":{"Literal":{"Value":"'dashed'"}}}},"selector":{"metadata":"<MEDIDA_COMPARAÇÃO>"}}
]
```

(`<MEDIDA_PRINCIPAL>` / `<MEDIDA_COMPARAÇÃO>` = queryRef completo, ex.: `Medidas.Receita`.) Linha de referência
(meta, média): objeto `y1AxisReferenceLine` com `value` (ou medida), `lineColor` `#A19F9D`, `style` `dashed` e
`dataLabelText` `ValueAndName` — confirme com `formatting describe-object lineChart y1AxisReferenceLine`.

### 9.9 Tabela e matriz (`tableEx` / `pivotTable`)

Regras de layout:
- Altura mínima **240 px** (~8 linhas); 280–320 preferido; expanda até o fim do canvas em vez de deixar a tabela apertada com scroll.
- Mais de 20 linhas → filtro TopN no visual ou paginação por slicer; totais só em medidas aditivas (nunca em média ou %).
- Barra de dados na coluna principal (`columnFormatting.dataBars`), ícone de status por `values.icon` (formatação condicional), cabeçalho `#F3F2F1` bold 10–11 pt; matriz com `rowHeaders.stepped` para hierarquia.
- `columnHeaders.columnAdjustment: 'growToFit'` + `autoSizeColumnWidth: true` como padrão (opt-out só para coluna de imagem, skill `svg-dax`).
- **`stylePreset: 'None'`** (em `visualContainerObjects`) é obrigatório quando você define cores custom — sem isso as cores são ignoradas sem erro.
- **`values.fontColor` estático não tem efeito**: use `fontColorPrimary`/`fontColorSecondary` junto com `backColorPrimary`/`backColorSecondary` (banding).

Trecho parcial de `objects` (contém `...`):

```json
{
  "columnHeaders": [{"properties":{
    "autoSizeColumnWidth":{"expr":{"Literal":{"Value":"true"}}},
    "columnAdjustment":{"expr":{"Literal":{"Value":"'growToFit'"}}},
    "fontSize":{"expr":{"Literal":{"Value":"10D"}}},
    "bold":{"expr":{"Literal":{"Value":"true"}}},
    "fontColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#1A1A1A'"}}}}},
    "backColor":{"solid":{"color":{"expr":{"Literal":{"Value":"'#F3F2F1'"}}}}}
  }}],
  "values": [{"properties":{
    "fontSize":{"expr":{"Literal":{"Value":"10D"}}},
    "fontColorPrimary":{"solid":{"color":{"expr":{"Literal":{"Value":"'#1A1A1A'"}}}}},
    "fontColorSecondary":{"solid":{"color":{"expr":{"Literal":{"Value":"'#1A1A1A'"}}}}},
    "backColorPrimary":{"solid":{"color":{"expr":{"Literal":{"Value":"'#FFFFFF'"}}}}},
    "backColorSecondary":{"solid":{"color":{"expr":{"Literal":{"Value":"'#F4F6F5'"}}}}}
  }}],
  "grid": [{"properties":{"rowPadding":{"expr":{"Literal":{"Value":"3D"}}}}}],
  "...":"total, columnFormatting (dataBars), values.icon conforme pbir-structure.md"
}
```

---

## 10. Tema Customizado (JSON para RegisteredResources)

Salvar como `Coinest_Inspired_Green.json` em `StaticResources/RegisteredResources/`:

```json
{
  "$schema": "https://raw.githubusercontent.com/microsoft/powerbi-desktop-samples/main/Report%20Theme%20JSON%20Schema/reportThemeSchema-2.153.json",
  "name": "Coinest_Inspired_Green.json",
  "dataColors": ["#2E7D32", "#F57C00", "#558B2F", "#81C784", "#1A3C34", "#A5D6A7", "#F57C00", "#FFB74D"],
  "background": "#F4F6F5",
  "foreground": "#1A1A1A",
  "tableAccent": "#2E7D32",
  "textClasses": {
    "callout": { "fontSize": 24, "fontFace": "Segoe UI Semibold", "color": "#1A1A1A" },
    "title": { "fontSize": 14, "fontFace": "Segoe UI Semibold", "color": "#1A3C34" },
    "header": { "fontSize": 12, "fontFace": "Segoe UI Semibold", "color": "#1A1A1A" },
    "label": { "fontSize": 10, "fontFace": "Segoe UI", "color": "#757575" }
  },
  "visualStyles": {
    "*": {
      "*": {
        "background": [{ "color": { "solid": { "color": "#FFFFFF" } }, "transparency": 0 }],
        "border": [{ "show": true, "color": { "solid": { "color": "#E0E4E2" } }, "radius": 8 }],
        "dropShadow": [{ "show": true, "color": { "solid": { "color": "#B0BEC5" } }, "shadowBlur": 8, "shadowDistance": 3, "transparency": 75 }]
      }
    }
  }
}
```

### Registro do tema em `report.json` (3 lugares precisam bater — verificado em projeto salvo pelo Desktop)

1. `themeCollection.customTheme.name` = nome do arquivo **com `.json`** (ex.: `"Coinest_Inspired_Green.json"`), `type: "RegisteredResources"`.
2. Em `resourcePackages` → `RegisteredResources` → `items`: `name` **e** `path` = só o nome do arquivo com `.json` (o `path` é relativo a `StaticResources/RegisteredResources/`; um prefixo como `"RegisteredResources/Coinest_Inspired_Green.json"` faz o Desktop **ignorar o tema silenciosamente**).
3. O campo `name` **dentro** do JSON do tema = o mesmo nome do arquivo com `.json` (como no bloco acima).

```json
{
  "themeCollection": {
    "customTheme": { "name": "Coinest_Inspired_Green.json", "reportVersionAtImport": { "visual": "2.11.0", "report": "3.4.0", "page": "2.3.1" }, "type": "RegisteredResources" }
  },
  "resourcePackages": [
    { "name": "RegisteredResources", "type": "RegisteredResources",
      "items": [ { "name": "Coinest_Inspired_Green.json", "path": "Coinest_Inspired_Green.json", "type": "CustomTheme" } ] }
  ]
}
```

(Trecho parcial de `report.json`; copie `reportVersionAtImport` de um `report.json` salvo pelo Desktop.) Valide o
tema com `powerbi-report-author preview-themes <Projeto>.Report`.

### Salvaguardas por tipo de visual (opcional — acrescentar ao `visualStyles` do tema)

Blocos por tipo que evitam as quebras mais comuns do wildcard (textbox e cardVisual sem padding/fundo herdados;
tabela com grow-to-fit e cores de texto; gráficos com `labels`). Usam só cores da paleta do kit; mescle dentro de
`visualStyles`, ao lado do `"*"`:

```json
{
  "visualStyles": {
    "textbox": {
      "*": {
        "background": [{ "show": false }],
        "border": [{ "show": false }],
        "padding": [{ "top": 0, "bottom": 0, "left": 0, "right": 0 }]
      }
    },
    "cardVisual": {
      "*": {
        "background": [{ "show": false }],
        "border": [{ "show": false }],
        "padding": [{ "top": 0, "bottom": 0, "left": 0, "right": 0 }],
        "title": [{ "show": false }],
        "cardCalloutArea": [{ "$id": "default", "paddingUniform": 0 }],
        "spacing": [{ "$id": "default", "verticalSpacing": 3 }]
      }
    },
    "tableEx": {
      "*": {
        "columnHeaders": [{ "autoSizeColumnWidth": true, "columnAdjustment": "growToFit", "fontSize": 10, "bold": true, "fontColor": { "solid": { "color": "#1A1A1A" } }, "backColor": { "solid": { "color": "#F3F2F1" } } }],
        "values": [{ "fontSize": 10, "fontColorPrimary": { "solid": { "color": "#1A1A1A" } }, "fontColorSecondary": { "solid": { "color": "#1A1A1A" } }, "backColorPrimary": { "solid": { "color": "#FFFFFF" } }, "backColorSecondary": { "solid": { "color": "#F4F6F5" } } }]
      }
    },
    "pivotTable": {
      "*": {
        "columnHeaders": [{ "autoSizeColumnWidth": true, "columnAdjustment": "growToFit", "fontSize": 10, "bold": true, "fontColor": { "solid": { "color": "#1A1A1A" } }, "backColor": { "solid": { "color": "#F3F2F1" } } }],
        "rowHeaders": [{ "fontSize": 10, "fontColor": { "solid": { "color": "#1A1A1A" } } }],
        "values": [{ "fontSize": 10, "fontColorPrimary": { "solid": { "color": "#1A1A1A" } }, "fontColorSecondary": { "solid": { "color": "#1A1A1A" } }, "backColorPrimary": { "solid": { "color": "#FFFFFF" } }, "backColorSecondary": { "solid": { "color": "#F4F6F5" } } }]
      }
    },
    "lineChart": {
      "*": {
        "lineStyles": [{ "showMarker": false, "strokeWidth": 3 }],
        "labels": [{ "show": false }]
      }
    },
    "clusteredColumnChart": {
      "*": {
        "labels": [{ "show": true }],
        "valueAxis": [{ "show": false, "gridlineShow": false }]
      }
    },
    "clusteredBarChart": {
      "*": {
        "labels": [{ "show": true }],
        "valueAxis": [{ "show": false, "gridlineShow": false }]
      }
    },
    "slicer": {
      "*": {
        "header": [{ "fontSize": 11, "fontColor": { "solid": { "color": "#1A1A1A" } } }],
        "items": [{ "fontSize": 11, "fontColor": { "solid": { "color": "#1A1A1A" } } }]
      }
    },
    "listSlicer": {
      "*": {
        "padding": [{ "top": 8, "bottom": 8, "left": 8, "right": 8 }]
      }
    },
    "advancedSlicerVisual": {
      "*": {
        "padding": [{ "top": 8, "bottom": 8, "left": 8, "right": 8 }]
      }
    }
  }
}
```

### Mecânica do theme JSON (não altera a paleta do kit)

- **`$schema`**: declare sempre — habilita validação estrutural do tema no editor e no QA.
- **Formato de cor**: dentro de `visualStyles`, TODA cor usa o wrapper `{"solid": {"color": "#hex"}}`. Cor como string pura (`"color": "#E0E4E2"`) diverge do formato do schema; propriedades fora do formato do schema tendem a não ser aplicadas (fallback para o default do Power BI).
- **Camada por tipo de visual / ordem de resolução**: `"*"/"*"` (todos os visuais) → `"<tipo>"/"*"` (um tipo) → propriedades explícitas no `visual.json` (vencem sempre). As chaves devem usar os nomes MODERNOS (`tableEx`, `pivotTable`, `cardVisual`, `textbox`, `listSlicer`, `advancedSlicerVisual`; o slicer clássico continua `slicer`; `barChart` e `clusteredBarChart` são entradas separadas). Chaves legadas (`table`, `card`) não atingem os visuais modernos.
- **Cores estruturais e aliases**: `foreground` = `firstLevelElements`, `secondLevelElements` (eixos, subtítulos), `thirdLevelElements` (gridlines), `fourthLevelElements` (rótulos esmaecidos), `background`, `secondaryBackground`, `tableAccent`. `dataColors` substitui a lista inteira do tema base (41 cores) — informe todas as que vai usar.
- **`shadeColor`/`ThemeDataColor.Percent`**: `Percent` > 0 clareia (mistura com branco), < 0 escurece — use para derivações em vez de hex novos (`powerbi-report-author theme shade-color <hex> <p>`).
- **Wildcard de padding/background**: expandir o wildcard só é seguro se cada tipo de visual afetado for verificado e receber override explícito quando necessário (textbox e cardVisual quebram com padding/background herdados; `tableEx` precisa de grow-to-fit) — sem alterar os valores do kit.
- **`$id: "default"`**: alguns objetos do `cardVisual` no tema exigem o discriminador `"$id": "default"` no item do array (ex.: `cardCalloutArea`, `spacing`, `value`, `label`) para o estilo se aplicar à instância default. No `visual.json`, os objetos que exigem `{"id": "default"}` estão listados na §8 (lista completa, inclusive `label`/`value`); `outline`, `accentBar`, `layout` e `padding` não cascateiam do tema com confiabilidade — defina per-visual (template §8).
- **Chaves opcionais disponíveis no schema** (preencher com cores DA PALETA DO KIT, se/quando o design decidir — sugestão auditada para contraste: `good` `#2E7D32`, `neutral` `#B45309`, `bad` `#B42318`): `good`/`neutral`/`bad` (trio de sentimento para KPIs/CF), `maximum`/`center`/`minimum`/`null` (defaults de gradientes divergentes), `firstLevelElements` (= `foreground`), `secondLevelElements` (eixos/subtítulos), `thirdLevelElements` (gridlines), `fourthLevelElements` (rótulos esmaecidos), `secondaryBackground`. Sem elas, o conditional formatting cai nos defaults do Power BI.
- **Limites da engine**: não há controle por textClass de letter-spacing nem de tabular figures; a classe `title` propaga para a classe derivada `largeTitle` (títulos de visual). Fontes com renderização idêntica em Desktop/Service/mobile/embedded: Segoe UI, DIN, Georgia, Consolas, Arial, Calibri, Tahoma, Verdana — fontes fora da lista exigem cadeia de fallback (`'MinhaFonte', "Segoe UI", sans-serif`).
- **Cache por nome de arquivo**: ao editar um tema existente, o Desktop pode não refletir a mudança no reload — renomeie o arquivo para `<Nome>-<guid>.json` e atualize os três lugares do registro acima, ou feche/reabra o Desktop.

---

## 11. Boas Práticas de Data Storytelling (baseado em Cole Nussbaumer Knaflic — Storytelling with Data)

Estas regras são fundamentais para criar visualizações limpas, claras e eficazes. Cada elemento desnecessário em um gráfico consome carga cognitiva do público. O objetivo é reduzir o "ruído" para que os dados falem por si.

### 11.1 Regra de Ouro: Rótulos de Dados vs Eixo de Valores

**Quando há rótulos de dados (objeto `labels`, show true), o eixo de valores (valueAxis) deve ser ocultado (show: false).** Mostrar ambos é redundância — a mesma informação aparece duas vezes. Escolha um:

| Cenário | `labels` (rótulos de dados) | valueAxis | gridlines |
|---------|-----------|-----------|-----------|
| Valores exatos são importantes (barras, colunas) | `show: true` | `show: false` | `show: false` |
| Tendência geral importa mais (linhas, áreas) | `show: false` | `show: true` | sutil `#EEEEEE` |
| Poucos pontos de dados (≤5 barras) | `show: true` | `show: false` | `show: false` |
| Muitos pontos de dados (>12) | `show: false` | `show: true` | sutil |

Regra prática para PBIR:
- Em `clusteredBarChart` e `clusteredColumnChart`: prefira `labels` ON + valueAxis OFF + gridlines OFF
- Em `lineChart`: prefira valueAxis ON + gridlines sutis + `labels` OFF (exceto ponto de destaque)

### 11.2 Eliminação de Clutter (Desordem Visual)

Remova sistematicamente tudo que não carrega informação:

| Elemento | Ação | Justificativa |
|----------|------|---------------|
| **Borda do gráfico** | `border show: false` ou cor muito sutil | Bordas não informam; use espaço em branco |
| **Gridlines** | Remover ou tornar muito sutis (#EEEEEE, 1px) | Se tem rótulos de dados (`labels`), remover completamente |
| **Marcadores de linha** | Não usar em lineChart (exceto destaque) | Poluem a visualização sem agregar |
| **Títulos de eixo** | `showAxisTitle: false` sempre | O contexto já está no título do gráfico |
| **Tick marks** | Reduzir ao mínimo necessário | Menos marcas = menos ruído visual |
| **Efeitos 3D** | Jamais usar | Distorcem a comparação de valores |
| **Gradientes/sombras em barras** | Não usar | Simplicidade > decoração |
| **SubTítulo do visual** | `subTitle show: false` | Raramente necessário |
| **Legenda separada** | Preferir label direto na série | Evita "ida e volta" do olhar |

### 11.3 Uso Estratégico de Cor

Cor deve ser usada com parcimônia e intenção. A filosofia SWD é: **projete em cinza primeiro, depois adicione UMA cor de destaque.**

**Regras práticas para PBIR:**

1. **1 série de dados** → Use apenas a cor primária (#2E7D32). Sem legenda.
2. **2 séries comparativas** → Cor primária para o destaque + cinza (#999999) para a referência (ex: ano atual vs anterior)
3. **Destaque estratégico** → Use cor forte (#F57C00 laranja ou #2E7D32 verde) APENAS no elemento que conta a história. O restante em cinza neutro.
4. **Nunca usar mais de 3 cores** em um único gráfico — se precisar de mais, repense a visualização.
5. **Evite vermelho+verde juntos** — inacessível para daltônicos. Use laranja (#F57C00) no lugar de vermelho.
6. **Consistência** — a mesma medida deve ter a mesma cor em todos os visuais da página e do relatório (`color_map`, §1).
7. **Verde, laranja/âmbar e vermelho são semânticos** (bom / alerta / ruim) — nunca como única forma de transmitir status: pareie com ícone, seta, rótulo ou posição (8 % dos homens não distinguem verde de vermelho). Como texto, use os tons auditados (`#2E7D32`, `#B45309`, `#B42318`); `#F57C00` só em preenchimento.
8. **Rótulos de dados sempre neutros** (`#757575`), nunca na cor de destaque.

### 11.4 Escolha de Tipo de Gráfico

| Objetivo | Tipo recomendado | Tipo a evitar |
|----------|-----------------|---------------|
| Comparar categorias | `clusteredBarChart` (horizontal) | Pie chart, donut |
| Tendência temporal | `lineChart` | Barras para séries temporais longas |
| Ranking (top N) | `clusteredBarChart` (horizontal, sort desc) | Tabela, column chart |
| Parte do todo | Stacked bar 100% | Pie chart |
| Comparar 2 períodos | `lineChart` com 2 séries (atual + anterior) | Tabela lado a lado |
| Valor único (KPI) | `cardVisual` ou texto simples | Gauge, donut com 1 valor |
| Desvio/variação | Barra positiva/negativa | Linhas para desvios |
| Desvio vs meta ou período | barras divergentes em zero, bullet, `waterfallChart` | barra com baseline arbitrária |
| Composição com poucas fatias | `hundredPercentStackedBarChart`; donut só com ≤ 5 fatias e % rotulado | pizza com muitas fatias, treemap sem hierarquia |
| Distribuição | histograma (colunas por faixa), box plot (custom) | barra única com a média |
| Relação entre duas medidas | `scatterChart` (bolha para 3ª variável) | linha com dois eixos |
| Fluxo / decomposição | `waterfallChart`, `decompositionTreeVisual` | sankey custom sem necessidade |
| Geografia | `azureMap`; barra ordenada quando a geografia é só ranking | `map`/`filledMap` legados, mapa quando ninguém pergunta "onde" |

**Regras de ouro para tipo de gráfico:**
- Se há **1 ou 2 números isolados**, use `cardVisual` ou texto simples — não gaste um gráfico.
- **Barras horizontais** são preferíveis a colunas quando os nomes das categorias são longos.
- **Barras devem ser mais largas que o espaço entre elas** — isso facilita a comparação.
- **Nunca use rótulos de eixo X na diagonal** — se não cabem, use barras horizontais ou abrevie.
- **Pie charts são desencorajados** — o olho humano é ruim em comparar ângulos/áreas.
- **Tendência:** colunas até 6 períodos; linha a partir de 7 pontos (12 meses é linha).
- **Mais de 15 categorias** → agrupar ou TopN; **mais de 4 séries** → small multiples (`Rows` no well).
- **Nunca eixo duplo com unidades diferentes**; **barras sempre começam em zero**.

### 11.5 Títulos que Contam a História

Em vez de títulos descritivos ("Vendas por Mês"), use títulos que comuniquem o insight:

| ❌ Título descritivo | ✅ Título narrativo |
|---------------------|---------------------|
| Receita por Estado | SP lidera com 26% da receita total |
| Vendas Mensais | Receita cresceu 12% vs ano anterior |
| Cancelamentos por Mês | Taxa de cancelamento estável em ~8% |

**Implementação em PBIR:** Use o campo `text` em `visualContainerObjects.title` para comunicar o insight principal (aceita medida para título dinâmico). Se o dado é dinâmico, use o título descritivo como fallback — mas sempre que possível, inclua o "e daí?" ("so what?").

### 11.6 Hierarquia Visual e Princípios de Gestalt

Use estes princípios para organizar a informação na página:

- **Proximidade**: Agrupe visualmente elementos relacionados (cards de KPI em linha, gráficos relacionados lado a lado)
- **Similaridade**: Use mesma cor/estilo para dados da mesma natureza
- **Enclosure**: Use fundo/borda para agrupar (header bar = grupo de navegação)
- **Continuidade**: Alinhe gráficos em grid — o olhar segue linhas naturais
- **Leitura em Z**: Coloque o KPI mais importante no canto superior esquerdo (Card 1)

**Posição = importância:**
- Topo-esquerda → Informação mais importante
- Cards → Resumo executivo (visão em 3 segundos)
- Gráficos superiores → Análise principal
- Gráficos inferiores → Detalhamento / drill-down

**Squint test:** apertando os olhos, um elemento deve saltar (o hero). Se nada salta, a hierarquia está plana; se tudo salta, nada está destacado.

### 11.7 Atributos Pré-Atentivos

Atributos visuais processados pelo cérebro em menos de 250ms. Use UM atributo por gráfico:

| Atributo | Como usar em PBIR |
|----------|-------------------|
| **Cor** | dataPoint fill para destacar uma barra/série |
| **Tamanho** | fontSize maior no card principal (22L vs 18L) |
| **Posição** | Card 1 no canto superior esquerdo |
| **Orientação** | Barras horizontais para ranking, verticais para temporal |

**Regra: use no máximo 1 atributo de destaque por gráfico.** Se tudo está destacado, nada está destacado.

### 11.8 Framework Narrativo

Toda página de dashboard deve seguir o framework "O quê → E daí → E agora":

1. **O quê?** → Cards de KPI mostram os números-chave
2. **E daí?** → Gráficos mostram o contexto (tendência, comparação, composição)
3. **E agora?** → Título narrativo ou callout indica a ação necessária

---

## 12. Regras SWD Aplicadas ao JSON PBIR

Tradução direta das regras de Data Storytelling para propriedades JSON dos visuais:

### 12.1 Gráfico de Barras/Colunas com rótulos de dados (`labels`, sem eixo de valores)

```json
"objects": {
  "labels": [{"properties": {
    "show": {"expr": {"Literal": {"Value": "true"}}},
    "fontSize": {"expr": {"Literal": {"Value": "9D"}}},
    "color": {"solid": {"color": {"expr": {"Literal": {"Value": "'#757575'"}}}}}
  }}],
  "categoryAxis": [{"properties": {
    "show": {"expr": {"Literal": {"Value": "true"}}},
    "showAxisTitle": {"expr": {"Literal": {"Value": "false"}}},
    "fontSize": {"expr": {"Literal": {"Value": "9D"}}}
  }}],
  "valueAxis": [{"properties": {
    "show": {"expr": {"Literal": {"Value": "false"}}},
    "start": {"expr": {"Literal": {"Value": "0D"}}}
  }}]
}
```

### 12.2 Gráfico de Linha sem rótulos de dados (`labels` OFF, com eixo de valores sutil)

```json
"objects": {
  "categoryAxis": [{"properties": {
    "show": {"expr": {"Literal": {"Value": "true"}}},
    "showAxisTitle": {"expr": {"Literal": {"Value": "false"}}},
    "fontSize": {"expr": {"Literal": {"Value": "9D"}}}
  }}],
  "valueAxis": [{"properties": {
    "show": {"expr": {"Literal": {"Value": "true"}}},
    "showAxisTitle": {"expr": {"Literal": {"Value": "false"}}},
    "fontSize": {"expr": {"Literal": {"Value": "9D"}}},
    "gridlineShow": {"expr": {"Literal": {"Value": "true"}}},
    "gridlineColor": {"solid": {"color": {"expr": {"Literal": {"Value": "'#EEEEEE'"}}}}}
  }}],
  "lineStyles": [{"properties": {
    "showMarker": {"expr": {"Literal": {"Value": "false"}}}
  }}],
  "legend": [{"properties": {
    "show": {"expr": {"Literal": {"Value": "true"}}},
    "position": {"expr": {"Literal": {"Value": "'Top'"}}},
    "fontSize": {"expr": {"Literal": {"Value": "9D"}}}
  }}]
}
```

### 12.3 Destaque com Cor Estratégica (1 série destaque + 1 cinza)

```json
"dataPoint": [
  {"properties": {"fill": {"solid": {"color": {"expr": {"Literal": {"Value": "'#2E7D32'"}}}}}},
   "selector": {"metadata": "Medidas.Receita Concluída"}},
  {"properties": {"fill": {"solid": {"color": {"expr": {"Literal": {"Value": "'#999999'"}}}}}},
   "selector": {"metadata": "Medidas.Receita Ano Anterior"}}
]
```

### 12.4 Container Limpo (sem borda, sem sombra desnecessária)

Para gráficos com rótulos de dados (`labels`) onde o visual já é auto-explicativo (lembre: VCO por visual exige `padding` no mesmo bloco):

```json
"visualContainerObjects": {
  "border": [{"properties": {"show": {"expr": {"Literal": {"Value": "false"}}}}}],
  "dropShadow": [{"properties": {"show": {"expr": {"Literal": {"Value": "false"}}}}}],
  "background": [{"properties": {
    "show": {"expr": {"Literal": {"Value": "true"}}},
    "color": {"solid": {"color": {"expr": {"Literal": {"Value": "'#FFFFFF'"}}}}},
    "transparency": {"expr": {"Literal": {"Value": "0D"}}}
  }}],
  "padding": [{"properties": {
    "top": {"expr": {"Literal": {"Value": "14D"}}},
    "bottom": {"expr": {"Literal": {"Value": "16D"}}},
    "left": {"expr": {"Literal": {"Value": "16D"}}},
    "right": {"expr": {"Literal": {"Value": "16D"}}}
  }}]
}
```

---

## 13. Interatividade

Decida a interação por **papel** do visual, não por hábito:

| Papel do visual | Recebe cross-filter dos outros? | Emite? | Como |
|---|---|---|---|
| Cards de KPI | sim, como **filtro** (`DataFilter`) | não | KPI reflete a seleção |
| Contexto / benchmark (meta, ano anterior, média) | **não** (`NoFilter`) | não | a referência não muda com a seleção |
| Gráficos analíticos | sim, como **destaque** (`HighlightFilter`) | sim | mantém o total visível |
| Tabela de detalhe | sim, filtro | sim | |

- A matriz de interações fica em `page.json` → `visualInteractions` (`source`, `target`, `type`: `NoFilter` | `DataFilter` | `HighlightFilter`); o padrão sem entrada é destaque. JSON em `pbir-structure.md`.
- **Drill-through**: página de destino com `pageBinding` (tipo `Drillthrough`), no máximo 2 campos de drill, sempre com **botão voltar** (`actionButton` com `visualLink.type: 'Back'`) e título que diz o contexto ("Pedidos do cliente selecionado").
- **Tooltip page**: 320×240, `pageBinding` tipo `Tooltip`, 1 KPI + 1 mini-gráfico; ligada ao visual por `visualContainerObjects.visualTooltip` (`type: 'Canvas'`, `section`).
- **Bookmarks**: no máximo 8 por relatório, sempre com um bookmark "Reset"; nomes que dizem o estado ("Visão mensal", "Visão acumulada"). Botões por `bookmarkNavigator` ou `actionButton` com `visualLink.type: 'Bookmark'`.
- **Navegação**: `pageNavigator` com até 7 abas; nomes de página que "cheiram" ao destino ("Lojas", não "Página 2").
- **Slicers**: sincronizados por `syncGroup`; nunca parcialmente atrás de gráficos ou tabelas (são controles).
- **Orçamento de cliques**: página executiva responde sem nenhum clique; analítica em até 2 (slicer + drill); tudo além disso vira outra página.

---

## 14. Acessibilidade

- **Contraste**: 4,5:1 para texto normal, 3:1 para texto grande (≥ 18 pt ou 14 pt bold) e para elementos não textuais (barras, ícones). Fórmula WCAG: converta cada canal sRGB para linear (`c/12.92` se ≤ 0,03928, senão `((c+0,055)/1,055)^2,4`), `L = 0,2126R + 0,7152G + 0,0722B`, contraste = `(L1+0,05)/(L2+0,05)`. Teste texto contra o fundo real do visual (branco) **e** contra a página (`#F4F6F5`).
- **Cor nunca é o único canal**: status com ícone/seta/rótulo; séries distinguíveis também por estilo de linha (`solid`/`dashed`) ou rótulo direto.
- **Alt text em todo visual com dado**, guiado pelo insight, não pela estrutura: "Receita mensal dos últimos 12 meses; crescimento de 12% sobre o ano anterior, com queda em julho" (não "gráfico de colunas de receita"). Propriedade `altText` em `visualContainerObjects.general` (aceita `Literal` ou medida para texto dinâmico; até ~300 caracteres) — confirme com `powerbi-report-author formatting describe-object <tipo> general`.
- **Ordem de tabulação** (`position.tabOrder`) = ordem de leitura: header → slicers → cards → gráficos da esquerda para a direita, de cima para baixo. Visuais decorativos (shape do header) fora da ordem.
- **Alvos de clique ≥ 24×24 px**: botões, tiles de slicer, itens de navegação.
- **Fonte mínima 9 pt**; zoom de 200 % sem perder conteúdo (`FitToPage` ajuda; tabelas com scroll interno).
- **Modo de alto contraste do Windows** recolore visuais nativos, não imagens (SVG via DAX mantém as cores — registrar).

Checklist rápido antes de entregar:
1. Todo par texto/fundo passa de 4,5:1 (calcule os que não são da paleta).
2. Nenhum status depende só de cor.
3. Todo gráfico tem alt text com o insight.
4. `tabOrder` definido e coerente com a leitura.
5. Navegação por teclado alcança slicers, botões e bookmarks.
6. Títulos narrativos e subtítulos com unidade/período (leitor de tela lê primeiro o título).
7. Nenhum texto abaixo de 9 pt; nenhum alvo abaixo de 24 px.
8. Página funciona sem hover (tooltip não é a única via para um dado crítico).

---

## 15. Checklist de Criação de Página

Ao criar uma nova página, siga esta ordem:

0. **Perguntar ANTES de gerar (§0)**: tem tema? (se sim, usar as cores do tema) · página 1280×720 ou 1920×1080? (no pipeline: respostas vêm do handoff/`mapa-construcao.md`)
0b. **Escolher o chassi**: header horizontal (§4/§4B, padrão) ou barra lateral de navegação (§4D, 1920×1080) quando o relatório tem várias páginas percorridas o tempo todo — decida antes de posicionar qualquer visual
1. **Gerar hex IDs únicos** para a página e cada visual
2. **Criar page.json** com fundo `#F4F6F5` e `displayOption: FitToPage` (720/1280 ou 1080/1920 conforme resposta)
3. **Header bar** (shape) — z:0, verde escuro, full width
4. **TextBox** — z:11000, título branco sobre o header
5. **Slicers** — z:9000–10000, tipo pela cardinalidade (§7; Ano/Mês = dropdown), canto direito do header, **em 1280×720: y=3 e height máx. 57** (1920×1080: y=14, h=78; barra lateral: y=8, h=78 dentro da faixa de 96), com `syncGroup`
6. **Cards** — z:5000–8000, **UM único cardVisual multi-tile com todas as medidas (§8)** — nunca vários cards separados; **SEM título (show: false)**
7. **Gráficos** — z:1000–4000, grid 2×2 abaixo dos cards (3 visuais → 1 em largura total na linha de baixo, §4), **query well "Y" para medidas**
8. **Atualizar pages.json** — adicionar ao `pageOrder`
9. **OBRIGATÓRIO: subTitle show: false** em TODOS os visuais
10. **Nunca usar** títulos de eixo (`showAxisTitle: false`)
11. **Gridlines**: remover se há rótulos de dados (`labels`); manter sutil se não há
12. **Sempre usar** sort explícito
13. **Sempre usar** `drillFilterOtherVisuals: true`
14. **Schema** — copie o `$schema` de um visual existente do mesmo report; NUNCA rebaixe para `visualContainer/2.8.0` se o projeto usa versão maior. Em report novo sem visuais existentes, o default dos templates deste arquivo (`visualContainer/2.8.0`) permanece válido
15. **Query wells**: `"Y"` para gráficos, `"Values"` para slicers, `"Data"` para cards
16. **Títulos de gráfico**: incluir `titleWrap: true` e `fontFamily` no visualContainerObjects.title
17. **Spacing/Padding**: incluir `spacing` e `padding` no visualContainerObjects dos gráficos
18. **SWD — Rótulos (`labels`) vs Eixo**: se `labels` ON → valueAxis OFF + gridlines OFF (`dataLabels` não existe)
19. **SWD — Cor estratégica**: cinza para contexto, cor forte apenas para destaque
20. **SWD — Sem marcadores**: lineChart com `showMarker: false` (exceto ponto de destaque)
21. **SWD — Barras > espaço**: barras mais largas que o gap entre elas
22. **SWD — Sem 3D/gradientes/sombras desnecessárias**: simplicidade sempre
23. **SWD — Hierarquia visual**: KPI mais importante no Card 1 (topo-esquerda)
24. **SWD — Título narrativo**: quando possível, título comunica o insight, não apenas o tema
25. **Slicer com título**: height mínimo de 55px quando `header.show: true` (40px corta o título); em 1280×720 o máximo é 57px com y=3
26. **Fill do tile do card**: `fillCustom.fillColor` via `ThemeDataColor` (herda o tema) — nunca hardcode hex no tile
27. **Página 1920×1080**: usar posições e fontes da §4B (título 14D, tabelas 10D, slicers 11D, card 26D/14D)
28. **Tabelas** — altura ≥ 240 px, `growToFit`, `stylePreset 'None'` se cores custom, `fontColorPrimary/Secondary` (§9.9)
29. **Cards** — unidade por tile (`labelDisplayUnits`) explícita; prefira `referenceLabel` (contexto) em cada tile; nenhum card nu dominando a página
30. **Interatividade (§13)**: contexto/benchmark com `NoFilter`; cards com `DataFilter`; drill-through com botão voltar; bookmarks ≤ 8 com "Reset"
31. **Acessibilidade (§14)**: contraste ≥ 4,5:1, alt text com insight em todo gráfico, `tabOrder` = ordem de leitura, alvos ≥ 24 px, fonte ≥ 9 pt
32. **Sobreposição e espaço**: `right = x+width` / `bottom = y+height` sem colisão; células vazias ≤ 15–20 %
33. **Validar e ver**: validador da sessão (`pbip:pbip-validator` / `qa-validation` / `powerbi-report-author validate <Projeto>.Report`) → reload via skill `desktop-bridge` (`powerbi-desktop reload`) → screenshot de cada página; corrigir controles cortados e scrollbars antes de entregar
