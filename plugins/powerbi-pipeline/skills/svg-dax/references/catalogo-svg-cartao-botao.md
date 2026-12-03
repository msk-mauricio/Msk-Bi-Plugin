# Catálogo de espécimes SVG via DAX — cartão novo, visual image e button slicer

Cinco padrões para fora da tabela, verificados em renderização com valores de um modelo de vendas de exemplo (adapte às medidas aprovadas do projeto).
Mesmas convenções do `catalogo-svg.md` (tokens, locale, guarda, fundo transparente); binding em
`binding-pbir-svg.md` §3 (image), §4 (cardVisual) e §5 (button slicer). Fora da célula o SVG tem
espaço: viewBox maior, fonte maior (11–28), traço 2–3 px.

| # | Espécime | viewBox | Destino | Quando usar |
|---|---|---|---|---|
| C1 | KPI hero | `0 0 300 80` | visual `image` (ou `cardVisual` com label/value ocultos) | rótulo + valor + variação + tendência em um único visual leve |
| C2 | Ícone de status | `0 0 24 24` | `cardVisual` → `image` (callout) ou tabela | ícone dinâmico bom / atenção / ruim com glifo |
| C3 | Seta de tendência angular | `0 0 24 24` | cartão, tabela | direção por faixa de variação (ângulo, não só cor) |
| C4 | Ícone por estado do botão | `0 0 24 24` | `advancedSlicerVisual` → `objects.image` por estado | mesmo glifo, token por estado (default / hover / selecionado) |
| C5 | Tendência do cartão novo | `0 0 300 50` | `cardVisual` → `image`, `position: Bottom` | sparkline hero sob o valor nativo do cartão (padrão do walkthrough oficial) |

## C1. KPI hero (300 × 80)

Compõe o rótulo em caixa alta, o valor em 28 px, a variação com seta (espécime 5) e a sparkline com
área (espécime 9) mapeada para o retângulo x 150–290, y 22–62. Um `image` de 300 × 80 substitui um
cartão + um sparkline nativo quando a página precisa de dezenas de KPIs leves.

```dax
VAR __Valor = [Receita Líquida]
VAR __Var = [Variação % Anual]
VAR __CorVar = IF ( __Var >= 0, [Cor Positiva], [Cor Negativa] )
VAR __Seta = IF ( __Var >= 0, "M0,8 L5,0 L10,8 Z", "M0,0 L5,8 L10,0 Z" )
-- __Meses, __Serie, __N, __Max, __Min: iguais ao espécime 3 do catalogo-svg.md
VAR __Points =
    CONCATENATEX (
        __Serie,
        FORMAT ( DIVIDE ( ( [@i] - 1 ) * 140, __N - 1 ) + 150, "0.0#", "en-US" ) & ","
            & FORMAT ( 62 - DIVIDE ( ( [@v] - __Min ) * 40, __Max - __Min, 0 ), "0.0#", "en-US" ),
        " ", [@i], ASC
    )
VAR __Area = "150,66 " & __Points & " 290,66"
VAR __Ultimo = MAXX ( FILTER ( __Serie, [@i] = __N ), [@v] )
VAR __YUlt = FORMAT ( 62 - DIVIDE ( ( __Ultimo - __Min ) * 40, __Max - __Min, 0 ), "0.0#", "en-US" )
RETURN IF ( NOT ISBLANK ( __Valor ) && __N >= 2,
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 80'>"
    & "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'>"
    & "<stop offset='0' stop-color='" & [Cor Primária] & "' stop-opacity='0.35'/>"
    & "<stop offset='1' stop-color='" & [Cor Primária] & "' stop-opacity='0'/></linearGradient></defs>"
    & "<text x='0' y='14' font-family='Segoe UI, sans-serif' font-size='11' letter-spacing='1' fill='" & [Cor Texto Suave] & "'>RECEITA LÍQUIDA</text>"
    & "<text x='0' y='48' font-family='Segoe UI, sans-serif' font-size='28' font-weight='600' fill='" & [Cor Texto] & "'>"
    & FORMAT ( __Valor, "R$ #,0,,.0 "" mi""", "pt-BR" ) & "</text>"
    & "<g transform='translate(0 60)'><path d='" & __Seta & "' fill='" & __CorVar & "'/>"
    & "<text x='14' y='8' font-family='Segoe UI, sans-serif' font-size='11' font-weight='600' fill='" & __CorVar & "'>"
    & FORMAT ( __Var, "+0.0%;-0.0%", "pt-BR" ) & " vs. ano anterior</text></g>"
    & "<polygon points='" & __Area & "' fill='url(#g)'/>"
    & "<polyline points='" & __Points & "' fill='none' stroke='" & [Cor Primária] & "' stroke-width='2' stroke-linejoin='round' stroke-linecap='round'/>"
    & "<circle cx='290' cy='" & __YUlt & "' r='6' fill='" & [Cor Primária] & "' fill-opacity='0.2'/>"
    & "<circle cx='290' cy='" & __YUlt & "' r='3' fill='" & [Cor Primária] & "'/></svg>" )
```

