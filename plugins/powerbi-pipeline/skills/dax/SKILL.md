---
name: dax
description: "Skill para criação, revisão, documentação e otimização de medidas DAX em Power BI: KPIs, inteligência de tempo (YTD, ano anterior, média móvel), variação %, atingimento de meta, ranking, tabela dedicada de medidas em TMDL, queries DAX de validação e DAX UDFs. Gatilhos: 'cria a medida', 'medida DAX', 'otimiza esse DAX', 'medida lenta', 'formatString', 'displayFolder'."
---

# Skill: DAX

## Quando usar
Use para criar ou revisar medidas, expressões DAX, KPIs, cálculos de tempo, metas, variações, ranking e medidas auxiliares. A orquestração da Fase 4 (matriz de viabilidade, Gates 4a/4b) está no agente `04-dax-specialist` — esta skill cobre o **como** escrever as medidas.

> **Preferência de plugin:** para autoria via CLI, prefira a skill `power-bi-dax` quando disponível. Regra crítica: DAX multi-linha (VAR/RETURN) não pode ser passado via `-e`; use `--file` ou stdin.

Ferramentas alternativas (quando `power-bi-dax` não estiver disponível):
- **pbi-cli:** `pbi connect` no modelo aberto no Desktop e `pbi dax execute --file consulta.dax` (mesma regra: multi-linha, `DEFINE` — nunca via `-e`).
- **MCP `powerbi-modeling-mcp`** (skill `pbi-connect`): `measure_operations` para criar/alterar medidas, `dax_query_operations` para executar queries.
- **Sem conexão:** edite o `.tmdl` diretamente (skill `tmdl`) e valide no Desktop (skill `desktop-bridge` no Gate 4b).

## Princípios de criação

0. **Tabela dedicada de medidas** — nunca crie medidas soltas em tabelas de fato/dimensão. Ao criar a primeira medida do modelo, crie uma tabela calculada vazia chamada `Medidas` (uma única vez) e insira todas as medidas do modelo nela, independente de qual tabela fornece as colunas usadas na fórmula. Ver § "Tabela dedicada de medidas" abaixo para a sintaxe TMDL exata.
1. **Medidas base antes de derivadas** — `[Receita Líquida]` antes de `[Ticket Médio]`; derivadas referenciam medidas, nunca repetem lógica.
2. **`DIVIDE()` em toda divisão** — nunca `/` direto; evita erro de divisão por zero. **Exceção (performance):** dentro de iteradores (`SUMX`/`AVERAGEX`), `DIVIDE` gera `CallbackDataID` (cai para o formula engine linha a linha); ali use `/` quando o denominador for garantidamente ≠ 0 ou as linhas já estiverem filtradas — e documente a garantia (ver `references/performance-dax.md` DAX018).
3. **Variáveis (`VAR`) para legibilidade e performance** — armazene expressões repetidas ou caras em variáveis com nomes descritivos, sempre com prefixo `__` (D-18): `__PascalCase` para escalares (`VAR __ValorAnterior`), `__camelCase` para tabelas/listas (`VAR __windowTresMeses`). (A Microsoft usa `_` simples; o `__` evita colisão com nomes de colunas e medidas.)
4. **Nome orientado ao negócio** — sem prefixos técnicos (`med_`, `calc_`); ver `AGENTS.md` § Convenções.
5. **Sempre com `formatString`** — moeda `"R$ #,0.00"`, percentual `"0.0%"`, inteiro `"#,0"`. **Com aspas externas** (padrão do kit). Projetos reais já tiveram problema com a forma sem aspas — não remover as aspas de format strings existentes.
6. **Sempre em display folder** — pastas numeradas: `01. Vendas`, `02. Quantidade`, `03. Margem`, `04. Ticket Médio`, `05. Metas`, `06. Tempo`, `07. Rankings`, `99. Técnicas` (lista completa na skill `tmdl`, `references/boas-praticas-modelo.md` § 1.4).
7. **Descrição (`///`) em toda medida relevante** — na linha anterior à medida; a fórmula de negócio em uma frase.
8. **Rastreabilidade** — nenhuma medida sem requisito aprovado, pergunta de negócio e linha na matriz de rastreabilidade.

## Sintaxe TMDL de medida (formato do kit)

