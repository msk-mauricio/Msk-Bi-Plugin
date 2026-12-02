# Performance de DAX — padrões com antes/depois

Referência da skill `dax` — complemento da seção "Otimização de DAX" do `SKILL.md`. Cada padrão é uma **hipótese**: aplique, meça, valide. Exemplos com a nomenclatura D-18 (`fVendas`, `fMetas`, `dCliente`, `dProduto`, `dVendedor`, `dCalendario`).

## Como medir

1. Capture o trace da query: DAX Studio (Server Timings), Performance Analyzer do Desktop ou `trace_operations` do MCP `powerbi-modeling-mcp`.
2. Rode 1 execução de aquecimento e **pelo menos 2 execuções com o cache do Storage Engine limpo**; use a menor duração válida.
3. Altere só a definição da medida (em `DEFINE MEASURE` na query de teste), nunca o `EVALUATE`.
4. Sucesso = ganho acima do ruído entre execuções **e** resultado idêntico (mesmas linhas, colunas e valores). Resultado diferente = a semântica mudou → reverta.

Ordem de ataque pelo que o trace mostra:

| Sinal | Causa provável | Padrões |
|---|---|---|
| `CallbackDataID` / `EncodeCallback` nos eventos SE | SE chamando o FE linha a linha | DAX007, DAX008, DAX018 |
| FE% alto, muitos SE queries curtos | transições de contexto e expressões repetidas | DAX003, DAX008, DAX015 |
| Vários SE queries no mesmo fato, mesmo join, `WHERE` diferente | fusão de scans quebrada | DAX019, DAX020 |
| Linhas materializadas ≫ linhas do resultado; scan sem `WHERE` | filtro aplicado no FE, não no SE | DAX001, DAX012 |
| Resultado com muito mais linhas que o esperado | supressão de BLANK | QRY004 |
| Paralelismo ≈ 1 em scan lento | layout de dados (cardinalidade, segmentos) | modelagem, não DAX |

## DAX001 — Predicado de coluna em vez de `FILTER` de tabela

`FILTER ( tabela, … )` como argumento de `CALCULATE` cria um iterador; o predicado de coluna vira `WHERE` no SE. Separe `&&` em argumentos distintos.

```dax
-- antes
CALCULATE ( SUM ( fVendas[ValorBruto] ), FILTER ( dProduto, dProduto[Categoria] = "Bebidas" ) )

-- depois
CALCULATE ( SUM ( fVendas[ValorBruto] ), KEEPFILTERS ( dProduto[Categoria] = "Bebidas" ) )
```

```dax
-- antes: um único argumento com && (um iterador)
CALCULATETABLE ( fVendas, fVendas[Regiao] = "Sul" && fVendas[ValorBruto] > 1000 )

-- depois: dois predicados (plano de query melhor)
CALCULATETABLE ( fVendas, fVendas[Regiao] = "Sul", fVendas[ValorBruto] > 1000 )
```

## DAX003 — Cachear expressões repetidas em variáveis

Referência repetida à mesma medida = a mesma consulta ao SE várias vezes. Guarde em `VAR` no menor escopo seguro; expressões que não dependem da linha saem de dentro do iterador.

```dax
-- antes
VAR __A = [Receita Líquida] * 1.1
VAR __B = [Receita Líquida] * 0.9

-- depois
VAR __Receita = [Receita Líquida]
VAR __A = __Receita * 1.1
VAR __B = __Receita * 0.9
```

```dax
-- antes: a mesma medida iterada duas vezes
VAR __Soma  = SUMX ( VALUES ( fVendas[IdProduto] ), [Receita Líquida] )
VAR __Media = AVERAGEX ( VALUES ( fVendas[IdProduto] ), [Receita Líquida] )

-- depois: materializa uma vez
VAR __Base  = SUMMARIZECOLUMNS ( fVendas[IdProduto], "@Receita", [Receita Líquida] )
VAR __Soma  = SUMX ( __Base, [@Receita] )
VAR __Media = AVERAGEX ( __Base, [@Receita] )
```

