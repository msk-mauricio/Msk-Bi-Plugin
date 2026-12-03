# Galeria de layouts HTML para o visual HTML Content

> Onze padrões verificados em renderização (Chromium, mesmo motor do visual) com valores de um
> modelo de vendas de exemplo (`fVendas`, `fMetas`, `dVendedor`, `dCalendario` — troque pelas tabelas
> e medidas aprovadas do projeto). Todos respeitam a matriz de sanitização da **lite** (`padroes-html-css.md` §1):
> só CSS, sem JavaScript, sem recurso externo. Convenções: aspas simples nos atributos, tokens de cor
> por medida (`" & [Cor …] & "`), números em CSS via `INT()`/`FORMAT en-US`, rótulos via
> `FORMAT ( …, "pt-BR" )`, escaping `&` → `<` → `>` em texto vindo do modelo. `{{…}}` marca o ponto
> que a medida DAX concatena. CSS estrutural vai no object `stylesheet` do visual; na medida fica só
> o CSS que depende de dado.

| § | Padrão | Quando usar |
|---|---|---|
| 0 | Tokens de cor | pré-requisito de todos os padrões (14 medidas em `91. Cores`) |
| 1 | Tons visuais | escolher o tom do relatório inteiro: plano, suave, contorno, escuro, vidro |
| 2 | Grade bento | home com um KPI hero e KPIs secundários de tamanhos diferentes |
| 3 | Anel de progresso CSS | % de meta sem SVG (conic-gradient) |
| 4 | Ranking | top N com posição, barra na mesma escala e variação |
| 5 | Etapas | processo linear com estado concluído / atual / pendente |
| 6 | Calendário de calor | intensidade diária das últimas N semanas |
| 7 | Funil | etapas com perda entre elas (visitas → pedidos) |
| 8 | Narrativa dinâmica | parágrafo executivo com os números do contexto |
| 9 | Tabela estilizada | lista com barra, pill e zebra quando a tabela nativa não basta |
| 10 | Markdown | notas de versão, glossário, texto longo formatado |
| 11 | Movimento | entrada animada (só CSS) com respeito a `prefers-reduced-motion` |

## 0. Tokens de cor (pré-requisito)

Mesmo catálogo da skill `svg-dax` (`../../svg-dax/references/cores-e-tema.md` — nomes e hex
idênticos; as duas skills compartilham a pasta `91. Cores`, D-17/D-22/D-23). Medidas de texto na
tabela `Medidas`, sem `dataCategory` (convenção do kit: `formatString: "General"`, omitido abaixo
por brevidade):

```tmdl
	measure 'Cor Primária' = "#2E7D32"
		displayFolder: 91. Cores

	measure 'Cor Primária Escura' = "#1A3C34"
		displayFolder: 91. Cores

	measure 'Cor Positiva' = "#2E7D32"
		displayFolder: 91. Cores

	measure 'Cor Alerta' = "#B45309"
		displayFolder: 91. Cores

	measure 'Cor Alerta Preenchimento' = "#F57C00"
		displayFolder: 91. Cores

	measure 'Cor Negativa' = "#B42318"
		displayFolder: 91. Cores

	measure 'Cor Texto' = "#1A1A1A"
		displayFolder: 91. Cores

	measure 'Cor Texto Suave' = "#757575"
		displayFolder: 91. Cores

	measure 'Cor Texto Sobre Destaque' = "#FFFFFF"
		displayFolder: 91. Cores

	measure 'Cor Neutra' = "#999999"
		displayFolder: 91. Cores

	measure 'Cor Trilho' = "#E0E4E2"
		displayFolder: 91. Cores

	measure 'Cor Destaque Suave' = "#A5D6A7"
		displayFolder: 91. Cores

	measure 'Cor Fundo Página' = "#F4F6F5"
		displayFolder: 91. Cores

	measure 'Cor Fundo Card' = "#FFFFFF"
		displayFolder: 91. Cores
```