TMDL usa TAB. A expressão vai entre triple backticks (abertura na linha do `=`, fechamento em linha própria, DAX dois níveis abaixo de `measure`); as propriedades ficam **um** nível abaixo — nunca no mesmo nível da expressão. TMDL não tem comentários de linha nem de bloco: só `///` (descrição) antes do objeto. Preserve os `lineageTag` existentes e **omita** `lineageTag` em objetos novos (o Desktop gera no primeiro save).

````tmdl
/// Receita líquida total considerando devoluções e descontos comerciais.
measure 'Receita Líquida' = ```
		SUM ( fVendas[ValorLiquido] )
		```
	formatString: "R$ #,0.00"
	displayFolder: 01. Vendas
````

Medida derivada com variáveis:

````tmdl
/// Ticket médio por pedido: receita líquida dividida pela quantidade de pedidos.
measure 'Ticket Médio' = ```
		VAR __Receita = [Receita Líquida]
		VAR __Pedidos = [Quantidade de Pedidos]
		RETURN
			DIVIDE ( __Receita, __Pedidos )
		```
	formatString: "R$ #,0.00"
	displayFolder: 04. Ticket Médio
````

Antes de escrever a expressão, **leia o `.tmdl` da tabela de origem** para confirmar os nomes exatos das colunas (`sourceColumn:` pode divergir do que se assume) — nome errado = erro DAX no Desktop.

## Tabela dedicada de medidas (`Medidas`)

Todo modelo deve ter uma única tabela calculada, vazia, chamada `Medidas`, que serve só de "casa" organizacional para todas as medidas do projeto — nenhuma medida deve ficar solta em tabelas de fato/dimensão. Isso separa cálculos de dados no painel de campos e facilita a navegação em modelos com muitas medidas.

Criar **uma vez só**, na primeira medida do projeto (não recriar por fase/tabela):

```tmdl
table Medidas

	measure 'Receita Líquida' =
			SUM ( fVendas[ValorLiquido] )
		formatString: "R$ #,0.00"
		displayFolder: 01. Vendas

	column Medidas
		isHidden
		summarizeBy: sum
		isNameInferred
		sourceColumn: [Medidas]

		annotation SummarizationSetBy = Automatic

	partition Medidas = calculated
		mode: import
		source =
				SELECTCOLUMNS ( { 1 }, "Medidas", ''[Value] )
```

As demais medidas do modelo entram no mesmo bloco, uma após a outra, agrupadas por `displayFolder` (entre a última medida e `column Medidas`). **Não** coloque comentário `/* … */` ou `//` como marcador no arquivo — TMDL não tem comentários e o arquivo deixa de carregar. Adicione `ref table Medidas` em `model.tmdl`.

Pontos de atenção (sintaxe de tabela calculada — ver skill `tmdl`/`pbip:tmdl` para o padrão geral):
- A coluna dummy (`column Medidas`) usa `sourceColumn: [Medidas]` **com colchetes** (sintaxe de referência DAX, obrigatória em colunas de tabela calculada — `sourceColumn` sem colchetes falha ao carregar no Power BI Desktop) e fica `isHidden` — ela nunca aparece para o usuário final, existe só para a tabela ter uma coluna válida.
- `SELECTCOLUMNS ( { 1 }, "Medidas", ''[Value] )` produz uma tabela de 1 linha/1 coluna descartável — o conteúdo não importa, só a existência da tabela para hospedar medidas.
- Todas as medidas do modelo (de qualquer fato/dimensão referenciada na fórmula) entram em `table Medidas`, nunca na tabela de origem dos dados.

> ⚖️ Para modelos que alimentarão Copilot ou Data Agents, a Microsoft recomenda distribuir as medidas pelas tabelas de origem (a tabela hospedeira vira contexto semântico). No kit, **D-17 prevalece** (tabela única `Medidas`); desviar disso exige nova decisão registrada no `DECISIONS.md`.

## Padrões comuns da Fase 4

- **Inteligência de tempo:** exige `dCalendario` marcada como tabela de datas (D-19 — `dataCategory: Time` + `isKey`, ver skill `tmdl` § 5.2); padrões `TOTALYTD ( [Receita Líquida], dCalendario[Data] )`; ano anterior `CALCULATE ( [Receita Líquida], DATEADD ( dCalendario[Data], -1, YEAR ) )`; média móvel com `DATESINPERIOD`.
- **Variação %:** `DIVIDE ( [Atual] - [Anterior], [Anterior] )` com formatString `+0.0%;-0.0%`.
- **Atingimento de meta:** `DIVIDE ( [Realizado], [Meta] )` — meta normalmente em `fMetas` com granularidade documentada (vendedor × mês, por exemplo).
- **Ranking:** `RANKX ( ALL ( dTabela[Coluna] ), [Medida] )` — atenção ao contexto de filtro.

