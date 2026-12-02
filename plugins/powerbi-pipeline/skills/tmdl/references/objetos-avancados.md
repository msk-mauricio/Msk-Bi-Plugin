# TMDL — Objetos avançados (hierarquias, calculation groups, RLS, traduções, perspectivas, calendários, parâmetros, UDFs, Direct Lake)

> Referência da skill `tmdl`. Carregar quando a tarefa envolver um objeto além de
> tabela/coluna/medida/relacionamento/partição M. Exemplos com a nomenclatura D-18 (`fVendas`,
> `dCliente`, `dProduto`, `dVendedor`, `dCalendario`, tabela `Medidas` — D-17) e indentação por
> **tab** — copie os blocos preservando os tabs.

## 0. Antes de começar

| Objeto | Onde fica | `ref` em `model.tmdl`? | `compatibilityLevel` |
|---|---|---|---|
| Hierarquia | dentro da `table`, depois das colunas | não | 1600 |
| Calculation group | `tables/<Nome>.tmdl` (é uma tabela especial) | `ref table` | 1600 |
| Role (RLS) | `roles/<Nome>.tmdl` | `ref role` | 1600 |
| Cultura / tradução | `cultures/<locale>.tmdl` | `ref cultureInfo` | 1600 |
| Perspectiva | `perspectives/<Nome>.tmdl` | `ref perspective` | 1600 |
| Parâmetro (expressão M) | `expressions.tmdl` | não | 1600 |
| Objeto `calendar` | dentro da `table` de datas, depois das hierarquias | não | 1702 |
| DAX UDF (`function`) | `functions.tmdl` | não | 1702 |
| Partição Direct Lake | dentro da `table` + expressão nomeada em `expressions.tmdl` | não | 1600 |

Regras que valem para todos os objetos deste arquivo:

- Descrição sempre com `///` na linha acima do objeto; nunca a propriedade `description:`.
  **Exceção crítica:** `role`, `tablePermission` e `columnPermission` **não aceitam** `///`
  (o motor não suporta `description` nesses objetos e o Desktop rejeita o modelo inteiro) — ver
  SKILL.md § 5.2b.
- Preservar os `lineageTag` existentes; para objetos novos, seguir a convenção vigente do kit
  (skill `dax` § "Tabela dedicada de medidas").
- Nunca autorar anotações `PBI_*` (`PBI_Id`, `PBI_FormatHint`, `PBI_ResultType`, …) — o Desktop
  gera esses metadados internos sozinho.
- Ao criar arquivo novo em `roles/`, `perspectives/` ou `cultures/`, adicionar a linha `ref`
  correspondente em `model.tmdl`; sem ela o objeto simplesmente não é carregado.
- Se o objeto exige `1702`, ajuste `compatibilityLevel` em `database.tmdl` **antes** e habilite a
  preview correspondente no Desktop; a validação de sintaxe é reabrir o PBIP.

## 1. Hierarquias

Declaradas **dentro** da tabela, após as colunas e antes da partição. Cada `level` aponta para uma
coluna existente na mesma tabela; a ordem é do nível mais agregado para o mais fino.

```tmdl
table dProduto

	column Categoria
		dataType: string
		sourceColumn: Categoria

	column Subcategoria
		dataType: string
		sourceColumn: Subcategoria

	column Produto
		dataType: string
		sourceColumn: Produto

	/// Navegação Categoria > Subcategoria > Produto
	hierarchy 'Hierarquia de Produto'

		level Categoria
			column: Categoria

		level Subcategoria
			column: Subcategoria

		level Produto
			column: Produto

	partition dProduto = m
		mode: import
		source =
			let
				Fonte = Sql.Database ( servidorSQL, bancoDados ),
				Produto = Fonte{[Schema = "dbo", Item = "produto"]}[Data]
			in
				Produto
```

- O nome do `level` pode diferir do nome da coluna (`level Mês` → `column: MesNome`).
- Uma tabela pode ter várias hierarquias; não crie hierarquia com um único nível.
- Em `dCalendario`, a hierarquia típica é `Ano > TrimestreNome > MesNome > Data` — as colunas de
  texto precisam de `sortByColumn` (senão os meses ordenam em ordem alfabética).

