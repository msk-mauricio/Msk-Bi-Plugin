---
name: svg-dax
description: >
  Use SEMPRE que o projeto pedir gráfico embutido em célula, cartão ou botão via medida DAX que
  retorna SVG — frases-gatilho: "sparkline na tabela", "barra de progresso na célula", "bullet chart
  inline", "status pill", "anel de progresso", "donut na célula", "gauge", "mini colunas",
  "win/loss", "variação divergente", "dumbbell", "barra empilhada na célula", "badge de ranking",
  "KPI hero", "medida SVG", "gráfico dentro da matriz", "imagem por medida",
  "dataCategory ImageUrl", "extension measure", "reportExtensions.json", "SVG no button slicer",
  "ícone dinâmico no cartão", "waterfall na célula", "heatmap de célula". Também quando aparecer o
  sintoma "a célula mostra o texto data:image/svg+xml em vez da imagem" ou "o SVG renderiza em
  branco/preto". Aplica-se às Fases 4 (medida) e 6 (binding) do pipeline e ao QA (Fase 7).
---

# Skill: Visuais SVG via DAX

> **Preferência de plugin:** templates DAX prontos (12 exemplos), referência de elementos SVG e árvore
> de decisão estão na skill de plugin `reports:svg-visuals`; schemas PBIR em `pbip:pbir-format`; revisão
> final com o agente `reports:svg-reviewer`. **Esta skill define as convenções e o processo DESTE kit
> por cima delas** — em conflito, esta skill vence (ex.: o plugin recomenda extension measures por
> padrão; neste kit o padrão é medida no modelo — ver D-22).

> **Catálogo visual:** `docs/catalogo-svg.html` — 22 espécimes renderizados em tamanho real (barras,
> sparklines, bullet, waterfall, boxplot, gauge, waffle…), cada um com o DAX que o gera, mais a seção
> "Em produção" com as 5 medidas vivas do ValeVerdeBI e o defeito que cada uma escondia até a validação
> em runtime. Abrir no navegador antes de desenhar do zero — o exemplo mais próximo costuma existir.
>
> **Catálogo em DAX (fonte para copiar):** `references/catalogo-svg.md` — **17 espécimes para célula
> de tabela/matriz** (barra de progresso, pill, sparkline, bullet, delta, semáforo, anel de progresso,
> gauge, sparkline com área, mini colunas, win/loss, variação divergente, dumbbell, barra empilhada
> 100 %, tile de calor, waterfall, badge de ranking), com acabamento (cantos, gradiente de área, halo,
> linha de referência) e tons (plano, suave, contorno, escuro) no fim; e
> `references/catalogo-svg-cartao-botao.md` — **5 para cartão novo, visual image e button slicer**
> (KPI hero, ícone de status, seta angular, ícone por estado do botão, tendência do cartão). Os dois
> coexistem com o HTML acima: o HTML mostra, os `.md` trazem o DAX verificado para adaptar.

## Mecânica em uma linha

Medida DAX retorna `"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='…'>…</svg>"`
+ `dataCategory: ImageUrl` → o visual renderiza a string como imagem (tabela, matriz, cartão novo,
image, button slicer). Sem a dataCategory, aparece a string crua — é o defeito nº 1.

## Quando usar / quando não usar

| Necessidade | Solução |
|---|---|
| Micro-gráfico estático em célula/cartão (barra, pill, bullet, tendência) | **SVG via DAX** (esta skill) |
| Linha/coluna simples de tendência em tabela, ≤5 por visual, ≤52 pontos | Sparkline nativo (menos manutenção) |
| Barra simples em célula de tabela/matriz | `columnFormatting.dataBars` nativo (formatação condicional), antes de recorrer a SVG |
| Cor de fundo da célula inteira por valor (heatmap) | Formatação condicional `backColor` nativa (gradiente); tile SVG só quando o valor precisa ficar dentro da forma (espécime 15) |
| KPI com valor + variação + tendência num visual leve | SVG "KPI hero" no visual `image`, ou cartão novo com a tendência em `image` (`references/catalogo-svg-cartao-botao.md`) |
| Interatividade (tooltip próprio, cross-filter, hover, drill) | Deneb/Vega-Lite (`reports:deneb-visuals`) — SVG é imagem estática, zero interação |
| Estatística pesada (violin, regressão) | Python/R visuals |
| Gráfico standalone de página | Visual nativo sempre (`dataviz-powerbi`) — SVG-DAX não substitui visuais nativos |

## Regra de ouro pt-BR (falha silenciosa nº 1)

Modelos deste kit nascem com `culture: pt-BR` (`model.tmdl`) — a conversão implícita número→texto do
`&` gera **vírgula decimal** (`1.5 & ""` → `"1,5"`), que corrompe atributos e `points` do SVG **sem
erro visível** (testado ao vivo no ValeVerdeBI).