`Cor Texto`, `Cor Texto Suave`, `Cor Positiva`, `Cor Alerta` e `Cor Negativa` passam de 4,5:1 sobre
branco e sobre `Cor Fundo Página`; `Cor Alerta Preenchimento` e `Cor Destaque Suave` são só
preenchimento. Alfa sem token novo: hex de 8 dígitos (`" & [Cor Primária] & "1A"` ≈ 10 %, `33` ≈
20 %, `B3` ≈ 70 %) — o Chromium do visual aceita `#RRGGBBAA`.

Onde o CSS com tokens mora: ou no `<style>` da medida de conteúdo (padrão dos exemplos abaixo), ou
numa medida de texto separada (`Home CSS HTML`) ligada ao object `stylesheet` do visual — mantém a
medida de conteúdo só com markup e ainda usa os tokens (JSON em `binding-pbir-html.md` §3).

## 1. Tons visuais

Mesmo markup de card, classe de tom diferente. O kit entrega no **plano**; os demais são decisão de
tom para o relatório inteiro (registrada no `DECISIONS.md` do projeto), nunca card a card.

```html
<style>
  .kpiCard { border-radius: 8px; padding: 16px; }
  .kpiTitulo { font-size: 12px; letter-spacing: .4px; text-transform: uppercase; color: {{CorTextoSuave}}; }
  .kpiValor { font-size: 26px; font-weight: 600; margin-top: 4px; font-variant-numeric: tabular-nums; }
  .kpiDelta { font-size: 12px; font-weight: 600; margin-top: 4px; }
  .pos { color: {{CorPositiva}}; }  .neg { color: {{CorNegativa}}; }

  .tom-plano    { background: {{CorFundoCard}}; border: 1px solid {{CorTrilho}}; }
  .tom-suave    { background: {{CorPrimaria}}1A; border: 1px solid {{CorPrimaria}}33; }
  .tom-contorno { background: transparent; border: 1.5px solid {{CorPrimaria}}; }
  .tom-contorno .kpiValor { color: {{CorPrimaria}}; }
  .tom-escuro   { background: {{CorPrimariaEscura}}; color: {{CorTextoSobreDestaque}}; }
  .tom-escuro .kpiTitulo { color: {{CorTextoSobreDestaque}}B3; }
  .tom-escuro .pos { color: {{CorDestaqueSuave}}; }
  .tom-vidro    { background: {{CorFundoCard}}99; border: 1px solid {{CorFundoCard}}; backdrop-filter: blur(12px); }
</style>
<div class='kpiCard tom-plano'>
  <div class='kpiTitulo'>Receita líquida</div>
  <div class='kpiValor'>R$ 12,3 mi</div>
  <div class='kpiDelta pos'>▲ 12,3% vs. AA</div>
</div>
```

| Tom | Quando | Cuidados |
|---|---|---|
| Plano | padrão do kit; convive com visuais nativos sem competir | — |
| Suave | páginas de cards, leitura executiva | texto continua `Cor Texto`; o tint é do fundo, não do texto |
| Contorno | ao lado de gráficos coloridos | borda 1,5 px; valor na primária (5,1:1 sobre branco) |
| Escuro | header/hero em página clara ou tema escuro inteiro | positivo/negativo trocam para as variantes claras (`Cor Destaque Suave` para positivo; para negativo use `#EF9A9A` como token do conjunto escuro) — `Cor Positiva` sobre `Cor Primária Escura` não passa de 4,5:1 |
| Vidro | hero sobre fundo com gradiente | `backdrop-filter` precisa de algo atrás (gradiente da própria página HTML); validar na lite (H6) e no export (H7) — sem o blur o card vira "suave", não quebra |

## 2. Grade bento

CSS grid com células de tamanhos diferentes: hero 2 × 2, secundários 1 × 1. Diferente do §2 de
`padroes-html-css.md` (flex-wrap uniforme), o bento é **posicional** — a tabela `dCardsConfig` só
serve para os cards uniformes; hero e cards especiais (anel) têm markup próprio na medida.