## 2. Calculation groups

Um calculation group é uma tabela especial: bloco `calculationGroup` (sem nome), uma coluna de
texto homônima à tabela e uma partição do tipo `calculationGroup`.

````tmdl
/// Seleciona a variante temporal de qualquer medida (Atual, YTD, Ano Anterior, Var % AA)
table 'Inteligência de Tempo'

	calculationGroup
		precedence: 10

		calculationItem Atual = SELECTEDMEASURE ()

		calculationItem YTD = ```
				CALCULATE (
					SELECTEDMEASURE (),
					DATESYTD ( dCalendario[Data] )
				)
				```

		calculationItem 'Ano Anterior' = ```
				CALCULATE (
					SELECTEDMEASURE (),
					SAMEPERIODLASTYEAR ( dCalendario[Data] )
				)
				```

		/// Variação % sobre o ano anterior — sobrescreve o formato da medida selecionada
		calculationItem 'Var % AA' = ```
				VAR __Atual = SELECTEDMEASURE ()
				VAR __Anterior =
					CALCULATE ( SELECTEDMEASURE (), SAMEPERIODLASTYEAR ( dCalendario[Data] ) )
				RETURN
					DIVIDE ( __Atual - __Anterior, __Anterior )
				```
			formatStringDefinition = "0.0%"

	column 'Inteligência de Tempo'
		dataType: string
		sourceColumn: Name
		sortByColumn: Ordinal

	column Ordinal
		dataType: int64
		isHidden
		sourceColumn: Ordinal

	partition 'Inteligência de Tempo' = calculationGroup
````

- `calculationGroup` é declarado **sem nome**, um tab abaixo de `table`; cada
  `calculationItem <Nome> = <DAX>` fica um tab abaixo de `calculationGroup`.
- `precedence:` resolve a ordem quando há mais de um calculation group no modelo (maior aplica
  primeiro).
- Para item que muda o formato (percentual sobre medida monetária), use
  `formatStringDefinition = <expressão DAX>` — é expressão DAX, por isso vai com `=` e o valor
  literal fica entre aspas. Não use `formatString:` em itens.
- A coluna homônima é o campo que o usuário arrasta para o slicer; `sourceColumn: Name` e a coluna
  `Ordinal` (oculta, para `sortByColumn`) são o padrão que o Desktop gera.
- A partição é obrigatoriamente `= calculationGroup` (não `= m`, não `= calculated`).
- Adicione `ref table 'Inteligência de Tempo'` em `model.tmdl`.

## 3. Roles (RLS)

Cada role é um arquivo em `roles/<Nome>.tmdl`. O filtro é uma expressão DAX por tabela.

> **Regra SKILL.md § 5.2b (bug real Vale Verde, 2026-07-29):** nenhum comentário `///` imediatamente
> antes de `role`, `tablePermission` ou `columnPermission` — vira `description`, que esses objetos
> não suportam, e o Desktop recusa carregar o modelo inteiro (`Property 'description' is unknown…`).
> O racional de cada role (ex.: "gerentes regionais enxergam apenas a própria região") vai em
> markdown — `DECISIONS.md` / dicionário de dados —, nunca dentro do arquivo de role.

````tmdl
role 'Gerente Regional Sul'
	modelPermission: read

	tablePermission fVendas = [Regiao] = "Sul"
````

Role dinâmica (um filtro por tabela; DAX multi-linha entre triple backticks). Racional — "cada
vendedor enxerga só as próprias vendas, pelo e-mail de login" — registrado no `DECISIONS.md`:

````tmdl
role Vendedor
	modelPermission: read

	tablePermission dVendedor = ```
			[Email] = USERPRINCIPALNAME ()
			```
````

- `role <Nome>` no topo do arquivo, **sem `///` acima** (§ 5.2b); `modelPermission: read` é obrigatório (`readRefresh` só quando
  o usuário também pode atualizar).
- `tablePermission <Tabela> = <filtro DAX>` — uma linha por tabela; várias tabelas na mesma role.
  O filtro propaga pelos relacionamentos (filtrar `dVendedor` filtra `fVendas`).