- **Coordenadas**: só inteiros (`INT()`/`ROUND(x, 0)`) ou `FORMAT ( x, "0.0#", "en-US" )` — o 3º
  argumento de locale é obrigatório. `ROUND(x, 1)` **NÃO** protege; `#,0` em coordenada **nunca**.
- **Rótulos**: `FORMAT ( v, "#,0,,.0 "" mi""", "pt-BR" )` → `12,3 mi`. As vírgulas de escala vêm
  **imediatamente antes** do ponto (`#,0,,.0`); a forma `#,0.0,,` não escala na função FORMAT.
  Rótulo pt-BR e coordenada en-US coexistem na mesma medida sem conflito.
- **Depois do ponto decimal, só `0` e `#` são placeholders** — qualquer outro dígito é literal.
  `"#,0,,.1"` não significa "uma casa decimal": imprime a parte inteira e **o caractere `1`**, então
  4.431.087 vira `4,1` e 2.310.286 vira `2,1` — todo valor termina em `,1` e o erro passa
  despercebido porque o número parece plausível. Uma casa decimal é `"#,0,,.0"`. Ao copiar um
  format string de outra medida do projeto, confira esse dígito antes de reusar.
- **DaxLib.SVG é vulnerável** em modelo pt-BR (concatena decimais crus): testar antes de adotar;
  preferir passar valores já formatados (parâmetros são STRING).

## Onde a medida mora (D-22)

⚠️ **Editar `Medidas.tmdl` é editar TMDL: siga a skill `tmdl`.** Duas regras de lá quebram o projeto
inteiro se ignoradas — o PBIP deixa de abrir, com `TMDL Format Error / InvalidLineType` apontando a
linha:

- **TMDL não tem comentário.** `//` e `/* */` soltos entre objetos derrubam o arquivo. Só `///`
  (descrição, na linha imediatamente acima do objeto) é válido; para marcar uma região gerada por
  script, ancore numa `///` que já existe, nunca num comentário novo.
- **Indentação é tab**, não espaço, e o bloco novo entra **antes** da `partition` da tabela.

**Default: no modelo**, na tabela `Medidas` (D-17), arquivo `tables/Medidas.tmdl` — reuso entre
relatórios, rastreabilidade, validação runtime e catálogo de medidas funcionam. Caminho secundário:
**extension measure** em `.Report/definition/reportExtensions.json`, apenas para (a) thin report sobre
modelo que o projeto não pode editar ou (b) iteração estética na Fase 6, com promoção ao TMDL ao
estabilizar. Regras do caminho secundário: o `pbir-report-builder` edita o arquivo (é camada report),
mas o corpo DAX vem do `dax-specialist` via handoff; a entidade `name` deve ser tabela existente do
modelo (`Medidas`); nome único no espaço combinado; **nunca** deixar o arquivo com `entities: []`
(quebra a abertura do PBIP — apagar o arquivo inteiro); binding usa `"Schema": "extension"`.

## Esqueleto TMDL (Fase 4)

```tmdl
	/// Barra de progresso SVG de [Receita Bruta] vs [Meta Receita]. Renderiza via dataCategory ImageUrl.
	measure 'Atingimento Meta Barra SVG' = ```
			VAR __Atingimento = DIVIDE ( [Receita Bruta], [Meta Receita] )
			VAR __CorBarra = IF ( __Atingimento >= 1, [Cor Positiva], [Cor Alerta] )
			VAR __Largura = INT ( 100 * MIN ( __Atingimento, 1 ) )
			VAR __Sort = "<desc>" & FORMAT ( __Atingimento * 1000000, "000000000000" ) & "</desc>"
			RETURN
			    IF (
			        HASONEVALUE ( dCliente[NomeCliente] ),
			        "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 148 20'>"
			            & __Sort
			            & "<rect x='0' y='4' width='100' height='12' rx='6' fill='" & [Cor Trilho] & "'/>"
			            & "<rect x='0' y='4' width='" & __Largura & "' height='12' rx='6' fill='" & __CorBarra & "'/>"
			            & "<text x='106' y='14' font-family='Segoe UI, sans-serif' font-size='11' fill='"
			            & __CorBarra & "'>" & FORMAT ( __Atingimento, "0%", "pt-BR" ) & "</text></svg>"
			    )
			```
		dataCategory: ImageUrl
		formatString: "General"
		displayFolder: 90. Visuais SVG
		lineageTag: <GUID-novo>
```

