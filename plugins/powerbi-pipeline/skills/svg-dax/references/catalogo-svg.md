# Catálogo de espécimes SVG via DAX — célula de tabela e matriz

Dezessete padrões prontos para adaptar, todos verificados em renderização (Chromium) com valores de
um modelo de vendas de exemplo (`fVendas`, `fMetas`, `dVendedor`, `dCalendario` — troque pelas
tabelas e medidas aprovadas do projeto). Todos seguem as convenções da skill: tokens de cor em `91. Cores`
(`cores-e-tema.md`), coordenadas inteiras ou `FORMAT ( x, "0.0#", "en-US" )`, guarda `HASONEVALUE`,
`<desc>` para ordenação quando a coluna precisa ordenar, fundo transparente (exceção: tile de calor),
`dataCategory: ImageUrl`. O prefixo `data:image/svg+xml;utf8,` e o
`<svg xmlns='http://www.w3.org/2000/svg' viewBox='…'>` são iguais em todos; abaixo só o que muda.
Tamanhos sugeridos são para `grid.imageHeight/imageWidth` da tabela. Espécimes para cartão, visual
image e button slicer: `catalogo-svg-cartao-botao.md`.

| # | Espécime | viewBox | Tamanho em tabela | Quando usar |
|---|---|---|---|---|
| **Progresso e meta** | | | | |
| 1 | Barra de progresso | `0 0 148 20` | 20 × 148 | atingimento de meta, % de cobertura |
| 4 | Bullet | `0 0 160 20` | 20 × 160 | realizado vs meta com faixas de referência |
| 7 | Anel de progresso | `0 0 40 40` | 40 × 40 | % de meta com o valor no centro; linhas altas ou matriz compacta |
| 8 | Gauge semicircular | `0 0 44 26` | 26 × 44 | atingimento com marca da meta na escala 0–120 % |
| **Tendência** | | | | |
| 3 | Sparkline | `0 0 160 28` | 28 × 160 | tendência dos últimos N períodos, cor pelo último movimento |
| 9 | Sparkline com área e ponto final | `0 0 160 28` | 28 × 160 | tendência com ênfase no período atual (versão "hero") |
| 10 | Mini colunas | `0 0 160 28` | 28 × 160 | nível mês a mês, mês atual em destaque |
| 11 | Win/loss | `0 0 160 28` | 28 × 160 | sinal da variação mês a mês (sobe/desce), sem escala |
| **Comparação** | | | | |
| 5 | Delta com seta | `0 0 70 20` | 20 × 70 | variação % vs período anterior |
| 12 | Variação divergente | `0 0 200 20` | 20 × 200 | variação ± com eixo central comum a todas as linhas |
| 13 | Dumbbell | `0 0 160 20` | 20 × 160 | ano anterior → atual na mesma escala |
| 14 | Barra empilhada 100 % | `0 0 160 20` | 20 × 160 | composição (mix de categorias) por linha |
| 16 | Waterfall | `0 0 160 28` | 28 × 160 | ponte bruta → descontos → líquida por linha |
| **Status e posição** | | | | |
| 2 | Pill de status | `0 0 90 20` | 20 × 90 | status categórico (bom / alerta / ruim) com texto |
| 6 | Semáforo | `0 0 20 20` | 20 × 20 | indicador binário/ternário compacto |
| 15 | Tile de calor | `0 0 80 24` | 24 × 80 | intensidade proporcional com o valor legível por cima |
| 17 | Badge de ranking | `0 0 24 24` | 24 × 24 | posição no ranking, pódio em destaque |

Antes de escolher: barra simples em célula → `columnFormatting.dataBars` nativo; cor de fundo da
célula inteira → formatação condicional `backColor` nativa (gradiente). SVG entra quando o nativo
não desenha a forma (anel, bullet, dumbbell, tile com valor) ou quando várias colunas de imagem
precisam da mesma linguagem visual.

## Regra da proporção global

`grid.imageHeight/imageWidth` vale para **todas** as colunas de imagem do mesmo visual. Escolha um
tamanho por tabela e desenhe os SVGs dela nessa proporção: espécimes compactos (semáforo, badge,
anel) numa tabela 28 × 160 aparecem centralizados com sobras laterais (`preserveAspectRatio`
padrão `xMidYMid meet`). Se as sobras incomodarem, redesenhe o compacto no viewBox largo (círculo à
esquerda, texto à direita) ou separe em duas tabelas. Quando todas as colunas de imagem são
quadradas (anel + badge), use 40 × 40.