## Regras de query DAX (validação — `--file`, MCP ou `desktop-bridge`)

```dax
DEFINE
	MEASURE 'Medidas'[Receita 12M] =
		CALCULATE (
			[Receita Líquida],
			DATESINPERIOD ( dCalendario[Data], MAX ( dCalendario[Data] ), -12, MONTH )
		)
EVALUATE
SUMMARIZECOLUMNS (
	dProduto[Categoria],
	KEEPFILTERS ( dCalendario[Ano] = 2025 ),
	"Receita 12M", [Receita 12M]
)
ORDER BY dProduto[Categoria]
```

- Um único bloco `DEFINE`; definições separadas por quebra de linha.
- `DEFINE MEASURE` sempre qualificado (`'Medidas'[X]`; a tabela precisa existir); no uso, só `[X]`.
- `ORDER BY` sempre que o `EVALUATE` retornar várias linhas.
- Filtro booleano em `CALCULATE` não pode referenciar medida (guarde em `VAR` e compare com a variável) nem colunas de duas tabelas.
- `DATESINPERIOD ( …, -12, MONTH )` para 12 meses (não `-11`).
- `GROUPBY` só sobre variável de tabela, com `CURRENTGROUP()` nas agregações.
- `REMOVEFILTERS()` em vez de `ALL()` quando a intenção é remover filtros.
- `KEEPFILTERS ( coluna = valor )` como forma padrão de predicado em `CALCULATE`.
- Colunas sempre qualificadas com a tabela; medidas nunca (`[Receita Líquida]`).

## Funções definidas pelo usuário (UDF)

Sintaxe: `( p : Tipo [Subtipo] [Val|Expr] ) => corpo`. Tipos: `AnyVal` (padrão) | `Scalar` | `Table` | `AnyRef` | `MeasureRef` | `ColumnRef` | `TableRef` | `CalendarRef`. Subtipos escalares: `Int64 | Decimal | Double | String | DateTime | Boolean | Numeric | Variant`. Modo `Val` (padrão) avalia o argumento na chamada; `Expr` substitui a expressão crua e a re-avalia no contexto interno — necessário quando o parâmetro entra em `CALCULATE ( expr, SAMEPERIODLASTYEAR ( col ) )` ou em iteradores.

Declaração em `definition/functions.tmdl` (arquivo de raiz; exige `compatibilityLevel: 1702` em `database.tmdl` — ver skill `tmdl`, `references/objetos-avancados.md` § 8). Adotar UDF num projeto é decisão técnica: registrar no `DECISIONS.md`.

````tmdl
/// Variação % entre o valor atual e o mesmo período do ano anterior.
function VariacaoAnual = ```
		( valor : Scalar Numeric Expr, coluna : ColumnRef ) =>
			VAR __Atual = valor
			VAR __Anterior = CALCULATE ( valor, SAMEPERIODLASTYEAR ( coluna ) )
			RETURN
				DIVIDE ( __Atual - __Anterior, __Anterior )
		```
````

Uso: `VariacaoAnual ( [Receita Líquida], dCalendario[Data] )`. Para testar antes de gravar, declare `DEFINE FUNCTION VariacaoAnual = ( … ) => …` numa query. Cada UDF com um único propósito; trate `BLANK()` e tabela vazia no corpo.

## Checklist de revisão de medida

- [ ] Deriva de requisito aprovado (KPI 🟢/🟡 na matriz de viabilidade)?
- [ ] Reaproveita medidas base (sem lógica duplicada)?
- [ ] Usa `DIVIDE` (fora de iteradores) e variáveis `__` onde cabe?
- [ ] `formatString` (com aspas externas) e `displayFolder` definidos?
- [ ] Descrição `///` presente (se medida relevante)?
- [ ] Colunas referenciadas existem no TMDL (conferido, não assumido)?
- [ ] Executada sem erro e com valor plausível (`EVALUATE { [Medida] }` via `power-bi-dax`/`--file`, MCP ou `desktop-bridge`; `EVALUATE INFO.MEASURES()` sem `ErrorMessage`)?
- [ ] Linha da matriz de rastreabilidade atualizada?