Convenções fixas (não improvisar): nome de negócio + sufixo ` SVG` (ex.: `Receita Tendência SVG`);
`displayFolder: 90. Visuais SVG`; cores **sempre** via medidas de token (catálogo de 14 tokens na
pasta `91. Cores`: `[Cor Primária]`, `[Cor Positiva]`, `[Cor Alerta]`, `[Cor Negativa]`,
`[Cor Texto]`, `[Cor Neutra]`, `[Cor Trilho]`… — `references/cores-e-tema.md`) — hex literal dentro
de medida SVG é falha de revisão; variação de um token por `fill-opacity`, não por token novo;
atributos com aspas simples; hex com `#` literal (nunca `%23`); `xmlns` + `viewBox` obrigatórios;
gradiente só em `<defs>` do próprio SVG (`url(#g)`, área da sparkline); fundo transparente (sem rect
de fundo — o tema é dono do fundo; exceção nomeada: tile de calor); guarda `HASONEVALUE` (ou
variante deliberada de total via `NOT ISINSCOPE`); normalização entre linhas por `ALLSELECTED` (eixo
comum — variação divergente, dumbbell, tile de calor, ranking); várias colunas de imagem no mesmo
visual compartilham `grid.imageHeight/imageWidth` — desenhe-as na mesma proporção; estrutura VAR nas regiões
CONFIG → NORMALIZAÇÃO → ELEMENTOS → MONTAGEM; texto vindo do modelo passa por `SUBSTITUTE` de `&`
(primeiro!), `<` e `>`; série temporal exige `dCalendario` marcada (D-19); medida SVG **embrulha
medidas base aprovadas** (D-04) — nunca esconde lógica de negócio nova.

## Binding PBIR (Fase 6) — referência rápida

| Visual | visualType | Onde liga | Armadilha |
|---|---|---|---|
| Tabela | `tableEx` | projeção em `Values` + `objects.grid.imageHeight/imageWidth` (`"28D"` — sufixo D; faixa 8–512 px; **global** a todas as colunas de imagem) | `autoSizeColumnWidth: false` + `columnWidth` ≥ imageWidth, senão corta |
| Matriz | `pivotTable` | idem; linhas em `Rows` | subtotais/hierarquia: ver referência |
| Image | `image` | `objects.image.sourceType = 'imageData'` + `sourceField` | `'imageUrl'` renderiza **preto**; sem bloco `query` |
| Cartão novo | `cardVisual` | `objects.image` com `"selector": {"id": "default"}`, `imageType: 'imageData'`, `imageData` = medida SVG; altura em `cardImage.imageHeight` | card clássico (`card`) **não** suporta; sem o seletor `default` a imagem não aparece (não existe `callout.imageFX` no `cardVisual`) |
| Button slicer | `advancedSlicerVisual` | `objects.image` por item/estado | ver referência (estados `selection:selected` etc.; confirmar ids num visual salvo pelo Desktop) |
| actionButton | — | **não suportado** (só recurso estático) | usar button slicer de 1 item |

Medida do modelo: `SourceRef` **sem** `Schema`. Extension measure: `"Schema": "extension"` (e o
`queryRef` continua `Medidas.Nome` sem o schema). Proporção do `viewBox` deve casar com
`imageHeight`×`imageWidth`, senão o SVG encolhe com faixas vazias (`preserveAspectRatio` default é
`xMidYMid meet`). Antes de bindar, confirme no TMDL que a medida tem `dataCategory: ImageUrl`
(`grep -n "dataCategory: ImageUrl" tables/Medidas.tmdl`). Nomes de propriedade:
`powerbi-report-author formatting describe-object <visualType> <objeto> --pretty`. JSONs completos
por visual: `references/binding-pbir-svg.md`.

## Validação (obrigatória antes de fechar gate)

Mínimo no gate 4b: avaliar a medida em contexto real (T1), no total (T2 — deve dar BLANK), pior caso
de comprimento (T7 — `LEN` ≤ 32.766, alerta > 29.000) e locale (T8 — nenhuma vírgula em atributo
escalar como `width`/`cx`; em `points`/`d`, nenhum `\d,\d+,\d` — a vírgula única do par `x,y` é
sintaxe). Extension measures **são testáveis** sem tocar no modelo: envolver a expressão em
`DEFINE MEASURE Medidas[__T01] = …` na query (doc oficial do DAX query view) — o nome vai **sem aspas
simples** dentro dos colchetes; `Medidas['__T01']` define uma medida cujo nome inclui as aspas e a
referência falha com "a coluna não existe". Na Fase 6/7: loop `desktop-bridge`
(validate → reload → screenshot) com o checklist SVG. Receita completa, script de validação XML e
matriz de casos T1–T9: `references/validacao-svg.md`.