```html
<style>
  .bento { display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: 112px; gap: 16px; }
  .bento .kpiCard { display: flex; flex-direction: column; justify-content: space-between; }
  .col2 { grid-column: span 2; }  .lin2 { grid-row: span 2; }
  .bento .grande .kpiValor { font-size: 40px; }
  .bento svg { width: 100%; height: 56px; }
</style>
<div class='bento'>
  <div class='kpiCard tom-plano col2 lin2 grande'>
    <div><div class='kpiTitulo'>Receita líquida</div><div class='kpiValor'>{{Receita}}</div>
         <div class='kpiDelta {{ClasseVar}}'>{{Seta}} {{Variacao}} vs. ano anterior</div></div>
    <svg viewBox='0 0 300 50' preserveAspectRatio='none'>{{SparklineArea}}</svg>
  </div>
  <div class='kpiCard tom-plano'><div class='kpiTitulo'>Margem bruta</div><div class='kpiValor'>{{Margem}}</div><div class='kpiDelta neg'>▼ 1,2 p.p.</div></div>
  <div class='kpiCard tom-plano'><div class='kpiTitulo'>Ticket médio</div><div class='kpiValor'>{{Ticket}}</div><div class='kpiDelta pos'>▲ 3,4%</div></div>
  <div class='kpiCard tom-plano'><div class='kpiTitulo'>Pedidos</div><div class='kpiValor'>{{Pedidos}}</div><div class='kpiDelta pos'>▲ 8,6%</div></div>
  <div class='kpiCard tom-plano' style='flex-direction: row; align-items: center; gap: 12px'>{{AnelCss}}<div><div class='kpiTitulo'>Atingimento</div><div class='kpiDelta'>Meta {{Meta}}</div></div></div>
</div>
```

Pontos DAX: `{{Receita}}` = `FORMAT ( [Receita Líquida], "R$ #,0,,.0 "" mi""", "pt-BR" )`;
`{{ClasseVar}}` = `IF ( [Variação % Anual] >= 0, "pos", "neg" )` e `{{Seta}}` =
`IF ( [Variação % Anual] >= 0, UNICHAR ( 9650 ), UNICHAR ( 9660 ) )`. Os deltas dos cards
secundários no exemplo ("▼ 1,2 p.p.", "▲ 3,4%") são ilustrativos: só entram se o modelo tiver
medidas de variação aprovadas para cada KPI — sem elas, a terceira linha é um rótulo neutro
(`DetalheRotulo` da `dCardsConfig`). Em 1920 × 1080 a grade ocupa ~1856 × 240 px; em 1280 × 720,
`grid-auto-rows: 96px` e fontes 22/32 px.

`{{SparklineArea}}` é SVG **inline** (sem prefixo data URI, sem `<defs>` — a área usa
`fill-opacity`, que sobrevive a qualquer sanitização). Série de 12 meses com coordenadas em
`FORMAT en-US` (exige `dCalendario` marcada como tabela de datas):

```dax
VAR __Meses =
    CALCULATETABLE ( VALUES ( dCalendario[AnoMesNum] ), DATESINPERIOD ( dCalendario[Data], MAX ( dCalendario[Data] ), -12, MONTH ) )
VAR __Serie = ADDCOLUMNS ( __Meses, "@v", CALCULATE ( [Receita Líquida] ), "@i", RANKX ( __Meses, dCalendario[AnoMesNum], , ASC ) )
VAR __N = COUNTROWS ( __Serie )
VAR __Max = MAXX ( __Serie, [@v] )
VAR __Min = MINX ( __Serie, [@v] )
VAR __Points =
    CONCATENATEX (
        __Serie,
        FORMAT ( DIVIDE ( ( [@i] - 1 ) * 286, __N - 1 ) + 4, "0.0#", "en-US" ) & ","
            & FORMAT ( 44 - DIVIDE ( ( [@v] - __Min ) * 36, __Max - __Min, 0 ), "0.0#", "en-US" ),
        " ", [@i], ASC
    )
VAR __SparklineArea =
    IF ( __N >= 2,
        "<polygon points='4,48 " & __Points & " 290,48' fill='" & [Cor Primária] & "' fill-opacity='0.15'/>"
        & "<polyline points='" & __Points & "' fill='none' stroke='" & [Cor Primária] & "' stroke-width='2' stroke-linejoin='round'/>"
    )
```