- Em `model.tmdl`, adicionar `ref role <Nome>` (com aspas simples se houver espaço).
- **Nunca** incluir a anotação `PBI_Id` em roles novas; membros são atribuídos no serviço, não no
  TMDL.
- Antes de criar, leia as roles existentes e siga o padrão delas. Teste no Desktop em
  *Modelagem > Exibir como*.
- Não use `USERELATIONSHIP()` em medidas sobre tabela que tem `tablePermission` — o motor bloqueia.

## 4. Culturas e traduções

O Desktop sempre gera `cultures/pt-BR.tmdl` para a cultura do modelo, contendo apenas
`linguisticMetadata` (Q&A) — **não edite** esse bloco. Traduções para outros idiomas são arquivos
adicionais:

```tmdl
cultureInfo en-US

	translations
		model Model
			table fVendas
				caption: Sales

				column ValorLiquido
					caption: Net Amount

			table Medidas
				measure 'Receita Líquida'
					caption: Net Revenue
					description: Net revenue after returns and discounts
```

- `cultureInfo <locale>` no topo; aninhamento `translations` → `model Model` → `table` →
  `column`/`measure`/`hierarchy`.
- `caption:` traduz o nome exibido; `description:` traduz a descrição (tooltip) — é o único lugar
  em que `description:` aparece como propriedade em TMDL.
- Em `model.tmdl`, adicionar `ref cultureInfo en-US`.
- Não autorar `linguisticMetadata` — é gerenciado automaticamente.
- Relatórios PBIR referenciam o nome físico (`Entity`/`queryRef`), não o `caption`; traduzir não
  quebra visuais.

## 5. Perspectivas

Cada perspectiva é um arquivo em `perspectives/<Nome>.tmdl`. Define um subconjunto do modelo
(usado por "Personalizar visuais", Excel e ferramentas externas).

```tmdl
/// Visão comercial: vendas, clientes e medidas principais
perspective Comercial

	perspectiveTable fVendas
		includeAll

	perspectiveTable dCliente
		perspectiveColumn Cliente
		perspectiveColumn Segmento

	perspectiveTable Medidas
		perspectiveMeasure 'Receita Líquida'
		perspectiveMeasure 'Ticket Médio'
```

- `perspectiveTable <Tabela>` lista cada tabela incluída; `includeAll` traz todas as colunas,
  medidas e hierarquias; senão liste `perspectiveColumn` / `perspectiveMeasure` /
  `perspectiveHierarchy` uma a uma.
- Em `model.tmdl`, adicionar `ref perspective <Nome>`.
- Renomear coluna/medida exige atualizar a perspectiva — entra na busca de dependências.

## 6. Objetos `calendar` (exige `compatibilityLevel: 1702`)

Complementam a tabela de datas marcada (`dataCategory: Time` + `isKey` continuam obrigatórios)
declarando quais colunas representam cada unidade de tempo — base da inteligência de tempo
baseada em calendário. Declarados dentro da tabela, depois das hierarquias.

```tmdl
table dCalendario
	dataCategory: Time

	column Data
		isKey
		dataType: dateTime
		formatString: dd/MM/yyyy
		summarizeBy: none
		sourceColumn: Data

	column Ano
		dataType: int64
		summarizeBy: none
		sourceColumn: Ano

	column AnoMesNum
		dataType: int64
		isHidden
		summarizeBy: none
		sourceColumn: AnoMesNum

	column MesNome
		dataType: string
		sortByColumn: AnoMesNum
		sourceColumn: MesNome

	/// Calendário gregoriano padrão do modelo
	calendar 'Calendário Gregoriano'

		calendarColumnGroup = year
			primaryColumn: Ano

		calendarColumnGroup = month
			primaryColumn: AnoMesNum
			associatedColumn: MesNome

		calendarColumnGroup = date
			primaryColumn: Data
```

- `calendarColumnGroup = <unidade>` aceita `year`, `semester`, `quarter`, `month`, `week`, `date` e
  formas compostas (`monthOfYear`, `dayOfWeek`, …).