## 1. Barra de progresso

Esqueleto completo no `SKILL.md`. Núcleo:

```dax
VAR __Atingimento = [Atingimento Meta]
VAR __Largura = INT ( 100 * MIN ( __Atingimento, 1 ) )
VAR __Cor = IF ( __Atingimento >= 1, [Cor Positiva], [Cor Alerta] )
RETURN IF ( HASONEVALUE ( dVendedor[Vendedor] ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 148 20'>"
    & "<desc>" & FORMAT ( __Atingimento * 1000000, "000000000000" ) & "</desc>"
    & "<rect x='0' y='4' width='100' height='12' rx='6' fill='" & [Cor Trilho] & "'/>"
    & "<rect x='0' y='4' width='" & __Largura & "' height='12' rx='6' fill='" & __Cor & "'/>"
    & "<text x='106' y='14' font-family='Segoe UI, sans-serif' font-size='11' fill='" & __Cor & "'>"
    & FORMAT ( __Atingimento, "0%", "pt-BR" ) & "</text></svg>" )
```

## 2. Pill de status

Cor **e** texto (cor nunca é o único canal). O texto vem de uma medida de status já existente.

```dax
VAR __Status = [Status Meta]            -- "No alvo" | "Atenção" | "Abaixo"
VAR __Cor = SWITCH ( __Status, "No alvo", [Cor Positiva], "Atenção", [Cor Alerta], [Cor Negativa] )
VAR __Ordem = SWITCH ( __Status, "No alvo", 3, "Atenção", 2, 1 )
RETURN IF ( HASONEVALUE ( dVendedor[Vendedor] ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 90 20'>"
    & "<desc>" & __Ordem & "</desc>"
    & "<rect x='0' y='2' width='90' height='16' rx='8' fill='" & __Cor & "' fill-opacity='0.15'/>"
    & "<circle cx='10' cy='10' r='4' fill='" & __Cor & "'/>"
    & "<text x='20' y='14' font-family='Segoe UI, sans-serif' font-size='11' fill='" & __Cor & "'>"
    & __Status & "</text></svg>" )
```

## 3. Sparkline (últimos 12 meses)

`points` é o lugar mais sensível ao locale: cada coordenada passa por `FORMAT ( …, "0.0#", "en-US" )`.
`dCalendario[AnoMesNum]` é o inteiro AAAAMM do calendário padrão do kit (skill `tmdl`): ordena
corretamente no `RANKX`; uma coluna de texto como `MesNome` não serve como chave de ordem.
As variáveis `__Meses`, `__Serie`, `__N`, `__Max`, `__Min` e `__Points` são reaproveitadas pelos
espécimes 9, 10 e 11.

```dax
VAR __Meses =
    CALCULATETABLE (
        VALUES ( dCalendario[AnoMesNum] ),
        DATESINPERIOD ( dCalendario[Data], MAX ( dCalendario[Data] ), -12, MONTH )
    )
VAR __Serie =
    ADDCOLUMNS ( __Meses, "@v", CALCULATE ( [Receita Líquida] ), "@i", RANKX ( __Meses, dCalendario[AnoMesNum], , ASC ) )
VAR __N = COUNTROWS ( __Serie )
VAR __Max = MAXX ( __Serie, [@v] )
VAR __Min = MINX ( __Serie, [@v] )
VAR __Points =
    CONCATENATEX (
        __Serie,
        FORMAT ( DIVIDE ( ( [@i] - 1 ) * 156, __N - 1 ) + 2, "0.0#", "en-US" ) & ","
            & FORMAT ( 26 - DIVIDE ( ( [@v] - __Min ) * 22, __Max - __Min, 0 ), "0.0#", "en-US" ),
        " ", [@i], ASC
    )
VAR __Ultimo = MAXX ( FILTER ( __Serie, [@i] = __N ), [@v] )
VAR __Cor = IF ( __Ultimo >= MAXX ( FILTER ( __Serie, [@i] = __N - 1 ), [@v] ), [Cor Positiva], [Cor Negativa] )
RETURN IF ( HASONEVALUE ( dProduto[Produto] ) && __N >= 2,
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 28'>"
    & "<polyline points='" & __Points & "' fill='none' stroke='" & __Cor & "' stroke-width='1.5'/>"
    & "</svg>" )
```