O `<svg viewBox='0 0 300 50' preserveAspectRatio='none'>` do markup estica o desenho para a largura
do card — aceitável para área/linha (não para círculos ou texto). Quem preferir o gradiente do
espécime da skill `svg-dax` (`<defs><linearGradient>`) valida na lite (H6) antes de adotar.

## 3. Anel de progresso CSS

Sem SVG: `conic-gradient` desenha o arco, um disco interno na cor do card cobre o miolo. A
porcentagem entra como **inteiro** (locale) e a cor semântica por token.

```html
<style>
  .anel { width: 72px; height: 72px; border-radius: 50%; display: grid; place-items: center;
          background: conic-gradient({{Cor}} {{Pct}}%, {{CorTrilho}} 0); }
  .anelMiolo { width: 56px; height: 56px; border-radius: 50%; background: {{CorFundoCard}};
               display: grid; place-items: center; font-weight: 600; font-size: 14px; }
</style>
<div class='anel'><div class='anelMiolo'>{{PctRotulo}}</div></div>
```

`{{Pct}}` = `INT ( 100 * MIN ( [Atingimento Meta], 1 ) )`; `{{PctRotulo}}` =
`FORMAT ( [Atingimento Meta], "0%", "pt-BR" )`; `{{Cor}}` = `SWITCH ( TRUE (), [Atingimento Meta] >= 1,
[Cor Positiva], [Atingimento Meta] >= 0.9, [Cor Alerta], [Cor Negativa] )`. Espessura do anel =
(72 − 56) / 2 = 8 px; para anel fino, miolo 62. Para o miolo acompanhar o tom escuro, use
`{{CorPrimariaEscura}}` no `.anelMiolo`.

## 4. Ranking

Uma linha por vendedor via `CONCATENATEX` sobre `TOPN`; barra na **mesma escala** (o 1º lugar é
100 %), badge de posição com pódio, variação com seta.

```html
<style>
  .rk { display: grid; grid-template-columns: 28px 1fr 160px 90px 70px; align-items: center; gap: 12px;
        padding: 8px 0; border-bottom: 1px solid {{CorTrilho}}; font-size: 13px; }
  .rk:last-child { border-bottom: 0; }
  .pos-badge { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center;
               font-weight: 600; font-size: 12px; background: {{CorTrilho}}; }
  .pos1 { background: {{CorPrimariaEscura}}; color: {{CorTextoSobreDestaque}}; }
  .pos2 { background: {{CorPrimaria}}; color: {{CorTextoSobreDestaque}}; }
  .pos3 { background: {{CorDestaqueSuave}}; }
  .barra { height: 8px; border-radius: 4px; background: {{CorTrilho}}; overflow: hidden; }
  .barra div { height: 100%; background: {{CorPrimaria}}; border-radius: 4px; }
  .val { text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }
  .delta { font-size: 12px; font-weight: 600; text-align: right; }
</style>
<div class='rk'><span class='pos-badge pos1'>1</span><span>Ana Souza</span>
  <div class='barra'><div style='width: 100%'></div></div><span class='val'>R$ 2,4 mi</span><span class='delta pos'>▲ 12,3%</span></div>
<!-- 1 linha por vendedor -->
```

```dax
VAR __Top = TOPN ( 5, ALLSELECTED ( dVendedor[Vendedor] ), [Receita Líquida], DESC )
VAR __Max = MAXX ( __Top, [Receita Líquida] )
RETURN
    CONCATENATEX (
        __Top,
        VAR __Pos = RANKX ( __Top, [Receita Líquida], , DESC, DENSE )
        VAR __Var = [Variação % Anual]
        RETURN
            "<div class='rk'><span class='pos-badge" & IF ( __Pos <= 3, " pos" & __Pos, "" ) & "'>" & __Pos & "</span>"
            & "<span>" & SUBSTITUTE ( SUBSTITUTE ( SUBSTITUTE ( dVendedor[Vendedor], "&", "&amp;" ), "<", "&lt;" ), ">", "&gt;" ) & "</span>"
            & "<div class='barra'><div style='width: " & INT ( DIVIDE ( [Receita Líquida] * 100, __Max, 0 ) ) & "%'></div></div>"
            & "<span class='val'>" & FORMAT ( [Receita Líquida], "R$ #,0,,.0 "" mi""", "pt-BR" ) & "</span>"
            & "<span class='delta " & IF ( __Var >= 0, "pos", "neg" ) & "'>" & IF ( __Var >= 0, UNICHAR ( 9650 ), UNICHAR ( 9660 ) )
            & " " & FORMAT ( ABS ( __Var ), "0.0%", "pt-BR" ) & "</span></div>",
        "", [Receita Líquida], DESC
    )
```

