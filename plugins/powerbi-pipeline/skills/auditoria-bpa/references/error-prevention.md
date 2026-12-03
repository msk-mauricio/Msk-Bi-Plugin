# Regras de Error Prevention

8 regras focadas em prevenção de erros que impedem o deploy ou geram falhas em runtime. Todas têm severity alta porque resultam em modelo quebrado ou não-processável.

## Sumário

1. [Integridade de objetos obrigatórios](#1-integridade-de-objetos-obrigatórios)
2. [Relacionamentos e tipos de dados](#2-relacionamentos-e-tipos-de-dados)
3. [Partições e data sources](#3-partições-e-data-sources)
4. [USERELATIONSHIP e RLS](#4-userelationship-e-rls)
5. [Caracteres inválidos em nomes e descrições](#5-caracteres-inválidos-em-nomes-e-descrições)
6. [IsAvailableInMDX quando necessário](#6-isavailableinmdx-quando-necessário)

---

## 1. Integridade de objetos obrigatórios

### 🔴 `DATA_COLUMNS_MUST_HAVE_A_SOURCE_COLUMN` — Colunas de dados devem ter source column
**Escopo:** Colunas de dados

**Problema:** Uma coluna do tipo DataColumn (não calculada) sem `SourceColumn` definido vai quebrar no refresh. O engine não sabe de onde buscar o valor.

**Causas comuns:**
- Renomeação incorreta via XMLA que removeu a referência
- Erro de script/TMDL manual
- Merge de modelos que deixou dangling reference

**Correção:** Defina o SourceColumn no .tmdl ou via Tabular Editor:
```tmdl
column Valor
    dataType: decimal
    sourceColumn: ValorTotal
    summarizeBy: sum
```
A linha `sourceColumn:` é a que deve estar presente. Não escreva comentários `//` dentro do .tmdl — TMDL só aceita `///` (descrição) na linha acima do objeto; um `//` inline quebra o parse.

---

### 🔴 `EXPRESSION_RELIANT_OBJECTS_MUST_HAVE_AN_EXPRESSION` — Objetos que dependem de expressão devem ter expressão
**Escopo:** Medidas, colunas calculadas, calculation items

**Problema:** Medida, coluna calculada ou calculation item com expressão vazia não retorna nada e pode aparecer em branco nos visuais, confundindo usuários finais.

**Correção:** Preencha a expressão DAX. Se o objeto está "em desenvolvimento", esconda-o ou prefixe o nome com `_WIP` até estar pronto, em vez de deixar sem expressão.

---

## 2. Relacionamentos e tipos de dados

### 🔴 `RELATIONSHIP_COLUMNS_SAME_DATA_TYPE` — Colunas de relacionamento devem ser do mesmo tipo
**Escopo:** Relacionamentos

**Problema:** Relacionamento entre colunas de tipos diferentes (ex.: `Int64` ↔ `String`) tem comportamento imprevisível — o engine precisa fazer conversão em cada avaliação de filtro, o que pode:
- Degradar performance severamente
- Gerar mismatches quando a string tem espaços, zeros à esquerda, etc.
- Falhar silenciosamente em certos cenários

**Correção:** Alinhe o tipo em ambos os lados. Idealmente os dois lados em `Int64` (veja também a regra `RELATIONSHIP_COLUMNS_SHOULD_BE_OF_INTEGER_DATA_TYPE` em Formatting). Se precisar manter String em um lado, converta o outro no Power Query.

---

## 3. Partições e data sources

### 🟡 `AVOID_STRUCTURED_DATA_SOURCES_WITH_PROVIDER_PARTITIONS` — Evite data sources estruturados com partições provider
**Escopo:** Partições

**Problema:** Power BI Service não suporta partições "legacy/provider" que referenciam data sources estruturados. O modelo até pode ser criado localmente, mas vai falhar no deploy ao serviço.

**Detalhe técnico:** Partições devem usar M-language (query: m) quando data source é estruturado. Ou usar provider data source quando é provider.

**Correção:**
- Se partição deve ficar provider: converta o data source para provider (Legacy) via script no Tabular Editor
- Se data source deve ficar estruturado: mude a partição para M-language

**Referências:**
- [Data source declaration (Microsoft)](https://docs.microsoft.com/power-bi/admin/service-premium-connect-tools#data-source-declaration)
- [Convert data sources (Elegant BI)](https://www.elegantbi.com/post/convertdatasources)

---

## 4. USERELATIONSHIP e RLS

### 🔴 `AVOID_THE_USERELATIONSHIP_FUNCTION_AND_RLS_AGAINST_THE_SAME_TABLE` — Não use USERELATIONSHIP + RLS na mesma tabela
**Escopo:** Tabelas

**Problema:** É uma limitação conhecida do engine Tabular: você não pode ativar um relacionamento inativo em uma medida (via USERELATIONSHIP) E aplicar RLS na mesma tabela. O visual vai gerar erro ao renderizar.

**Correção (alternativas):**

**Opção 1:** `CROSSFILTER` em vez de `USERELATIONSHIP`. Serve quando o relacionamento inativo já existe e o que você quer é ligá-lo só dentro da medida — `CROSSFILTER` altera a direção/ativação do filtro sem conflitar com RLS:
```dax
// Em vez de:
Vendas por Data de Envio =
CALCULATE (
    [Receita Líquida],
    USERELATIONSHIP ( fVendas[DataEnvio], dCalendario[Data] )
)

// Use:
Vendas por Data de Envio =
CALCULATE (
    [Receita Líquida],
    CROSSFILTER ( fVendas[DataVenda], dCalendario[Data], NONE ),
    CROSSFILTER ( fVendas[DataEnvio], dCalendario[Data], ONEWAY )
)
```
Desliga o relacionamento ativo (`NONE`) e liga o inativo (`ONEWAY`) só no escopo da medida.

**Opção 2:** Dimensão role-playing — replique o calendário como `dCalendarioEnvio` (ligada a `fVendas[DataEnvio]`) e filtre diretamente por ela; ou, sem duplicar a tabela, transfira o filtro com `TREATAS`:
```dax
Vendas por Data de Envio =
CALCULATE (
    [Receita Líquida],
    REMOVEFILTERS ( dCalendario ),
    TREATAS ( VALUES ( dCalendario[Data] ), fVendas[DataEnvio] )
)
```

**Referência:** [USERELATIONSHIP and tabular row security (Chris Webb)](https://blog.crossjoin.co.uk/2013/05/10/userelationship-and-tabular-row-security/)

---

## 5. Caracteres inválidos em nomes e descrições

### 🔴 `AVOID_INVALID_NAME_CHARACTERS` — Evite caracteres inválidos em nomes
**Escopo:** Tabelas, medidas, hierarquias, perspectivas, partições, colunas, roles, calculation groups, calculation items

**Problema:** Caracteres de controle (tab, line break, carriage return, etc.) em nomes de objetos causam erro no deploy. Geralmente são introduzidos por copy/paste acidental.

**Detecção:** procura por `char(9)` (tab), `char(10)` (LF), `char(13)` (CR) nos nomes.

**Correção:** A regra tem fix automático — substitui o caractere de controle por espaço. No Tabular Editor, rode via BPA Advanced Edit ou reescreva o nome manualmente.

---

### 🔴 `AVOID_INVALID_DESCRIPTION_CHARACTERS` — Evite caracteres inválidos em descrições
**Escopo:** Todos os objetos com descrição

**Problema:** Igual à regra anterior, mas aplicada ao campo `Description`.

**Correção:** Mesmo fix — substituir caracteres de controle por espaço. Descrições costumam ser coladas de documentação Word/Notion que trazem caracteres invisíveis.

---

## 6. IsAvailableInMDX quando necessário

### 🔴 `SET_ISAVAILABLEINMDX_TO_TRUE_ON_NECESSARY_COLUMNS` — Ative IsAvailableInMDX em colunas necessárias
**Escopo:** Colunas

**Problema:** Oposto da regra de performance `ISAVAILABLEINMDX_FALSE_NONATTRIBUTE_COLUMNS`. Aqui o problema é quando você desativou IsAvailableInMDX em uma coluna que REALMENTE precisa dela:
- Coluna usada em Sort By
- Coluna em uma hierarquia
- Coluna usada em variações
- Coluna que tem outra ordenando por ela (SortByColumn não-nulo)

Se essas colunas estão com IsAvailableInMDX = false, o Excel e outras ferramentas MDX vão falhar ao acessá-las.

**Correção:** Setar `IsAvailableInMDX = true` nas colunas detectadas. A regra tem fix automático no Tabular Editor.

**Contexto:** essa regra existe como "antídoto" caso alguém tenha aplicado a regra de performance de forma excessiva ou automática.

---

## Checklist rápido de Error Prevention

Quando auditar um modelo por esse lote de regras, faça nessa ordem:

1. **Source columns preenchidas** → refresh quebraria sem isso
2. **Expressões preenchidas** → medidas em branco confundem usuários
3. **Tipos iguais em relacionamentos** → fonte de bugs silenciosos
4. **Caracteres inválidos em nomes/descrições** → deploy quebra
5. **USERELATIONSHIP vs RLS na mesma tabela** → erro em runtime
6. **Provider vs structured data sources coerentes** → falha no serviço
7. **IsAvailableInMDX coerente** → Excel e ferramentas MDX podem quebrar

Todas de severity 2 ou 3 — são bloqueadores reais, não "nice-to-have".