Com 1 ponto a polyline não desenha (T5): a guarda `__N >= 2` devolve BLANK. A vírgula **entre** x e
y do par (`12.5,20`) é sintaxe SVG; corrupção pt-BR aparece como dois separadores seguidos
(`12,5,20`) — é isso que a regex de validação procura.

## 4. Bullet

Faixas de referência (60 % / 80 % / 100 % da meta), barra do realizado e marca da meta.

```dax
VAR __Real = [Receita Líquida]
VAR __Meta = [Meta Receita]
VAR __Escala = DIVIDE ( 140, __Meta * 1.2 )        -- 140 px = 120 % da meta
VAR __WReal = INT ( MIN ( __Real, __Meta * 1.2 ) * __Escala )
VAR __XMeta = INT ( __Meta * __Escala )
VAR __Cor = IF ( __Real >= __Meta, [Cor Positiva], [Cor Alerta] )
RETURN IF ( HASONEVALUE ( dVendedor[Vendedor] ) && __Meta > 0,
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 20'>"
    & "<desc>" & FORMAT ( DIVIDE ( __Real, __Meta ) * 1000000, "000000000000" ) & "</desc>"
    & "<rect x='0' y='4' width='" & INT ( __XMeta * 0.6 ) & "' height='12' fill='" & [Cor Trilho] & "'/>"
    & "<rect x='0' y='4' width='" & INT ( __XMeta * 0.8 ) & "' height='12' fill='" & [Cor Trilho] & "' fill-opacity='0.6'/>"
    & "<rect x='0' y='4' width='" & __XMeta & "' height='12' fill='" & [Cor Trilho] & "' fill-opacity='0.35'/>"
    & "<rect x='0' y='7' width='" & __WReal & "' height='6' fill='" & __Cor & "'/>"
    & "<rect x='" & __XMeta & "' y='2' width='2' height='16' fill='" & [Cor Texto] & "'/>"
    & "</svg>" )
```

## 5. Delta com seta

Seta e sinal reforçam a cor; valor com locale pt-BR no rótulo.

```dax
VAR __Var = [Variação % Anual]
VAR __Cor = IF ( __Var >= 0, [Cor Positiva], [Cor Negativa] )
VAR __Seta = IF ( __Var >= 0, "M5,14 L10,6 L15,14 Z", "M5,6 L10,14 L15,6 Z" )
RETURN IF ( HASONEVALUE ( dProduto[Categoria] ) && NOT ISBLANK ( __Var ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 70 20'>"
    & "<desc>" & FORMAT ( ( __Var + 10 ) * 1000000, "000000000000" ) & "</desc>"
    & "<path d='" & __Seta & "' fill='" & __Cor & "'/>"
    & "<text x='20' y='14' font-family='Segoe UI, sans-serif' font-size='11' fill='" & __Cor & "'>"
    & FORMAT ( __Var, "+0.0%;-0.0%", "pt-BR" ) & "</text></svg>" )
```

O `+ 10` no `<desc>` evita valores negativos na chave de ordenação (negativo quebra a ordem).

## 6. Semáforo

Para leitores de tela e daltonismo, acompanhe sempre de uma coluna de texto com o status.

```dax
VAR __Atingimento = [Atingimento Meta]
VAR __Cor = SWITCH ( TRUE (), __Atingimento >= 1, [Cor Positiva], __Atingimento >= 0.9, [Cor Alerta], [Cor Negativa] )
RETURN IF ( HASONEVALUE ( dVendedor[Vendedor] ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'>"
    & "<circle cx='10' cy='10' r='7' fill='" & __Cor & "'/></svg>" )
```

## 7. Anel de progresso

Raio `15.9155` → circunferência 100, então `stroke-dasharray='<pct> 100'` lê em porcentagem **sem
decimal** (imune ao locale). `rotate(-90 20 20)` começa o arco às 12 h; `stroke-linecap='round'`
arredonda as pontas — por isso o arco só é emitido quando `__Pct > 0` (ponta redonda de comprimento
zero desenha um ponto). Alternativa SVG 2 (`pathLength='100'` no `<circle>` com raio qualquer)
funciona no Chromium do Desktop e do Service, mas confirme em runtime antes de adotar.