Para cross-filter por linha, prefira o cenário B do binding (`sampling` = `dVendedor[Vendedor]`) com
a medida emitindo **uma** linha `.rk` por contexto — o visual repete e ganha seleção nativa.

## 5. Etapas (timeline de processo)

Estados concluída / atual / pendente por classe; o conector entre etapas é um `div` de 2 px. Serve
para status de pedido, fases de projeto, funil de contratação.

```html
<style>
  .etapas { display: flex; align-items: center; }
  .etapa { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 120px;
           font-size: 12px; color: {{CorTextoSuave}}; }
  .etapa i { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-style: normal;
             font-weight: 600; font-size: 13px; border: 2px solid {{CorTrilho}}; background: {{CorFundoCard}}; }
  .etapa.feita i { background: {{CorPrimaria}}; border-color: {{CorPrimaria}}; color: {{CorTextoSobreDestaque}}; }
  .etapa.atual i { border-color: {{CorPrimaria}}; color: {{CorPrimaria}}; }
  .etapa.atual { color: {{CorTexto}}; font-weight: 600; }
  .lig { flex: 1; height: 2px; background: {{CorTrilho}}; margin-bottom: 22px; }
  .lig.feita { background: {{CorPrimaria}}; }
</style>
<div class='etapas'>
  <div class='etapa feita'><i>✓</i>Pedido</div><div class='lig feita'></div>
  <div class='etapa feita'><i>✓</i>Separação</div><div class='lig feita'></div>
  <div class='etapa atual'><i>3</i>Faturado</div><div class='lig'></div>
  <div class='etapa'><i>4</i>Entregue</div>
</div>
```

Classe por etapa em DAX: `VAR __Atual = [Etapa Atual]` (medida que devolve 1–4) e, para a etapa
`n`, `SWITCH ( TRUE (), n < __Atual, "feita", n = __Atual, "atual", "" )`; o check é
`UNICHAR ( 10003 )`. Com etapas vindas de uma tabela `dEtapas` (`Ordem`, `Nome`), gere as quatro
com `CONCATENATEX` e o conector com `IF ( dEtapas[Ordem] < COUNTROWS ( dEtapas ), "<div class='lig…" )`.

## 6. Calendário de calor

Grade 7 linhas (dias da semana) × N colunas (semanas), preenchida por coluna; cada dia é um `<i>` com
`opacity` proporcional ao valor (um token, sem escala de cores).

```html
<style>
  .cal { display: grid; grid-template-rows: repeat(7, 12px); grid-auto-flow: column; grid-auto-columns: 12px; gap: 3px; }
  .cal i { display: block; border-radius: 2px; background: {{CorPrimaria}}; }
  .calLeg { display: flex; gap: 6px; align-items: center; font-size: 11px; color: {{CorTextoSuave}}; margin-top: 8px; }
  .calLeg i { width: 12px; height: 12px; border-radius: 2px; background: {{CorPrimaria}}; display: inline-block; }
</style>
<div class='cal'><i style='opacity: 0.45'></i><!-- 1 <i> por dia, 84 dias --></div>
<div class='calLeg'>menos <i style='opacity: .15'></i><i style='opacity: .35'></i><i style='opacity: .6'></i><i style='opacity: 1'></i> mais</div>
```