Sem guarda `HASONEVALUE` porque o visual `image` avalia no contexto da página (o total **é** o
valor desejado). O rótulo fixo ("RECEITA LÍQUIDA") é aceitável porque a medida é específica; para
um hero genérico, receba o rótulo por `SELECTEDVALUE` de uma tabela de configuração.

## C2. Ícone de status (24 × 24)

Três glifos com o mesmo contorno: círculo com check, triângulo com exclamação, círculo com X. O
glifo é o canal redundante da cor. No cartão novo entra em `objects.image` (`imageType: 'imageData'`,
`position: 'Left'`, `size: 24L`); na tabela, coluna 24 × 24.

```dax
VAR __Atingimento = DIVIDE ( [Receita Líquida], [Meta Receita] )
VAR __Status = SWITCH ( TRUE (), __Atingimento >= 1, 3, __Atingimento >= 0.9, 2, 1 )
VAR __Branco = [Cor Texto Sobre Destaque]
VAR __Glifo =
    SWITCH (
        __Status,
        3, "<circle cx='12' cy='12' r='11' fill='" & [Cor Positiva] & "'/>"
            & "<path d='M6.5,12.5 L10,16 L17.5,8.5' fill='none' stroke='" & __Branco & "' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/>",
        2, "<path d='M12,2 L23,21 L1,21 Z' fill='" & [Cor Alerta] & "'/>"
            & "<rect x='11' y='9' width='2' height='6' rx='1' fill='" & __Branco & "'/><circle cx='12' cy='18' r='1.3' fill='" & __Branco & "'/>",
        "<circle cx='12' cy='12' r='11' fill='" & [Cor Negativa] & "'/>"
            & "<path d='M8,8 L16,16 M16,8 L8,16' fill='none' stroke='" & __Branco & "' stroke-width='2.5' stroke-linecap='round'/>"
    )
RETURN IF ( NOT ISBLANK ( __Atingimento ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>"
    & "<desc>" & __Status & "</desc>" & __Glifo & "</svg>" )
```

Em tabela, adicione a guarda `HASONEVALUE`. Glifos extras (info, pausa, estrela) seguem o mesmo
molde: um `path` de 2–3 comandos dentro de 24 × 24 — desenhe no viewBox 0–24, nunca escale por
`transform`.

## C3. Seta de tendência angular (24 × 24)

Ângulo por faixa de variação: −45° (forte alta), 0° (estável), +45° (queda) — inteiro no
`rotate`, sem decimal. A direção é lida mesmo sem cor.

```dax
VAR __Var = [Variação % Anual]
VAR __Ang = SWITCH ( TRUE (), __Var >= 0.05, -45, __Var <= -0.05, 45, 0 )
VAR __Cor = SWITCH ( TRUE (), __Var >= 0.05, [Cor Positiva], __Var <= -0.05, [Cor Negativa], [Cor Texto Suave] )
RETURN IF ( NOT ISBLANK ( __Var ),
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>"
    & "<desc>" & FORMAT ( ( __Var + 10 ) * 1000000, "000000000000" ) & "</desc>"
    & "<g transform='rotate(" & __Ang & " 12 12)'>"
    & "<line x1='4' y1='12' x2='18' y2='12' stroke='" & __Cor & "' stroke-width='3' stroke-linecap='round'/>"
    & "<path d='M13,6 L20,12 L13,18' fill='none' stroke='" & __Cor & "' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/>"
    & "</g></svg>" )
```

Faixas (±5 %) são decisão de negócio — registre-as na descrição `///` da medida.

## C4. Ícone por estado do button slicer (24 × 24)