```dax
VAR __Atingimento = [Atingimento Meta]
VAR __Pct = INT ( 100 * MIN ( __Atingimento, 1 ) )
VAR __Cor = SWITCH ( TRUE (), __Atingimento >= 1, [Cor Positiva], __Atingimento >= 0.9, [Cor Alerta], [Cor Negativa] )
RETURN IF ( HASONEVALUE ( dVendedor[Vendedor] ) && NOT ISBLANK ( __Atingimento ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'>"
    & "<desc>" & FORMAT ( __Atingimento * 1000000, "000000000000" ) & "</desc>"
    & "<circle cx='20' cy='20' r='15.9155' fill='none' stroke='" & [Cor Trilho] & "' stroke-width='4'/>"
    & IF ( __Pct > 0,
        "<circle cx='20' cy='20' r='15.9155' fill='none' stroke='" & __Cor & "' stroke-width='4' stroke-linecap='round'"
        & " stroke-dasharray='" & __Pct & " 100' transform='rotate(-90 20 20)'/>" )
    & "<text x='20' y='20' text-anchor='middle' dominant-baseline='central' font-family='Segoe UI, sans-serif'"
    & " font-size='9' font-weight='600' fill='" & [Cor Texto] & "'>" & FORMAT ( __Atingimento, "0%", "pt-BR" ) & "</text></svg>" )
```

## 8. Gauge semicircular

Arco de raio 18 centrado em (22, 22): comprimento π × 18 = 56,55. A escala vai de 0 a 120 % da meta
para que a marca da meta (100 %) fique dentro do arco; a posição da marca usa `COS`/`SIN` com
`FORMAT en-US`. Só faz sentido quando há meta — sem meta, use o anel.

```dax
VAR __Atingimento = [Atingimento Meta]
VAR __P = DIVIDE ( MIN ( __Atingimento, 1.2 ), 1.2 )                -- 0–120 % → 0–1
VAR __Arco = FORMAT ( __P * 56.55, "0.0#", "en-US" )
VAR __Ang = PI () * DIVIDE ( 1, 1.2 )                                 -- ângulo da meta (100 %)
VAR __Marca =
    "<line x1='" & FORMAT ( 22 - 15 * COS ( __Ang ), "0.0#", "en-US" )
    & "' y1='" & FORMAT ( 22 - 15 * SIN ( __Ang ), "0.0#", "en-US" )
    & "' x2='" & FORMAT ( 22 - 21 * COS ( __Ang ), "0.0#", "en-US" )
    & "' y2='" & FORMAT ( 22 - 21 * SIN ( __Ang ), "0.0#", "en-US" )
    & "' stroke='" & [Cor Texto] & "' stroke-width='1.5'/>"
VAR __Cor = SWITCH ( TRUE (), __Atingimento >= 1, [Cor Positiva], __Atingimento >= 0.9, [Cor Alerta], [Cor Negativa] )
RETURN IF ( HASONEVALUE ( dVendedor[Vendedor] ) && NOT ISBLANK ( __Atingimento ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 26'>"
    & "<desc>" & FORMAT ( __Atingimento * 1000000, "000000000000" ) & "</desc>"
    & "<path d='M4,22 A18,18 0 0 1 40,22' fill='none' stroke='" & [Cor Trilho] & "' stroke-width='5' stroke-linecap='round'/>"
    & "<path d='M4,22 A18,18 0 0 1 40,22' fill='none' stroke='" & __Cor & "' stroke-width='5' stroke-linecap='round'"
    & " stroke-dasharray='" & __Arco & " 100'/>"
    & __Marca
    & "<text x='22' y='21' text-anchor='middle' font-family='Segoe UI, sans-serif' font-size='9' font-weight='600' fill='"
    & [Cor Texto] & "'>" & FORMAT ( __Atingimento, "0%", "pt-BR" ) & "</text></svg>" )
```

## 9. Sparkline com área e ponto final

Mesmas variáveis do espécime 3, com largura útil 152 em vez de 156 (folga para o halo do ponto
final). O gradiente vive em `<defs>` **dentro** do próprio SVG (cada célula é um documento; o `id`
não colide entre linhas) e usa o mesmo token com dois `stop-opacity`. Linha e ponto na cor primária
(o sinal do movimento fica no espécime 5 ao lado, não aqui).