```dax
VAR __Dias =
    CALCULATETABLE (
        VALUES ( dCalendario[Data] ),
        DATESINPERIOD ( dCalendario[Data], MAX ( dCalendario[Data] ), -84, DAY )
    )
VAR __Serie = ADDCOLUMNS ( __Dias, "@v", CALCULATE ( [Receita Líquida] ) )
VAR __Max = MAXX ( __Serie, [@v] )
RETURN
    "<div class='cal'>"
    & CONCATENATEX (
        __Serie,
        "<i style='opacity: " & FORMAT ( 0.12 + 0.88 * DIVIDE ( [@v], __Max, 0 ), "0.00", "en-US" ) & "'></i>",
        "", dCalendario[Data], ASC
    )
    & "</div>"
```

A primeira célula precisa cair na linha do dia da semana certo: comece `__Dias` num domingo
(`-84` dias a partir do último sábado do contexto) ou preencha as células vazias iniciais com
`<i style='visibility: hidden'></i>`. Opacidade mínima 0,12 mantém o dia "quase zero" visível.

## 7. Funil

Etapas centralizadas com largura proporcional ao volume e tons da mesma família do escuro ao claro.
Rótulo com nome e valor dentro da barra; conversão e maior perda no rodapé (o insight, não só o
desenho).

```html
<style>
  .funil div { margin: 4px auto; height: 30px; border-radius: 4px; display: flex; align-items: center;
               justify-content: center; color: {{CorTextoSobreDestaque}}; font-size: 12px; font-weight: 600; }
  .funil .f4 { color: {{CorTexto}}; }
  .funilLeg { display: flex; justify-content: space-between; font-size: 11px; color: {{CorTextoSuave}}; margin-top: 6px; }
</style>
<div class='funil'>
  <div style='width: 100%; background: {{CorPrimariaEscura}}'>Visitas · 120 mil</div>
  <div style='width: 72%; background: {{CorPrimaria}}'>Carrinho · 86 mil</div>
  <div style='width: 45%; background: #558B2F'>Checkout · 54 mil</div>
  <div class='f4' style='width: 22%; background: {{CorDestaqueSuave}}'>Pedidos · 26 mil</div>
</div>
<div class='funilLeg'><span>conversão total 21,7%</span><span>maior perda: checkout → pedido (−52%)</span></div>
```

Larguras = `INT ( 100 * DIVIDE ( [Etapa n], [Etapa 1], 0 ) )` (inteiro — locale); largura mínima 22 %
para o rótulo caber; abaixo disso, mova o rótulo para fora (`text-align` à direita da barra). O
terceiro tom (`#558B2F`) entra como token `Cor Primária Clara` se o projeto usar funil com
frequência — não deixe o hex literal na medida.

## 8. Narrativa dinâmica

Parágrafo executivo com os números do contexto (alternativa leve ao Smart Narrative): valores em
`<strong>`, variação com seta e cor semântica, tudo respondendo ao filtro da página.

```html
<style>
  .narrativa { font-size: 15px; line-height: 1.6; max-width: 640px; }
  .narrativa strong { font-weight: 600; }
</style>
<p class='narrativa'>Em <strong>{{Periodo}}</strong>, a receita líquida somou <strong class='pos'>{{Receita}}</strong>,
<span class='{{ClasseVar}}'>{{Seta}} {{Variacao}}</span> sobre o mesmo mês do ano anterior. A regional
<strong>{{RegionalTop}}</strong> respondeu por {{ShareTop}} do total, e <strong>{{CategoriaPior}}</strong> foi a única
categoria em queda (<span class='neg'>▼ {{QuedaPior}}</span>). A meta do mês foi atingida em <strong>{{Atingimento}}</strong>.</p>
```

`{{Periodo}}` = `FORMAT ( MAX ( dCalendario[Data] ), "mmmm \d\e yyyy", "pt-BR" )`; `{{RegionalTop}}` =
`TOPN ( 1, VALUES ( dVendedor[Regional] ), [Receita Líquida] )` lido com `MAXX`; `{{CategoriaPior}}` =
`MINX ( TOPN ( 1, VALUES ( dProduto[Categoria] ), [Variação % Anual], ASC ), dProduto[Categoria] )`.
Frases condicionais (`IF ( __QtdEmQueda = 0, "nenhuma categoria caiu", … )`) evitam texto falso —
cada afirmação do parágrafo precisa de uma guarda para o caso em que não vale.

## 9. Tabela estilizada