- `primaryColumn:` é a coluna numérica/única da unidade (ex.: `AnoMesNum` = 202601);
  `associatedColumn:` são as colunas de exibição ligadas a ela (pode repetir a linha).
- Pré-requisitos: `database.tmdl` com `compatibilityLevel: 1702` e a preview de inteligência de
  tempo por calendário habilitada no Desktop. Sem isso, o PBIP não abre.

## 7. Parâmetros do Power Query

Parâmetros são expressões nomeadas em `expressions.tmdl` com o `meta` que o Desktop reconhece
(nomes em camelCase, convenção da skill `power-query-m`):

```tmdl
expression servidorSQL = "sql-servidor-01.empresa.com.br" meta [IsParameterQuery=true, Type="Text", IsParameterQueryRequired=true]
	queryGroup: Parâmetros

expression bancoDados = "dw_vendas" meta [IsParameterQuery=true, Type="Text", IsParameterQueryRequired=true]
	queryGroup: Parâmetros

expression dataInicial = #date(2024, 1, 1) meta [IsParameterQuery=true, Type="Date", IsParameterQueryRequired=true]
	queryGroup: Parâmetros
```

- `Type` aceita `Text`, `Number`, `Date`, `DateTime`, `Logical`, `Any`; o valor segue a sintaxe M
  do tipo (`"texto"`, `10`, `#date(...)`).
- `queryGroup:` é opcional (pasta no editor do Power Query); omita se o modelo não usa grupos.
- Nas partições, referencie pelo nome: `Sql.Database ( servidorSQL, bancoDados )` — ou
  `#"servidorSQL"` quando o nome tiver espaço.
- Lista de valores: `meta [IsParameterQuery=true, List={"Sul", "Norte"}, DefaultValue="Sul", Type="Text", IsParameterQueryRequired=true]`.
- Se existir `.pbi/unappliedChanges.json`, não altere parâmetros sem antes aplicar/descartar as
  mudanças pendentes no Desktop (`references/edicao-avancada.md` § 1).

## 8. DAX UDFs (`functions.tmdl`, exige `compatibilityLevel: 1702`)

Funções DAX definidas pelo usuário ficam no arquivo de raiz `functions.tmdl` (não dentro de
tabela). Cada `function` é uma expressão lambda: `( parâmetros ) => corpo`.

````tmdl
/// Variação percentual entre o valor atual e o anterior; BLANK quando o anterior é zero
function VariacaoPct = ```
		( atual : Scalar Numeric, anterior : Scalar Numeric ) =>
			DIVIDE ( atual - anterior, anterior )
		```

/// Avalia qualquer expressão escalar no mesmo período do ano anterior
function ValorAnoAnterior = ```
		( expressao : Scalar Numeric Expr, colunaData : ColumnRef ) =>
			CALCULATE ( expressao, SAMEPERIODLASTYEAR ( colunaData ) )
		```

/// Top N produtos pela medida informada (tabela para usar em CALCULATE)
function TopProdutos = ```
		( quantidade : Scalar Int64, medida : MeasureRef ) =>
			TOPN ( quantidade, VALUES ( dProduto[IdProduto] ), medida, DESC )
		```
````

Uso nas medidas de `Medidas.tmdl`:

````tmdl
measure 'Var % Receita AA' = ```
		VariacaoPct ( [Receita Líquida], ValorAnoAnterior ( [Receita Líquida], dCalendario[Data] ) )
		```
	formatString: +0.0%;-0.0%
	displayFolder: 06. Tempo

measure 'Receita Top 3 Produtos' = ```
		CALCULATE ( [Receita Líquida], TopProdutos ( 3, [Receita Líquida] ) )
		```
	formatString: R$ #,0.00
	displayFolder: 07. Rankings
````

Sintaxe de parâmetro: `nome : Tipo [Subtipo] [Val|Expr]` — tudo opcional além do nome.