```dax
-- __Meses, __Serie, __N, __Max, __Min: iguais ao espécime 3, e __Points com 152 no lugar de 156
VAR __Area = "2,26 " & __Points & " 154,26"
VAR __Ultimo = MAXX ( FILTER ( __Serie, [@i] = __N ), [@v] )
VAR __YUlt = FORMAT ( 26 - DIVIDE ( ( __Ultimo - __Min ) * 22, __Max - __Min, 0 ), "0.0#", "en-US" )
RETURN IF ( HASONEVALUE ( dProduto[Produto] ) && __N >= 2,
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 28'>"
    & "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'>"
    & "<stop offset='0' stop-color='" & [Cor Primária] & "' stop-opacity='0.35'/>"
    & "<stop offset='1' stop-color='" & [Cor Primária] & "' stop-opacity='0'/></linearGradient></defs>"
    & "<polygon points='" & __Area & "' fill='url(#g)'/>"
    & "<polyline points='" & __Points & "' fill='none' stroke='" & [Cor Primária] & "' stroke-width='1.5' stroke-linejoin='round'/>"
    & "<circle cx='154' cy='" & __YUlt & "' r='4' fill='" & [Cor Primária] & "' fill-opacity='0.25'/>"
    & "<circle cx='154' cy='" & __YUlt & "' r='2' fill='" & [Cor Primária] & "'/></svg>" )
```

Linha de referência (média ou meta) tracejada: `"<line x1='2' y1='" & __YRef & "' x2='154' y2='" & __YRef & "' stroke='" & [Cor Neutra] & "' stroke-dasharray='2 2'/>"` antes da polyline.

## 10. Mini colunas (12 meses)

Colunas partem sempre do zero (diferente da sparkline, que normaliza min–max): guarda para série
sem negativos. Passo 13 (largura 10 + folga 3) cabe 12 meses em 160; para 24 meses use passo 6.

```dax
-- __Meses, __Serie, __N, __Max: iguais ao espécime 3
VAR __Colunas =
    CONCATENATEX (
        __Serie,
        VAR __H = INT ( DIVIDE ( [@v] * 24, __Max, 0 ) )
        RETURN
            "<rect x='" & ( 2 + ( [@i] - 1 ) * 13 ) & "' y='" & ( 26 - __H ) & "' width='10' height='" & __H
            & "' rx='1' fill='" & IF ( [@i] = __N, [Cor Primária], [Cor Neutra] ) & "'/>",
        "", [@i], ASC
    )
RETURN IF ( HASONEVALUE ( dProduto[Produto] ) && __N >= 2 && MINX ( __Serie, [@v] ) >= 0,
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 28'>" & __Colunas & "</svg>" )
```

## 11. Win/loss

Só o sinal importa: bloco de altura fixa acima (subiu) ou abaixo (caiu) da linha-base. Se o projeto
já tem medida de variação mensal aprovada, use-a no lugar do `CALCULATE` com `PREVIOUSMONTH`
(exige `dCalendario` marcada como tabela de datas).

```dax
-- __Meses: igual ao espécime 3
VAR __Serie =
    ADDCOLUMNS (
        __Meses,
        "@d", CALCULATE ( [Receita Líquida] ) - CALCULATE ( [Receita Líquida], PREVIOUSMONTH ( dCalendario[Data] ) ),
        "@i", RANKX ( __Meses, dCalendario[AnoMesNum], , ASC )
    )
VAR __Blocos =
    CONCATENATEX (
        __Serie,
        IF ( NOT ISBLANK ( [@d] ),
            "<rect x='" & ( 2 + ( [@i] - 1 ) * 13 ) & "' y='" & IF ( [@d] >= 0, 4, 14 )
            & "' width='10' height='10' rx='1' fill='" & IF ( [@d] >= 0, [Cor Positiva], [Cor Negativa] ) & "'/>" ),
        "", [@i], ASC
    )
RETURN IF ( HASONEVALUE ( dProduto[Produto] ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 28'>"
    & "<line x1='2' y1='14' x2='158' y2='14' stroke='" & [Cor Trilho] & "' stroke-width='1'/>" & __Blocos & "</svg>" )
```

## 12. Variação divergente

O eixo central é comum a todas as linhas: `__MaxAbs` vem de `ALLSELECTED` (renormaliza com slicer —
caso T3). Barra máxima de 60 px deixa 36 px para o rótulo de cada lado em 200 de largura.