```dax
-- antes: [Preço Médio] não muda por linha, mas é avaliado em cada uma
SUMX ( fVendas, fVendas[Quantidade] * [Preço Médio] * 1.1 )

-- depois
VAR __PrecoMedio = [Preço Médio]
RETURN SUMX ( fVendas, fVendas[Quantidade] * __PrecoMedio * 1.1 )
```

## DAX007 — Booleano sem `IF`

`IF ( cond, 1, 0 )` dentro de iterador tende a virar callback. `INT ( cond )` é nativo; contagem condicional dispensa o iterador.

```dax
-- antes
SUMX ( dProduto, IF ( [Receita Líquida] > 1000000, 1, 0 ) )

-- depois
SUMX ( dProduto, INT ( [Receita Líquida] > 1000000 ) )
```

```dax
-- antes: iterador + condicional = callback
SUMX ( fVendas, IF ( fVendas[ValorBruto] > 1000, 1, 0 ) )

-- depois: agregação nativa do SE, sem iterador
CALCULATE ( COUNTROWS ( fVendas ), fVendas[ValorBruto] > 1000 )
```

## DAX008 — Transição de contexto dentro de iterador

Medida ou `CALCULATE` dentro de `SUMX`/`AVERAGEX` = uma transição de contexto por linha. Três saídas, da mais barata para a mais cara:

```dax
-- 1. eliminar a transição
SUMX ( fVendas, [Receita Líquida] )                          -- antes
SUMX ( fVendas, fVendas[ValorBruto] - fVendas[Desconto] )    -- depois

-- 2. iterar uma tabela estreita de chaves
SUMX ( dCliente, [Receita Líquida] )                         -- antes
SUMX ( VALUES ( dCliente[IdCliente] ), [Receita Líquida] )   -- depois

-- 3. reduzir a cardinalidade antes de iterar (só quando agrupar preserva o resultado)
SUMX ( dCliente, [Receita Líquida] * dCliente[TaxaDesconto] )                         -- antes
SUMX ( VALUES ( dCliente[TaxaDesconto] ), [Receita Líquida] * dCliente[TaxaDesconto] ) -- depois
```

## DAX012 — Preservar filtros de forma deliberada

`ALLEXCEPT` só quando a coluna preservada está **diretamente** filtrada. Se ela pode estar filtrada de forma cruzada por outra coluna, use `REMOVEFILTERS` + `VALUES`.

```dax
-- coluna filtrada diretamente (slicer em Regiao)
CALCULATE ( [Receita Líquida], ALLEXCEPT ( dVendedor, dVendedor[Regional] ) )

-- coluna possivelmente filtrada por outra (ex.: visual agrupado por Vendedor)
CALCULATE ( [Receita Líquida], REMOVEFILTERS ( dVendedor ), VALUES ( dVendedor[Regional] ) )
```

Valide a medida em mais de um agrupamento do relatório: as duas formas divergem quando há filtro cruzado.

## DAX015 — Iterar no menor grão necessário

Iterar a tabela inteira quando só alguns valores distintos importam multiplica as transições de contexto.

```dax
-- antes: 100 mil clientes, mas só 5 taxas de desconto → 100 mil transições
SUMX ( dCliente, CALCULATE ( SUM ( fVendas[ValorBruto] ) ) * dCliente[TaxaDesconto] )

-- depois: 5 iterações
SUMX ( VALUES ( dCliente[TaxaDesconto] ), CALCULATE ( SUM ( fVendas[ValorBruto] ) ) * dCliente[TaxaDesconto] )
```

Não aplique a somas simples de coluna (`SUMX ( fVendas, fVendas[Quantidade] )` já é nativo do SE).

## DAX018 — Divisão dentro de iterador com `/`

