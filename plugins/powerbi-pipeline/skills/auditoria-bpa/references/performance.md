# Regras de Performance

24 regras focadas em otimização de performance do modelo semântico — cardinalidade, relacionamentos, tipos de dados, tabelas calendário, Direct Query, partições e Power Query.

## Sumário

1. [Tipos de dados](#1-tipos-de-dados)
2. [Colunas e cardinalidade](#2-colunas-e-cardinalidade)
3. [Relacionamentos](#3-relacionamentos)
4. [Arquitetura de modelo](#4-arquitetura-de-modelo)
5. [Tabelas calendário](#5-tabelas-calendário)
6. [Partições e tabelas grandes](#6-partições-e-tabelas-grandes)
7. [Direct Query e agregações](#7-direct-query-e-agregações)
8. [RLS (Row Level Security)](#8-rls-row-level-security)
9. [Power Query](#9-power-query)
10. [Colunas calculadas](#10-colunas-calculadas)
11. [Além do BPA: performance de DAX e de modelo](#11-além-do-bpa-performance-de-dax-e-de-modelo)

---

## 1. Tipos de dados

### 🟡 `AVOID_FLOATING_POINT_DATA_TYPES` — Evite tipos de ponto flutuante (Double)
**Escopo:** Colunas, colunas calculadas, colunas de tabela calculada

**Problema:** O tipo `Double` (ponto flutuante) pode gerar erros imprevisíveis de arredondamento e perda de performance. Ele armazena aproximações binárias, não valores exatos.

**Correção:** Use `Int64` para inteiros ou `Decimal` (fixed decimal) para valores monetários e percentuais. O `Decimal` tem limite de 4 dígitos após a vírgula — se precisar de mais precisão, aí sim `Double` é necessário, mas é raro.

**Regra prática:** se a coluna representa dinheiro, quantidade, percentual ou taxa, use `Decimal`. Se é chave/ID/contagem, use `Int64`.

---

## 2. Colunas e cardinalidade

### 🟡 `ISAVAILABLEINMDX_FALSE_NONATTRIBUTE_COLUMNS` — Desligue IsAvailableInMdx em colunas não-atributo
**Escopo:** Colunas

**Problema:** O Analysis Services cria hierarquias de atributo para todas as colunas por padrão (necessário para MDX, usado por Excel e algumas ferramentas). Colunas ocultas que nunca serão usadas para slicing via MDX consomem memória e tempo de processamento inutilmente.

**Condição para aplicar:** Coluna oculta + não é usada como Sort By + não está em hierarquia + não é coluna de variação.

**Correção:** Setar `IsAvailableInMDX = false` nessas colunas. No Tabular Editor: selecione as colunas → Properties → IsAvailableInMDX → false.

**Referência:** [ISAVAILABLEINMDX & SSAS Tabular (Chris Webb)](https://blog.crossjoin.co.uk/2018/07/02/isavailableinmdx-ssas-tabular/)

---

### 🟡 `REDUCE_USAGE_OF_LONG-LENGTH_COLUMNS_WITH_HIGH_CARDINALITY` — Reduza colunas longas de alta cardinalidade
**Escopo:** Colunas

**Problema:** Colunas de texto com mais de 100 caracteres e muitos valores únicos causam processamento mais lento, modelo maior e queries mais lentas. O Vertipaq comprime muito bem dados repetitivos — textos longos e únicos são o pior cenário.

**Requer Vertipaq Analyzer rodado** para detectar (LongLengthRowCount > 500.000).

**Correção:**
- Se a coluna é informativa mas raramente filtrada, considere movê-la para uma dim separada com chave substituta
- Se é descrição livre (ex.: observações de pedido), avalie se realmente precisa estar no modelo ou pode ficar no sistema fonte
- Truncar para um tamanho menor se o fim do texto não for relevante

---

### 🟡 `SPLIT_DATE_AND_TIME` — Separe data e hora em colunas diferentes
**Escopo:** Colunas DateTime

**Problema:** Uma coluna datetime com valores diferentes de meia-noite tem cardinalidade altíssima (cada segundo diferente = valor único). Isso mata a compressão Vertipaq.

**Requer Vertipaq Analyzer** (DateTimeWithHourMinSec > 0).

**Correção:** Divida em duas colunas:
- `Data` (tipo Date) — liga com tabela calendário
- `Hora` (tipo Time) — pode virar dim de hora se for necessário slicing por hora

Ou arredonde para hora/meia-hora se a granularidade de segundo não for necessária.

---

### 🟡 `REMOVE_REDUNDANT_COLUMNS_IN_RELATED_TABLES` — Remova colunas redundantes em tabelas relacionadas
**Escopo:** Colunas

**Problema:** Se uma coluna aparece em duas tabelas que têm relacionamento (ex.: `ProdutoID` na fato e na dim), manter nas duas é redundante e consome memória.

**Correção:** Mantenha a coluna apenas na dimensão (ou onde faz sentido do ponto de vista analítico). Na fato, mantenha só a FK para relacionamento.

---

## 3. Relacionamentos

### 🟡 `AVOID_BI-DIRECTIONAL_RELATIONSHIPS_AGAINST_HIGH-CARDINALITY_COLUMNS` — Evite relacionamentos bidirecionais em colunas de alta cardinalidade
**Escopo:** Colunas

**Problema:** Relacionamento bidirecional força o engine a propagar filtros nos dois sentidos, e se a coluna tem cardinalidade alta (>100k valores únicos), isso vira um overhead gigante em cada query.

**Correção:**
- Prefira relacionamento unidirecional (dim → fato)
- Use a função DAX `CROSSFILTER` dentro da medida quando precisar do comportamento bidirecional pontualmente, em vez de deixar fixo no modelo
- Se o bidirecional é pra resolver muitos-para-muitos, reestruture com bridge table

---

### 🟡 `AVOID_EXCESSIVE_BI-DIRECTIONAL_OR_MANY-TO-MANY_RELATIONSHIPS` — Evite excesso de bidirecional ou many-to-many no modelo
**Escopo:** Modelo

**Problema:** Quando mais de 30% dos relacionamentos do modelo são bidirecionais ou m:n, há alto risco de ambiguidade de filtros e degradação de performance.

**Correção:** Revise um por um — muitos bidirecionais costumam ser um "sintoma" de modelo mal estruturado (faltou bridge, fato errada, granularidade inconsistente).

**Referência:** [Bidirectional relationships and ambiguity in DAX (SQLBI)](https://www.sqlbi.com/articles/bidirectional-relationships-and-ambiguity-in-dax/)

---

### 🟡 `MANY-TO-MANY_RELATIONSHIPS_SHOULD_BE_SINGLE-DIRECTION` — M:N deve ser unidirecional
**Escopo:** Relacionamento

**Problema:** Relacionamento m:n com filtro bidirecional amplifica muito o custo de processamento de filtros e abre porta pra ambiguidade.

**Correção:** Mude o CrossFilteringBehavior para SingleDirection. Se o comportamento bidirecional é realmente necessário, documente o motivo e teste performance em larga escala.

---

### 🔴 `AVOID_USING_MANY-TO-MANY_RELATIONSHIPS_ON_TABLES_USED_FOR_DYNAMIC_ROW_LEVEL_SECURITY` — Não use M:N com RLS dinâmico
**Escopo:** Tabelas

**Problema:** Tabelas com relacionamentos m:n E regras de RLS dinâmico sofrem degradação severa de performance. O problema piora se houver snowflaking de vários m:n contra uma tabela com RLS.

**Correção:** Use os padrões documentados em [Dynamic RLS Patterns (Elegant BI)](https://www.elegantbi.com/post/dynamicrlspatterns) — geralmente baseados em dimensão ligada 1:* a uma tabela de segurança.

---

### 🔵 `CHECK_IF_BI-DIRECTIONAL_AND_MANY-TO-MANY_RELATIONSHIPS_ARE_VALID` — Valide se bidirecional/M:N são necessários
**Escopo:** Relacionamento

**Ação:** Para cada relacionamento bidirecional ou m:n, pergunte: "Isso é realmente necessário?" Muitas vezes é herança de modelagem rápida e pode ser substituído por CROSSFILTER em medidas ou reestruturação.

---

## 4. Arquitetura de modelo

### 🟡 `SNOWFLAKE_SCHEMA_ARCHITECTURE` — Prefira star schema a snowflake
**Escopo:** Tabelas

**Problema:** Snowflake (dim → dim → fato) tem mais hops de relacionamento, mais cardinalidade em caminhos de filtro e queries mais lentas que star schema (dim → fato direto).

**Correção:** Mescle dimensões flocadas em uma dim "achatada" (wide dim). Se a hierarquia de dimensão é natural (Produto → Categoria → Departamento), crie uma única `dim_Produto` com todas essas colunas.

**Quando manter snowflake:** se as dimensões internas são grandes (>1M linhas) E raramente usadas em conjunto, o snowflake pode fazer sentido por economia de memória. Caso raro.

**Referência:** [Star schema guidance (Microsoft)](https://docs.microsoft.com/power-bi/guidance/star-schema)

---

## 5. Tabelas calendário

### 🟡 `MODEL_SHOULD_HAVE_A_DATE_TABLE` — O modelo deve ter tabela calendário
**Escopo:** Modelo

**Problema:** Sem tabela calendário dedicada (marcada como Date Table), funções de time intelligence não funcionam direito e análises por período ficam fragmentadas.

**Correção:** Crie uma `dCalendario` com:
- Coluna Data (DateTime, chave primária única, contínua sem gaps)
- Colunas auxiliares: Ano, Mês (número e nome, com `sortByColumn`), Trimestre, Semestre, Dia da Semana, Flag de dia útil
- Marque como Date Table (Modelagem → Marcar como Tabela de Data; em TMDL, `dataCategory: Time` na tabela e `isKey` na coluna de data)

**Preferido:** gerar o calendário no Power Query (função `fxGeraCalendario`, skill `power-query-m`) ou trazer da fonte/lakehouse — vira partição M, participa do refresh e do Direct Lake. Tabela calculada em DAX é aceitável para protótipo:
```dax
d_Calendario = 
ADDCOLUMNS(
    CALENDAR(DATE(2020,1,1), DATE(2030,12,31)),
    "Ano", YEAR([Date]),
    "Mes", FORMAT([Date], "MMMM"),
    "Mes Num", MONTH([Date]),
    "Trimestre", "T" & QUARTER([Date]),
    "Ano-Mes", FORMAT([Date], "yyyy-MM")
)
```

---

### 🟡 `DATE/CALENDAR_TABLES_SHOULD_BE_MARKED_AS_A_DATE_TABLE` — Tabelas calendário devem ser marcadas como Date Table
**Escopo:** Tabelas

**Problema:** Tabelas com "date" ou "calendar" no nome que não estão marcadas como Date Table não habilitam time intelligence corretamente.

**Correção:** No Power BI Desktop: selecione a tabela → Ferramentas de Tabela → Marcar como Tabela de Data → escolha a coluna de data contínua.

**Referência:** [Date tables in Power BI (Microsoft)](https://docs.microsoft.com/power-bi/transform-model/desktop-date-tables)

---

### 🟡 `REMOVE_AUTO-DATE_TABLE` — Remova tabelas Auto Date/Time
**Escopo:** Tabelas

**Problema:** O Power BI Desktop cria automaticamente uma tabela calendário oculta (`LocalDateTable_xxx` ou `DateTableTemplate_xxx`) para cada coluna de data do modelo. Em modelos grandes, isso vira dezenas de tabelas escondidas consumindo memória.

**Correção:**
1. Arquivo → Opções e Configurações → Opções → Arquivo Atual → Carregamento de Dados → desmarque "Inteligência de tempo automática"
2. Exclua as tabelas `LocalDateTable_` e `DateTableTemplate_` existentes
3. Use sua `d_Calendario` própria para time intelligence

**Referência:** [Vídeo explicando (Guy in a Cube)](https://www.youtube.com/watch?v=xu3uDEHtCrg)

---

## 6. Partições e tabelas grandes

### 🟡 `LARGE_TABLES_SHOULD_BE_PARTITIONED` — Tabelas grandes devem ser particionadas
**Escopo:** Tabelas

**Problema:** Tabelas com mais de 25M de linhas em partição única processam lentamente e não podem ter refresh incremental eficiente.

**Requer Vertipaq Analyzer** (Vertipaq_RowCount > 25M e Partitions.Count = 1).

**Correção:** Configure Incremental Refresh no Power BI Desktop (ou crie partições manualmente via XMLA em workspaces Premium/PPU). Particione geralmente por data (mensal ou anual).

---

## 7. Direct Query e agregações

### 🔵 `MODEL_USING_DIRECT_QUERY_AND_NO_AGGREGATIONS` — Use agregações com Direct Query
**Escopo:** Modelo

**Problema:** Modelos Direct Query sem tabelas de agregação fazem toda query rodar no banco fonte, o que é lento para cenários de BI.

**Correção:** Crie tabelas agregadas (Import) com granularidade menor e configure o Aggregations Feature no Power BI. O engine roteia queries automaticamente para a tabela certa.

**Referência:** [Aggregations in Power BI (Microsoft)](https://docs.microsoft.com/power-bi/transform-model/desktop-aggregations)

---

### 🟡 `MEASURES_USING_TIME_INTELLIGENCE_AND_MODEL_IS_USING_DIRECT_QUERY` — Time intelligence performa mal em Direct Query
**Escopo:** Medidas, calculation items

**Problema:** Funções como `SAMEPERIODLASTYEAR`, `DATEADD`, `DATESYTD`, `PREVIOUSMONTH`, etc. não foram otimizadas pra Direct Query. Geram SQL ineficiente.

**Correção:**
- Crie colunas no lado da fato indicando "Ano Anterior", "Mês Anterior" já no ETL/DWH
- Use CALCULATE + filtros simples em vez de funções de time intelligence
- Considere converter a fato para modo Import, ou usar Composite Model com agregações

---

## 8. RLS (Row Level Security)

### 🟡 `LIMIT_ROW_LEVEL_SECURITY_(RLS)_LOGIC` — Simplifique DAX de RLS
**Escopo:** Tabelas com RLS

**Problema:** RLS é avaliado em TODA query que o usuário executa. Usar RIGHT, LEFT, UPPER, LOWER, FIND dentro do filtro de RLS multiplica o custo por cada query.

**Correção:** Faça a transformação no DWH. Ex.: em vez de `UPPER([Regiao]) = "SUL"` no RLS, crie uma coluna `Regiao_Upper` já preparada no ETL, e no RLS use filtro direto `[Regiao_Upper] = "SUL"`.

---

### 🔵 `CHECK_IF_DYNAMIC_ROW_LEVEL_SECURITY_(RLS)_IS_NECESSARY` — Avalie necessidade de RLS dinâmico
**Escopo:** Permissões de tabela

**Problema:** RLS dinâmico (com USERNAME/USERPRINCIPALNAME) tem overhead de memória e performance. Muitas vezes RLS estático por role resolve.

**Correção:** Se cada usuário tem acesso realmente diferente, dinâmico é necessário. Se todos os "gerentes regionais" veem os mesmos dados da região, uma role estática por região é mais eficiente.

**Referência:** [RLS in Power BI (Microsoft)](https://docs.microsoft.com/power-bi/admin/service-admin-rls)

---

## 9. Power Query

### 🟡 `MINIMIZE_POWER_QUERY_TRANSFORMATIONS` — Minimize transformações no Power Query
**Escopo:** Partições

**Problema:** Transformações pesadas no Power Query (Table.Combine, Table.Join, Table.Pivot, Table.Unpivot, Table.Group, Table.Sort) quebram o query folding e forçam todo o processamento no cliente. Isso deixa refresh lento e modelo pesado.

**Funções pesadas que a regra detecta:** `Table.Combine`, `Table.Join`, `Table.NestedJoin`, `Table.AddColumn`, `Table.Group`, `Table.Sort`, `Table.Pivot`, `Table.Unpivot`, `Table.UnpivotOtherColumns`, `Table.Distinct`, `Value.NativeQuery`, `OleDb.Query`, `Odbc.Query`.

**Correção:**
- Mova transformações pro DWH/fonte sempre que possível
- Se precisa fazer no Power Query, valide query folding (botão direito no step → View Native Query deve estar disponível)
- Use as views no SQL Server em vez de fazer joins no Power Query

**Referência:** [Query folding (Microsoft)](https://docs.microsoft.com/power-query/power-query-folding)

---

### 🟡 `UNPIVOT_PIVOTED_(MONTH)_DATA` — Despivote dados pivotados por mês
**Escopo:** Tabelas

**Problema:** Tabelas com colunas `Jan`, `Fev`, `Mar`... `Dez` (valores por mês em colunas diferentes) quebram a lógica de star schema e bloqueiam time intelligence.

**Correção:** Use `Table.UnpivotOtherColumns` no Power Query para transformar em formato tidy: coluna `Mes` + coluna `Valor`. Isso libera todas as funções de time intelligence e simplifica o modelo.

---

## 10. Colunas calculadas

### 🟡 `REDUCE_NUMBER_OF_CALCULATED_COLUMNS` — Reduza número de colunas calculadas
**Escopo:** Modelo

**Problema:** Colunas calculadas (DAX) não comprimem tão bem quanto colunas de dados, ocupam mais memória e atrasam o processamento. Gatilho: mais de 5 colunas calculadas no modelo.

**Correção:** Mova a lógica para o DWH/Power Query. Transformar colunas calculadas em colunas do source reduz tamanho do modelo em 30-50% em modelos complexos.

---

### 🟡 `REDUCE_USAGE_OF_CALCULATED_COLUMNS_THAT_USE_THE_RELATED_FUNCTION` — Evite colunas calculadas com RELATED
**Escopo:** Colunas calculadas

**Problema:** Coluna calculada com RELATED está essencialmente duplicando o valor da dim na fato — isso é desnecessário no modelo tabular porque o relacionamento já permite acessar a dim diretamente nas medidas.

**Correção:**
- Se a coluna é usada em slicers/filtros, use a coluna original da dim (o slicer funciona mesmo sem a coluna na fato)
- Se é usada em medidas, substitua por RELATEDTABLE+SUMX ou CALCULATE
- Se é usada em agrupamento visual, reavalie se realmente precisa

**Referência:** [Calculated columns vs calculated tables (SQLBI)](https://www.sqlbi.com/articles/storage-differences-between-calculated-columns-and-calculated-tables/)

---

### 🟡 `REDUCE_USAGE_OF_CALCULATED_TABLES` — Reduza uso de tabelas calculadas
**Escopo:** Tabelas calculadas

**Problema:** Tabelas calculadas são recalculadas em cada refresh e adicionam dívida técnica — se você tem 10 modelos com a mesma tabela calculada, manter sincronizado vira pesadelo.

**Correção:** Mova a lógica pro DWH como uma tabela/view. Exceções válidas: tabelas de parâmetros (What-If), bridges geradas por CROSSJOIN de 2 colunas pequenas.

---

## 11. Além do BPA: performance de DAX e de modelo

O BPA aponta estrutura; a lentidão real aparece no trace. Modelo mental em cinco linhas:

- Toda query passa por dois motores: o **Formula Engine (FE)**, single-thread, que executa a lógica DAX, e o **Storage Engine (SE)**, multi-thread, que lê o VertiPaq mas só sabe aritmética simples, `GROUP BY`, join e agregação.
- Quando o SE não consegue avaliar algo, chama o FE linha a linha (**callback**) e o scan vira single-thread.
- Objetivo de toda otimização: empurrar trabalho para o SE, minimizar scans, eliminar callbacks.
- Sinais no trace (DAX Studio, Performance Analyzer, `trace_operations` do MCP), em ordem de prioridade: `CallbackDataID` → FE% alto com muitos SE queries curtos → vários SE queries no mesmo fato com `WHERE` diferente (fusão quebrada) → materialização grande → paralelismo ≈ 1 (problema de layout de dados, não de DAX).
- Meça sempre: 1 aquecimento + ≥ 2 execuções com cache limpo; sucesso = ganho acima do ruído **e** resultado idêntico.

Os padrões de **medida** (DAX001–DAX020, QRY004) estão com antes/depois em
`../../dax/references/performance-dax.md`. Aqui ficam os padrões de **modelo**, que nenhuma medida resolve:

### MDL001 — Muitos-para-muitos
Quatro layouts, do mais barato ao mais caro: (A) desnormalizar a chave na tabela fato quando a relação é estável; (B) bridge estreita (só as chaves) com filtro unidirecional das duas dimensões para a bridge e da bridge para o fato; (C) chave composta materializada na fonte; (D) relacionamento M2M nativo do engine — o mais simples de criar e o mais caro em scan. Teste (B) antes de aceitar (D).

### MDL005 — Colunas de período pré-calculadas
Flags e chaves de período (`EhAnoAtual`, `EhUltimos12Meses`, `AnoMesChave`) calculadas na fonte ou no Power Query, não em DAX: viram predicado de coluna no SE em vez de lógica no FE. Vale para toda comparação de período que se repete em muitas medidas.

### MDL008 — Sem `SEARCH`/`FIND` em filtro
`SEARCH`/`FIND`/`CONTAINSSTRING` em `FILTER` roda no FE linha a linha. Pré-compute um booleano na fonte (`ContemPromocao`) e filtre a coluna.

### MDL003 — Cardinalidade e tipos
Datetime com hora, GUID, texto livre e `Double` no fato são os maiores consumidores de memória e os scans mais lentos. Ver `dimensional-modeling` (Colunas e tipos) e as regras `AVOID_FLOATING_POINT_DATA_TYPES`, `SPLIT_DATE_AND_TIME`, `REDUCE_USAGE_OF_LONG-LENGTH_COLUMNS_WITH_HIGH_CARDINALITY`.

### MDL007 — Integridade referencial
Chaves no fato sem correspondente na dimensão criam a linha em branco e forçam joins mais caros. Corrija na fonte; verifique com `$SYSTEM.DISCOVER_STORAGE_TABLES` (`RIVIOLATION_COUNT > 0`).

### Direct Lake
Tabelas Delta com **V-Order** ligado e rowgroups entre 1 e 16 milhões de linhas (evite arquivos Parquet minúsculos: muitos rowgroups pequenos = paralelismo ruim e fallback para DirectQuery mais provável). Sem M nas partições (`mode: directLake`); as transformações ficam no lakehouse.