```dax
VAR __Var = [Variação % Anual]
VAR __MaxAbs = MAXX ( ALLSELECTED ( dProduto[Categoria] ), ABS ( [Variação % Anual] ) )
VAR __W = INT ( DIVIDE ( ABS ( __Var ) * 60, __MaxAbs, 0 ) )
VAR __X = IF ( __Var >= 0, 100, 100 - __W )
VAR __XRot = IF ( __Var >= 0, 100 + __W + 4, 100 - __W - 4 )
VAR __Anc = IF ( __Var >= 0, "start", "end" )
VAR __Cor = IF ( __Var >= 0, [Cor Positiva], [Cor Negativa] )
RETURN IF ( HASONEVALUE ( dProduto[Categoria] ) && NOT ISBLANK ( __Var ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 20'>"
    & "<desc>" & FORMAT ( ( __Var + 10 ) * 1000000, "000000000000" ) & "</desc>"
    & "<line x1='100' y1='2' x2='100' y2='18' stroke='" & [Cor Neutra] & "' stroke-width='1'/>"
    & "<rect x='" & __X & "' y='5' width='" & __W & "' height='10' rx='2' fill='" & __Cor & "'/>"
    & "<text x='" & __XRot & "' y='14' text-anchor='" & __Anc & "' font-family='Segoe UI, sans-serif' font-size='10' fill='"
    & __Cor & "'>" & FORMAT ( __Var, "+0.0%;-0.0%", "pt-BR" ) & "</text></svg>" )
```

## 13. Dumbbell (ano anterior → atual)

Dois pontos na mesma escala (máximo entre os dois períodos, sobre `ALLSELECTED`), ligados por uma
linha na cor do movimento. Ponto do ano anterior em neutro, ponto atual maior e colorido.

```dax
VAR __Atual = [Receita Líquida]
VAR __AA = [Receita Ano Anterior]
VAR __Max = MAXX ( ALLSELECTED ( dVendedor[Vendedor] ), MAX ( [Receita Líquida], [Receita Ano Anterior] ) )
VAR __X1 = INT ( DIVIDE ( __AA * 140, __Max, 0 ) ) + 8
VAR __X2 = INT ( DIVIDE ( __Atual * 140, __Max, 0 ) ) + 8
VAR __Cor = IF ( __Atual >= __AA, [Cor Positiva], [Cor Negativa] )
RETURN IF ( HASONEVALUE ( dVendedor[Vendedor] ) && NOT ISBLANK ( __AA ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 20'>"
    & "<desc>" & FORMAT ( __Atual, "000000000000" ) & "</desc>"
    & "<line x1='" & __X1 & "' y1='10' x2='" & __X2 & "' y2='10' stroke='" & __Cor & "' stroke-width='2'/>"
    & "<circle cx='" & __X1 & "' cy='10' r='4' fill='" & [Cor Neutra] & "'/>"
    & "<circle cx='" & __X2 & "' cy='10' r='5' fill='" & __Cor & "'/></svg>" )
```

## 14. Barra empilhada 100 % (composição)

Segmentos ordenados por tamanho, quatro tons da mesma família; o deslocamento de cada segmento é a
soma dos anteriores (`FILTER` sobre a própria tabela de variáveis). Categorias com valor idêntico
recebem o mesmo rank: se isso for possível no dado, ordene por nome (`RANKX` sobre a coluna).

```dax
VAR __Total = [Receita Líquida]
VAR __Cats = ADDCOLUMNS ( VALUES ( dProduto[Categoria] ), "@v", CALCULATE ( [Receita Líquida] ) )
VAR __Cats2 = ADDCOLUMNS ( __Cats, "@i", RANKX ( __Cats, [@v], , DESC, DENSE ) )
VAR __Segs =
    CONCATENATEX (
        __Cats2,
        VAR __I = [@i]
        VAR __Antes = SUMX ( FILTER ( __Cats2, [@i] < __I ), [@v] )
        VAR __X = INT ( DIVIDE ( __Antes * 160, __Total, 0 ) )
        VAR __W = INT ( DIVIDE ( [@v] * 160, __Total, 0 ) )
        VAR __Cor = SWITCH ( __I, 1, [Cor Primária Escura], 2, [Cor Primária], 3, [Cor Destaque Suave], [Cor Neutra] )
        RETURN "<rect x='" & ( __X + 1 ) & "' y='4' width='" & MAX ( __W - 1, 0 ) & "' height='12' fill='" & __Cor & "'/>",
        "", [@i], ASC
    )
RETURN IF ( HASONEVALUE ( dVendedor[Vendedor] ) && __Total > 0,
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 20'>" & __Segs & "</svg>" )
```