O button slicer avalia a medida **por item**; o glifo vem de `SELECTEDVALUE` da coluna do slicer e a
cor do estado vem de uma medida por estado (`default`, `interaction:hover`, `selection:selected` —
ver `binding-pbir-svg.md` §5). Três medidas, um só glifo:

```dax
-- Medida base (sem dataCategory): o glifo por item
measure 'Glifo Categoria' =
    SWITCH (
        SELECTEDVALUE ( dProduto[Categoria] ),
        "Eletrônicos", "<rect x='3' y='5' width='18' height='14' rx='2' fill='none' stroke='@' stroke-width='2'/><path d='M3,10 L21,10' stroke='@' stroke-width='2'/><circle cx='7' cy='15' r='1.5' fill='@'/>",
        "Moda", "<path d='M8,3 L4,7 L7,9 L7,21 L17,21 L17,9 L20,7 L16,3 Q12,7 8,3 Z' fill='none' stroke='@' stroke-width='2' stroke-linejoin='round'/>",
        "<circle cx='12' cy='12' r='8' fill='none' stroke='@' stroke-width='2'/>"
    )

-- Uma medida por estado (dataCategory: ImageUrl): troca só o token
measure 'Ícone Categoria SVG' =
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>"
    & SUBSTITUTE ( [Glifo Categoria], "@", [Cor Texto Suave] ) & "</svg>"

measure 'Ícone Categoria Hover SVG' =
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>"
    & SUBSTITUTE ( [Glifo Categoria], "@", [Cor Primária] ) & "</svg>"

measure 'Ícone Categoria Selecionado SVG' =
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>"
    & SUBSTITUTE ( [Glifo Categoria], "@", [Cor Primária Escura] ) & "</svg>"
```

O marcador `@` é substituído pelo token; escolha um caractere que nunca apareça no glifo. Os
caminhos de ícone podem vir de uma coluna `dProduto[IconePath]` em vez do `SWITCH` quando há
muitos itens (coluna de texto, sem `dataCategory`). Fonte de glifos livres em 24 × 24: qualquer
biblioteca de ícones de traço (o `d` do path é copiado tal qual; remova `class`/`id`).

## C5. Tendência do cartão novo (300 × 50)

Sparkline com área sob o valor nativo do `cardVisual` (o walkthrough oficial da Microsoft usa este
arranjo). Mesmas variáveis do espécime 3 mapeadas para x 4–290, y 8–44; `cardImage.imageHeight:
50L`, `image.position: 'Bottom'`, `fit: 'Fit'`.

```dax
-- __Meses, __Serie, __N, __Max, __Min: iguais ao espécime 3 do catalogo-svg.md
VAR __Points =
    CONCATENATEX (
        __Serie,
        FORMAT ( DIVIDE ( ( [@i] - 1 ) * 286, __N - 1 ) + 4, "0.0#", "en-US" ) & ","
            & FORMAT ( 44 - DIVIDE ( ( [@v] - __Min ) * 36, __Max - __Min, 0 ), "0.0#", "en-US" ),
        " ", [@i], ASC
    )
VAR __Area = "4,48 " & __Points & " 290,48"
VAR __Ultimo = MAXX ( FILTER ( __Serie, [@i] = __N ), [@v] )
VAR __YUlt = FORMAT ( 44 - DIVIDE ( ( __Ultimo - __Min ) * 36, __Max - __Min, 0 ), "0.0#", "en-US" )
RETURN IF ( __N >= 2,
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 50'>"
    & "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'>"
    & "<stop offset='0' stop-color='" & [Cor Primária] & "' stop-opacity='0.3'/>"
    & "<stop offset='1' stop-color='" & [Cor Primária] & "' stop-opacity='0'/></linearGradient></defs>"
    & "<polygon points='" & __Area & "' fill='url(#g)'/>"
    & "<polyline points='" & __Points & "' fill='none' stroke='" & [Cor Primária] & "' stroke-width='2' stroke-linejoin='round' stroke-linecap='round'/>"
    & "<circle cx='290' cy='" & __YUlt & "' r='5' fill='" & [Cor Primária] & "' fill-opacity='0.2'/>"
    & "<circle cx='290' cy='" & __YUlt & "' r='2.5' fill='" & [Cor Primária] & "'/></svg>" )
```

Com vários cartões na página, cada um com sua medida de tendência, o `id='g'` repete entre
visuais sem conflito — cada imagem é um documento isolado.