## Otimização de DAX (uso secundário)

Ao revisar medidas existentes com problema de performance:

1. **Análise:** identifique transições de contexto em iteradores, expressões repetidas sem `VAR`, filtros complexos que poderiam ser expressões de tabela, funções subótimas (`COUNT` → `COUNTROWS`, `VALUES` → `SELECTEDVALUE` para valor único).
2. **Estratégia:** mova cálculos repetidos para variáveis; minimize `CALCULATE` aninhado; prefira filtrar colunas a filtrar tabelas inteiras.
3. **Entrega:** apresente a fórmula original, a otimizada, e a justificativa de cada mudança com impacto esperado; preserve o comportamento de `BLANK()`.
4. **Validação:** recomende teste comparativo (mesmos filtros, mesmos totais) no Power BI Desktop antes de substituir.

Exemplos antes/depois e protocolo completo em `references/performance-dax.md`.

**Modelo mental.** Toda query passa por dois motores: o **Formula Engine (FE)**, single-thread, que executa toda a lógica DAX (medidas, `IF`, transições de contexto), e o **Storage Engine (SE)**, multi-thread, que lê o VertiPaq mas só sabe aritmética básica, `GROUP BY`, `LEFT OUTER JOIN` e agregações simples. Quando o SE não consegue avaliar algo, chama o FE linha a linha (**callback**) e o scan vira single-thread. Objetivo: **empurrar trabalho para o SE, minimizar scans, eliminar callbacks.**

**Sinais no trace** (DAX Studio, Performance Analyzer ou `trace_operations` do MCP), em ordem de prioridade:
1. `CallbackDataID` / `EncodeCallback` no SE → corrigir primeiro (DAX007, DAX008, DAX018).
2. FE% alto com muitos SE queries curtos → transições de contexto, expressões repetidas.
3. Muitos SE queries no mesmo fato (mesmo join, `WHERE` diferente) → fusão quebrada (DAX019/020).
4. Materialização grande (linhas SE ≫ resultado; scan sem `WHERE`) → filtro no FE em vez do SE.
5. Paralelismo ≈ 1 em scan lento → layout de dados (cardinalidade, segmentos), não DAX (skill `dimensional-modeling`).

**Catálogo** (cada linha é uma hipótese: aplique, meça, valide):

| Código | Padrão |
|---|---|
| DAX001 | Predicado de coluna (`KEEPFILTERS ( dProduto[Categoria] = "Bebidas" )`) em vez de `FILTER ( tabela, … )`; separar `&&` em argumentos distintos |
| DAX003 | Cachear medida/expressão repetida em `VAR`; iterações repetidas sobre a mesma medida → `SUMMARIZECOLUMNS` numa variável |
| DAX007 | `INT ( cond )` em vez de `IF ( cond, 1, 0 )`; contagem condicional → `CALCULATE ( COUNTROWS ( fVendas ), pred )` em vez de `SUMX ( IF … )` |
| DAX008/015 | Iterar `VALUES ( chave )` no menor grão, não a tabela inteira; remover a transição de contexto quando a coluna basta |
| DAX012 | `ALLEXCEPT` só quando a coluna preservada está filtrada diretamente; senão `REMOVEFILTERS ( tabela )` + `VALUES ( coluna )` |
| DAX018 | `/` dentro de iterador (denominador garantido ≠ 0 ou pré-filtrado); `DIVIDE` ali gera callback |
| DAX019/020 | Time intelligence uma vez, na medida combinadora; medidas base e de fatia sem `DATESYTD`/`DATEADD` |
| QRY004 | `+0` / `COALESCE ( …, 0 )` força todas as combinações do `SUMMARIZECOLUMNS`; se precisar de zero, condicione a `NOT ISEMPTY ( fVendas )` |

`SUMMARIZECOLUMNS` é suportado dentro de medidas — prefira-o a `ADDCOLUMNS ( VALUES ( … ), … )`.

**Protocolo de validação:** 1 execução de aquecimento + ≥ 2 execuções com cache do SE limpo; use a menor duração válida. Altere só a definição da medida, nunca o `EVALUATE`. Sucesso = ganho acima do ruído entre execuções **e** resultado idêntico (mesmas linhas, colunas e valores). Resultado diferente = semântica mudou → reverta. Otimização de medida já aprovada no Gate 4b é alteração rastreável: registrar no handoff (o orquestrador grava o CHANGELOG.md).