A legenda (qual tom é qual categoria) precisa existir fora do SVG — cabeçalho da coluna, tooltip
ou legenda fixa na página; sem ela o gráfico é decoração.

## 15. Tile de calor

Primeiro a alternativa nativa: formatação condicional `backColor` (gradiente) pinta a célula inteira
sem SVG. O tile SVG entra quando o valor precisa ficar **dentro** de uma forma arredondada ou quando
a coluna já é de imagem. Exceção deliberada à regra do fundo transparente — registrada na descrição
`///` da medida. Opacidade 0,10–0,75 sobre `Cor Primária` mantém o texto escuro ≥ 4,5:1 em toda a
escala; não suba de 0,75 com texto escuro nem use texto branco abaixo de 1,0. Para conviver com o
anel na mesma tabela (grid 40 × 40), a versão quadrada é `viewBox='0 0 40 40'`, `<rect>` 40 × 40 com
`rx='6'` e texto `font-size='9'` — rótulos como `-12,5%` cabem em 40 px nesse corpo.

```dax
VAR __V = [Margem Bruta %]
VAR __Min = MINX ( ALLSELECTED ( dProduto[Produto] ), [Margem Bruta %] )
VAR __Max = MAXX ( ALLSELECTED ( dProduto[Produto] ), [Margem Bruta %] )
VAR __T = DIVIDE ( __V - __Min, __Max - __Min, 0 )
VAR __Opac = FORMAT ( 0.10 + 0.65 * __T, "0.00", "en-US" )
RETURN IF ( HASONEVALUE ( dProduto[Produto] ) && NOT ISBLANK ( __V ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 24'>"
    & "<desc>" & FORMAT ( ( __V + 10 ) * 1000000, "000000000000" ) & "</desc>"
    & "<rect x='0' y='0' width='80' height='24' rx='4' fill='" & [Cor Primária] & "' fill-opacity='" & __Opac & "'/>"
    & "<text x='40' y='12' text-anchor='middle' dominant-baseline='central' font-family='Segoe UI, sans-serif' font-size='10' fill='"
    & [Cor Texto] & "'>" & FORMAT ( __V, "0.0%", "pt-BR" ) & "</text></svg>" )
```

## 16. Waterfall na célula (horizontal)

Três faixas de 7 px: bruta (neutra, largura cheia), descontos (negativa, "flutuando" a partir da
ponta da bruta) e líquida (primária). Horizontal porque 150 px de largura dão resolução a passos
pequenos — na vertical (22 px) um desconto de 9 % vira 2 px. Medidas base: `[Receita Bruta]`,
`[Descontos] = SUM ( fVendas[Desconto] )`, `[Receita Líquida]`. Etapa nova = mais uma faixa (aumente
a altura do viewBox em 9 por etapa).

```dax
VAR __Bruta = [Receita Bruta]
VAR __WD = INT ( DIVIDE ( [Descontos] * 150, __Bruta, 0 ) )
VAR __WL = INT ( DIVIDE ( [Receita Líquida] * 150, __Bruta, 0 ) )
RETURN IF ( HASONEVALUE ( dVendedor[Vendedor] ) && __Bruta > 0,
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 28'>"
    & "<rect x='4' y='2' width='150' height='7' rx='1' fill='" & [Cor Neutra] & "'/>"
    & "<rect x='" & ( 154 - __WD ) & "' y='11' width='" & __WD & "' height='7' rx='1' fill='" & [Cor Negativa] & "'/>"
    & "<rect x='4' y='20' width='" & __WL & "' height='7' rx='1' fill='" & [Cor Primária] & "'/>"
    & "<line x1='154' y1='2' x2='154' y2='18' stroke='" & [Cor Texto Suave] & "' stroke-dasharray='2 2'/>"
    & "<line x1='" & ( 4 + __WL ) & "' y1='11' x2='" & ( 4 + __WL ) & "' y2='27' stroke='" & [Cor Texto Suave] & "' stroke-dasharray='2 2'/>"
    & "</svg>" )
```

## 17. Badge de ranking