| Tipo | Significado |
|---|---|
| `AnyVal` | escalar ou tabela (padrão quando o tipo é omitido) |
| `Scalar` | um único valor; aceita subtipo `Int64`, `Decimal`, `Double`, `String`, `DateTime`, `Boolean`, `Numeric`, `Variant` |
| `Table` | expressão de tabela |
| `AnyRef` | referência direta a objeto do modelo sem pré-avaliação (`'Tabela'[Coluna]`, `'Tabela'`, `[Medida]`, calendário) — para passar a `CALCULATE`, `TREATAS`, `SAMEPERIODLASTYEAR` |
| `MeasureRef` / `ColumnRef` / `TableRef` / `CalendarRef` | referência tipada a medida / coluna / tabela / calendário |

Modos de avaliação:

- `Val` (padrão): o argumento é avaliado no ponto da chamada e o valor entra no corpo.
- `Expr`: a expressão bruta é substituída no corpo e reavaliada nos contextos internos
  (`CALCULATE`, `FILTER`, iteradores). Use quando o argumento precisa reagir à transição de
  contexto — é o caso de `ValorAnoAnterior`: sem `Expr`, `[Receita Líquida]` seria calculada
  antes do filtro de ano anterior.

Boas práticas:

- Declare tipo (e subtipo, quando útil) em todo parâmetro — facilita validação e leitura.
- `Expr` só quando necessário; no resto, deixe o padrão `Val`.
- Uma função = um propósito; `VAR __x` dentro do corpo para quebrar lógica complexa.
- Trate `BLANK()` e tabelas vazias no corpo.
- Teste antes de usar em medida: `EVALUATE { VariacaoPct ( 120, 100 ) }` via `pbi dax execute --file`
  ou MCP; `EVALUATE INFO.FUNCTIONS()` lista as funções carregadas.
- Pré-requisitos: `database.tmdl` com `compatibilityLevel: 1702` e a preview de DAX UDFs
  habilitada no Desktop.

## 9. Direct Lake

Modelo Direct Lake lê tabelas Delta do OneLake (Fabric) sem importar. A diferença para Import é
só a partição: tipo `entity`, `mode: directLake`, **sem M** — todas as partições apontam para uma
expressão nomeada compartilhada que define a conexão.

Em `expressions.tmdl` (uma única expressão para o modelo inteiro):

```tmdl
/// Conexão com o lakehouse do projeto no OneLake
expression 'DirectLake - Lakehouse' =
		let
			Fonte = AzureStorage.DataLake("https://onelake.dfs.fabric.microsoft.com/<workspaceId>/<lakehouseId>", [HierarchicalNavigation=true])
		in
			Fonte
```

Em `tables/fVendas.tmdl`:

```tmdl
/// Fato de vendas lido diretamente da tabela Delta vendas
table fVendas

	column IdCliente
		dataType: int64
		isHidden
		summarizeBy: none
		sourceColumn: id_cliente

	column DataEmissao
		dataType: dateTime
		formatString: dd/MM/yyyy
		summarizeBy: none
		sourceColumn: data_emissao

	column ValorLiquido
		dataType: decimal
		summarizeBy: sum
		sourceColumn: valor_liquido

	partition fVendas = entity
		mode: directLake
		source
			entityName: vendas
			schemaName: dbo
			expressionSource: 'DirectLake - Lakehouse'
```

Regras:

- Crie a expressão nomeada **antes** das tabelas; use o conector `AzureStorage.DataLake` (não
  `Sql.Database`, salvo pedido explícito).
- `source` da partição **não tem `=`** — é um bloco com `entityName` (nome da tabela Delta),
  `schemaName` (opcional, se o lakehouse usa schemas) e `expressionSource` (nome da expressão).
- Não coloque expressão M em partição `entity`; não misture partições `m` e `entity` na mesma
  tabela.
- Declare as colunas normalmente, mapeando `sourceColumn` para o nome físico no lakehouse
  (snake_case é comum) e `dataType` compatível com o tipo Delta.
- Colunas `binary` **não são suportadas** — deixe-as fora do modelo.
- Medidas, relacionamentos, roles e o restante seguem as mesmas regras de um modelo Import (e as
  medidas continuam em `Medidas` — D-17).
- A validação acontece no serviço (Fabric): o Desktop abre o PBIP, mas os dados só carregam ao
  publicar no workspace com acesso ao lakehouse.