`DIVIDE` dentro de iterador pode virar callback. Use `/` quando o denominador for garantidamente ≠ 0 ou pré-filtre as linhas com denominador zero.

```dax
-- antes
SUMX ( fVendas, fVendas[ValorBruto] * DIVIDE ( RELATED ( dProduto[Desconto] ), RELATED ( dProduto[Ajuste] ) ) )

-- depois (dProduto[Ajuste] nunca é zero por regra de negócio)
SUMX ( fVendas, fVendas[ValorBruto] * ( RELATED ( dProduto[Desconto] ) / RELATED ( dProduto[Ajuste] ) ) )
```

Fora de iteradores, `DIVIDE` continua sendo o padrão (princípio 2 do `SKILL.md`). Use `/` só com a garantia documentada na descrição `///` da medida ou no `DECISIONS.md`.

## DAX019 — Janela de tempo fora das medidas irmãs

Cada medida com o próprio `DATESYTD`/`DATEADD` gera um scan separado; medidas base sem janela de tempo se fundem num scan só.

```dax
-- antes: cada medida aplica a inteligência de tempo (sem fusão)
Receita YTD = CALCULATE ( [Receita Líquida], DATESYTD ( dCalendario[Data] ) )
Custo YTD   = CALCULATE ( [Custo Total],     DATESYTD ( dCalendario[Data] ) )
Margem YTD  = [Receita YTD] - [Custo YTD]

-- depois: as base se fundem, a janela é aplicada uma vez
Margem YTD  = CALCULATE ( [Receita Líquida] - [Custo Total], DATESYTD ( dCalendario[Data] ) )
```

## DAX020 — Medidas de fatia simples e literais

Medidas que diferem só por um filtro simples se fundem; se cada uma carregar inteligência de tempo ou filtro dinâmico, não.

```dax
-- antes
Bebidas YTD  = CALCULATE ( SUM ( fVendas[ValorBruto] ), dProduto[Categoria] = "Bebidas",  DATESYTD ( dCalendario[Data] ) )
Limpeza YTD  = CALCULATE ( SUM ( fVendas[ValorBruto] ), dProduto[Categoria] = "Limpeza",  DATESYTD ( dCalendario[Data] ) )

-- depois
Bebidas      = CALCULATE ( SUM ( fVendas[ValorBruto] ), dProduto[Categoria] = "Bebidas" )
Limpeza      = CALCULATE ( SUM ( fVendas[ValorBruto] ), dProduto[Categoria] = "Limpeza" )
Combinado YTD = CALCULATE ( [Bebidas] + [Limpeza], DATESYTD ( dCalendario[Data] ) )
```

Filtros vindos de slicer ou variável ficam na medida combinadora, nunca nas medidas base.

## QRY004 — Não suprimir BLANK por hábito

`+ 0`, `IF ( ISBLANK ( [M] ), 0, [M] )` e `COALESCE ( …, 0 )` obrigam o `SUMMARIZECOLUMNS` a avaliar **todas** as combinações do agrupamento, inclusive as sem dados — o resultado incha e o visual fica lento.

```dax
-- antes
Receita Líquida = SUM ( fVendas[ValorBruto] ) + 0

-- depois
Receita Líquida = SUM ( fVendas[ValorBruto] )

-- se zero for necessário só onde há dado
Receita Líquida =
    VAR __TemDado = NOT ISEMPTY ( fVendas )
    RETURN SUM ( fVendas[ValorBruto] ) + IF ( __TemDado, 0 )
```

## Além do DAX

Quando o trace mostra scans lentos com paralelismo baixo, o problema é o modelo, não a medida: colunas de alta cardinalidade (datetime com hora, GUID, texto livre) no fato, relacionamentos muitos-para-muitos, ausência de integridade referencial, colunas de período calculadas em DAX em vez de pré-computadas na fonte. Ver a skill `auditoria-bpa` (`../../auditoria-bpa/references/performance.md`) e a skill `dimensional-modeling`.