Quando a tabela nativa não dá o acabamento (pill com tint, barra com gradiente, zebra por token):
`<table>` gerada por `CONCATENATEX`, uma `<tr>` por linha do contexto.

```html
<style>
  .tb { border-collapse: collapse; width: 100%; font-size: 13px; }
  .tb th { text-align: left; font-size: 11px; color: {{CorTextoSuave}}; text-transform: uppercase; letter-spacing: .4px;
           padding: 8px; border-bottom: 2px solid {{CorTrilho}}; }
  .tb td { padding: 8px; border-bottom: 1px solid {{CorTrilho}}; }
  .tb tr:nth-child(even) td { background: {{CorFundoPagina}}; }
  .tb .num { text-align: right; font-variant-numeric: tabular-nums; }
  .pill { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 11px; font-weight: 600; }
  .pill.ok { background: {{CorPositiva}}1A; color: {{CorPositiva}}; }
  .pill.at { background: {{CorAlerta}}1A; color: {{CorAlerta}}; }
  .pill.ab { background: {{CorNegativa}}1A; color: {{CorNegativa}}; }
  .barraCel { height: 8px; border-radius: 4px; width: 120px;
              background: linear-gradient(to right, {{CorPrimaria}} 0%, {{CorPrimaria}} {{Pct}}%, {{CorTrilho}} {{Pct}}%, {{CorTrilho}} 100%); }
</style>
<table class='tb'><thead><tr><th>Vendedor</th><th>Regional</th><th class='num'>Receita</th><th>Atingimento</th><th>Status</th></tr></thead><tbody>
<tr><td>Ana Souza</td><td>Sul</td><td class='num'>R$ 2,4 mi</td><td><div class='barraCel'></div></td><td><span class='pill ok'>No alvo</span></td></tr>
<!-- 1 <tr> por linha -->
</tbody></table>
```

Como a `barraCel` depende de `{{Pct}}` por linha, o `linear-gradient` fica no atributo `style` da
célula (CSS dependente de dado na medida), e o resto no `stylesheet`. Leitor de tela não navega
esta tabela como tabela — mantenha a alternativa nativa (`padroes-html-css.md` §10).

## 10. Markdown

O visual aceita `contentFormatting.format = 'markdown'`: a medida devolve Markdown e o visual
renderiza títulos, listas, negrito, links e tabelas simples — para notas de versão, glossário,
instruções de uso do relatório. Sem HTML misturado (o modo é um ou outro).

```dax
measure 'Notas da Versão MD' =
    "## Notas da versão " & [Versão Relatório] & UNICHAR ( 10 ) & UNICHAR ( 10 )
    & "- **Atualizado em** " & FORMAT ( MAX ( dCalendario[Data] ), "dd/mm/yyyy", "pt-BR" ) & UNICHAR ( 10 )
    & "- Receita líquida do período: **" & FORMAT ( [Receita Líquida], "R$ #,0,,.0 "" mi""", "pt-BR" ) & "**" & UNICHAR ( 10 )
    & "- Fonte: `fVendas` (atualização diária às 6h)"
```

Quebra de linha = `UNICHAR ( 10 )`; parágrafo = dois. O `stylesheet` do visual ainda vale
(`#htmlContent h2 { color: … }`) para tipografia e cores por token.

## 11. Movimento (só CSS)

Entrada animada das barras do ranking/tabela: cresce da esquerda em 0,8 s. Vale na lite
(`@keyframes` é permitido). Cuidados: a animação **repete a cada atualização do visual** (cross-filter,
slicer) — em páginas com muita interação, desligue; respeite `prefers-reduced-motion`; nunca anime o
valor em si (contador) — não há JS e o número precisa estar legível no primeiro frame (export PDF).

```html
<style>
  @keyframes crescer { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  .anim .barra div { transform-origin: left; animation: crescer .8s ease-out; }
  @media (prefers-reduced-motion: reduce) { .anim .barra div { animation: none; } }
</style>
```

Hover de realce (`:hover { transform: translateY(-2px) }`, `filter: brightness(1.08)`) segue a regra
de `padroes-html-css.md` §2: bônus visual, nunca a única via para um dado.