Rank sobre `ALLSELECTED` (recalcula com slicer). Pódio em três tons, demais em trilho; texto branco
só sobre os dois tons escuros. Chave `<desc>` com o rank — aqui ordenar **ascendente** pela coluna
põe o 1º lugar no topo.

```dax
VAR __Rank = RANKX ( ALLSELECTED ( dVendedor[Vendedor] ), [Receita Líquida], , DESC, DENSE )
VAR __Fundo = SWITCH ( __Rank, 1, [Cor Primária Escura], 2, [Cor Primária], 3, [Cor Destaque Suave], [Cor Trilho] )
VAR __CorTexto = IF ( __Rank <= 2, [Cor Texto Sobre Destaque], [Cor Texto] )
RETURN IF ( HASONEVALUE ( dVendedor[Vendedor] ) && NOT ISBLANK ( [Receita Líquida] ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>"
    & "<desc>" & FORMAT ( __Rank, "0000" ) & "</desc>"
    & "<circle cx='12' cy='12' r='11' fill='" & __Fundo & "'/>"
    & "<text x='12' y='12' text-anchor='middle' dominant-baseline='central' font-family='Segoe UI, sans-serif' font-size='11'"
    & " font-weight='600' fill='" & __CorTexto & "'>" & __Rank & "</text></svg>" )
```

## Acabamento — o que separa um SVG "funcional" de um profissional

| Efeito | Como | Custo |
|---|---|---|
| Cantos e pontas arredondadas | `rx` no `<rect>`; `stroke-linecap='round'` e `stroke-linejoin='round'` em linhas e arcos | zero |
| Área sob a linha | `<defs><linearGradient>` com o token em dois `stop-opacity` (0,35 → 0) + `<polygon>` fechado na linha-base (espécime 9) | ~200 caracteres |
| Ponto final com halo | dois `<circle>` no último ponto: `r='4' fill-opacity='0.25'` + `r='2'` | ~120 caracteres |
| Tint do mesmo token | `fill-opacity='0.15'` (pill, trilho colorido) em vez de token clareado | zero |
| Linha de referência | `stroke-dasharray='2 2'` em `Cor Neutra` (meta, média) | ~90 caracteres |
| Texto alinhado | `text-anchor='end'` para números encostados à direita; `dominant-baseline='central'` para centrar na vertical | zero |
| Hierarquia tipográfica | `font-weight='600'` no valor; rótulo em caixa alta com `letter-spacing='1'` e `Cor Texto Suave` | zero |
| Margem interna | 2 px de folga em todo lado — traço encostado no viewBox é cortado pela metade | zero |

O que **não** usar em célula: `<filter>` de sombra/glow (destoa do tom plano padrão do kit e custa
centenas de caracteres por célula), `<title>` (não vira tooltip em imagem), `<style>` interno (vale,
mas atributos diretos são menores), fontes externas e `<image href>` externo (não carregam em
imagem). Gradiente é aceitável só quando funcional e sutil (área da sparkline, ordem entre
segmentos) — nunca como fundo decorativo.

## Tons visuais

Mesmo espécime, quatro tons. O kit entrega no **plano**; os outros são escolha de tom para o
relatório inteiro, nunca célula a célula.

| Tom | O que muda | Quando |
|---|---|---|
| Plano (padrão) | trilho `Cor Trilho`, preenchimento sólido, sem borda | relatórios padrão do kit, tabelas densas |
| Suave | trilho = mesmo token com `fill-opacity='0.15'`; barra sólida; pill com tint | páginas de cards, leitura executiva |
| Contorno | `fill='none'` + `stroke` no token, `stroke-width='1.5'` | ao lado de visuais nativos com muita cor, para não competir |
| Escuro | mesmos espécimes com o conjunto de tokens escuros (`cores-e-tema.md`) e `backColor` escuro na tabela | tema escuro dedicado — nunca misturado com claro na mesma página |

## Preview no navegador

Para ver um espécime fora do Power BI (arquivo `.html` local com `<img src='data:…'>`), troque `#`
por `%23` na string — no `<img>` cru o `#` inicia um fragmento de URL e a imagem quebra sem erro.
No Power BI é o contrário: `#` literal na medida, nunca `%23` (o host codifica a string ao montar o
`src`; `%23` vira `%2523` e o preenchimento cai no preto padrão). Arquivo `.svg` solto abre com `#`
mesmo.