⚠️ **Medida gravada no TMDL exige reabrir o PBIP — e isso é a única prova de que o arquivo está
válido.** `powerbi-report-author validate` lê apenas a pasta `.Report`: um TMDL corrompido passa
com 0 erros, e o `reload` do `desktop-bridge` também não serve (recarrega só PBIR). Pedir ao usuário
para reabrir o PBIP e confirmar em `powerbi-desktop status` que a instância lista as páginas.
Cuidado com o falso verde: um Desktop que já estava aberto **antes** da edição continua com o modelo
antigo em memória e mostra tudo funcionando.

## Erros comuns (sintoma → causa)

| Sintoma | Causa |
|---|---|
| Célula mostra `data:image/svg+xml…` como texto | `dataCategory: ImageUrl` ausente (ou se perdeu num round-trip) |
| Imagem preta no visual image | `sourceType: 'imageUrl'` em vez de `'imageData'` |
| Imagem em branco, sem erro | Vírgula decimal pt-BR em atributo/points, ou cor `%23`/nomeada |
| Barra gigante na linha de total | Guarda `HASONEVALUE` ausente |
| Imagem pequena com sobras laterais | Proporção do `viewBox` ≠ proporção imageHeight×imageWidth |
| Imagem cortada à direita ao filtrar | `autoSizeColumnWidth` ligado ou `columnWidth` < `imageWidth` |
| Ordenação da coluna SVG errada | `<desc>` ausente/depois de elemento variável, prefixo não constante, valor sem zero-padding ou negativo |
| Gráfico some após ~30 pontos | Estouro dos 32.766 caracteres (truncamento silencioso) |
| PBIP não abre após remover extension measures | `reportExtensions.json` ficou com `entities: []` — apagar o arquivo |
| Imagem não aparece no cartão novo | Objeto `image` sem `selector: {id: default}` ou `imageType` ≠ `imageData` (ou uso do inexistente `callout.imageFX`) |
| Ícone pequeno com sobras laterais na tabela | `grid` é global: colunas de imagem com proporções diferentes — redesenhar no viewBox comum |
| Anel/gauge mostra um ponto em 0 % | `stroke-linecap='round'` com dasharray zero — emitir o arco só quando `__Pct > 0` |
| Funciona no Power BI, quebra no preview em navegador (ou vice-versa) | `#` literal é o certo no Power BI; no `<img>` cru do preview troque `#` por `%23` |
| PBIP não abre, `TMDL Format Error / InvalidLineType: Other!` com número de linha | Comentário `//` solto no `.tmdl` (ou indentação com espaço em vez de tab) — TMDL só aceita `///` colado no objeto |
| Todo valor em milhões termina em `,1` (`R$ 4,1 mi`, `R$ 2,1 mi`) | Format string `#,0,,.1`: depois do ponto, `1` é literal, não casa decimal — usar `#,0,,.0` |
| Visual `image` ignora o ajuste de escala | Dentro do objeto `image` a propriedade é `fit` (`Fit`/`Fill`/`Stretch`/`Normal`); `imageScalingType` é do objeto irmão `imageScaling` |
| Tabela corta a última linha, com barra de rolagem | Altura da linha = `imageHeight` + `grid.rowPadding` × 2; com `rowPadding: 6` e imagem de 24 px cabem ~6 linhas em 340 px — baixar para 2 |
| Coluna de valor estoura a largura (`R$ 10.453.412,19`) | Abreviar por visual em `columnFormatting.labelDisplayUnits` + `labelPrecision` com `selector.metadata`, sem mexer no `formatString` da medida |

## Checklist de encerramento

- [ ] KPI 🟢/🟡 na matriz de viabilidade (D-04) e medida SVG registrada na **mesma linha** do KPI base
      na matriz de rastreabilidade (não é KPI novo)
- [ ] Medida na tabela `Medidas` com sufixo ` SVG`, displayFolder `90. Visuais SVG`, descrição `///`
- [ ] Cores só via medidas de token; coordenadas INT/en-US; guarda de total; `<desc>` de ordenação
- [ ] Espécime escolhido a partir do catálogo (`references/catalogo-svg*.md` / `docs/catalogo-svg.html`);
      tom plano, salvo decisão de tom para o relatório inteiro; colunas de imagem do mesmo visual na mesma proporção
- [ ] **PBIP reaberto depois de gravar o TMDL** e páginas listadas em `powerbi-desktop status` (senão,
      pendência runtime no `TODO.md`)
- [ ] Validação T1/T2/T7/T8 anexada ao gate; screenshot via `desktop-bridge` quando disponível
- [ ] Revisão pelo agente `reports:svg-reviewer` antes de apresentar
- [ ] Pendência runtime no `TODO.md` se o Desktop não estava aberto; CHANGELOG conforme o modo
      (pipeline: orquestrador grava; avulso/manual: você grava)
