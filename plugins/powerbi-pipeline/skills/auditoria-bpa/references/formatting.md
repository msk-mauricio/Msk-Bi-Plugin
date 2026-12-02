# Regras de Formatting

15 regras focadas em formatação, apresentação e propriedades visuais dos objetos — format strings, tipos de dado corretos, SummarizeBy, ocultação estratégica de colunas, Data Category e capitalização.

## Sumário

1. [Format strings de medidas e colunas](#1-format-strings-de-medidas-e-colunas)
2. [SummarizeBy em colunas numéricas](#2-summarizeby-em-colunas-numéricas)
3. [Tipo de dados em relacionamentos](#3-tipo-de-dados-em-relacionamentos)
4. [Data Category para colunas geográficas](#4-data-category-para-colunas-geográficas)
5. [Hide/Show estratégico](#5-hideshow-estratégico)
6. [Flags Yes/No](#6-flags-yesno)
7. [Capitalização e espaços](#7-capitalização-e-espaços)
8. [Sort By em colunas de mês](#8-sort-by-em-colunas-de-mês)

---

## 1. Format strings de medidas e colunas

### 🔴 `PROVIDE_FORMAT_STRING_FOR_MEASURES` — Defina format string para medidas
**Escopo:** Medidas

**Problema:** Medida visível sem format string aparece com formatação default (geralmente genérico sem separadores de milhar, casas decimais inconsistentes). Feio e inconsistente entre visuais.

**Correção:** Defina format string em toda medida visível. Padrões comuns:

| Tipo | Format String | Exemplo de output |
|---|---|---|
| Inteiro com separador | `#,0` | 1.234.567 |
| Decimal com 2 casas | `#,0.00` | 1.234.567,89 |
| Percentual | `#,0.0%;-#,0.0%;#,0.0%` | 12,5% |
| Moeda R$ | `R$\ #,0.00;-R$\ #,0.00;R$\ #,0.00` | R$ 1.234,56 |
| Data BR | `dd/MM/yyyy` | 23/04/2026 |

---

### 🟡 `PERCENTAGE_FORMATTING` — Percentuais com separadores e 1 decimal
**Escopo:** Medidas

**Problema:** Format strings de percentual inconsistentes (ex.: `0%`, `0.00%`) tornam leitura mais difícil.

**Padrão recomendado:** `#,0.0%;-#,0.0%;#,0.0%`

**Por que a string tripla:** o Power BI format string tem 3 partes separadas por `;`: `[positivo];[negativo];[zero]`. Essa sintaxe garante que negativos e zero também tenham o separador e a casa decimal consistente.

**Correção:** Fix automático disponível — aplica exatamente `#,0.0%;-#,0.0%;#,0.0%`.

---

### 🟡 `INTEGER_FORMATTING` — Inteiros com separadores de milhar
**Escopo:** Medidas

**Problema:** Medida que retorna número inteiro sem format string (ou com `0` em vez de `#,0`) aparece como `1234567` em vez de `1.234.567`. Difícil de ler.

**Padrão recomendado:** `#,0`

Exceção: medidas monetárias (com `$`) ou percentuais (com `%`) têm suas próprias regras.

---

### 🔵 `DATECOLUMN_FORMATSTRING` — Format string para colunas de data
**Escopo:** Colunas DateTime com "Date" no nome

**Problema:** Colunas DateTime com "Date"/"Data" no nome sem format string aparecem com timestamp completo em visuais (`23/04/2026 00:00:00`), confundindo o usuário.

**Padrão sugerido:** `mm/dd/yyyy` (a regra original usa US). **Ajuste para BR:** `dd/MM/yyyy`.

**No Tabular Editor (script C# para aplicar em todas as colunas "Date"):**
```csharp
foreach (var col in Model.AllColumns
    .Where(c => c.Name.IndexOf("Date", StringComparison.OrdinalIgnoreCase) >= 0
             && c.DataType == DataType.DateTime)) {
    col.FormatString = "dd/MM/yyyy";
}
```

---

### 🔵 `MONTHCOLUMN_FORMATSTRING` — Format string para colunas de mês
**Escopo:** Colunas DateTime com "Month" no nome

**Padrão original:** `MMMM yyyy` → "Abril 2026"

**Alternativas úteis:**
- `MMM yyyy` → "Abr 2026"
- `yyyy-MM` → "2026-04" (ordenável)
- `MMMM/yyyy` → "Abril/2026"

---

## 2. SummarizeBy em colunas numéricas

### 🔴 `NUMERIC_COLUMN_SUMMARIZE_BY` — Não agregue colunas numéricas por padrão
**Escopo:** Colunas numéricas (Int64, Decimal, Double)

**Problema:** Coluna numérica com `SummarizeBy` diferente de `None` gera "medidas implícitas" — quando o usuário arrasta a coluna para um visual, o Power BI aplica SUM automaticamente. Isso:
- Esconde o fato de que é uma coluna sendo somada (o usuário pensa que é uma medida de verdade)
- Impossibilita Auditoria de Medidas adequada
- Dá soma sem sentido em colunas como `ClienteID`, `Idade`, `Ano`

**Correção:** Setar `SummarizeBy = None` em todas as colunas numéricas visíveis. A regra tem fix automático.

**Se você quer agregação:** crie uma medida explícita (ex.: `Total Vendas = SUM(f_Vendas[Valor])`). Isso é boa prática universal em modelagem tabular.

---

## 3. Tipo de dados em relacionamentos

### 🔵 `RELATIONSHIP_COLUMNS_SHOULD_BE_OF_INTEGER_DATA_TYPE` — Colunas de relacionamento devem ser Int64
**Escopo:** Colunas usadas em relacionamentos

**Problema:** Relacionamentos em colunas de texto (`String`) são mais lentos que em inteiros. O Vertipaq consegue fazer compressão muito melhor e o filter context propaga mais rápido em inteiros.

**Correção:** Crie chaves substitutas (surrogate keys) Int64 no DWH/ETL.
- d_Cliente → `ClienteKey` (Int64, PK) + `ClienteID` (string, atributo)
- f_Vendas → `ClienteKey` (Int64, FK)

O relacionamento vira `d_Cliente[ClienteKey]` ↔ `f_Vendas[ClienteKey]`. A coluna `ClienteID` (string) continua disponível como atributo pra filtros/tooltips.

**Ganho típico:** 20-40% mais rápido em queries com filtros cross-table.

---

## 4. Data Category para colunas geográficas

### 🔵 `ADD_DATA_CATEGORY_FOR_COLUMNS` — Adicione Data Category em colunas geográficas
**Escopo:** Colunas geográficas (country, continent, city, latitude, longitude)

**Problema:** Sem Data Category, o Power BI não sabe que `UF` é um estado brasileiro e pode renderizar mapas errados ou simplesmente não oferecer visualização geográfica.

**Detecção automática pela regra:**
- Nome contém "country", "continent", "city" + tipo String → marcar como `Place`, `Country`, `City`
- Nome é exatamente "latitude" ou "longitude" + tipo Decimal/Double → marcar como `Latitude`/`Longitude`

**Valores possíveis de Data Category** (nomes do Tabular Object Model — é o que vai no TMDL, não o rótulo da interface):
- `Address`, `City`, `Continent`, `Country`, `County`, `Place`, `PostalCode`, `StateOrProvince`
- `Latitude`, `Longitude`
- `WebUrl`, `ImageUrl`, `Barcode`

**Correção no Power BI Desktop:** selecione a coluna → Ferramentas de Coluna → Categoria de Dados → escolha a categoria apropriada (a interface mostra rótulos como "Estado ou Província"/"State or Province", mas o valor gravado no modelo é `StateOrProvince`).

**Correção no .tmdl:**
```tmdl
column UF
    dataType: string
    sourceColumn: UF
    dataCategory: StateOrProvince
```

**Adaptação BR:** colunas `UF`/`Estado`, `Cidade` e `Pais` devem receber `StateOrProvince`, `City` e `Country` respectivamente.

**Referência:** [Data categorization in Power BI (Microsoft)](https://docs.microsoft.com/power-bi/transform-model/desktop-data-categorization)

---

## 5. Hide/Show estratégico

### 🟡 `HIDE_FOREIGN_KEYS` — Oculte chaves estrangeiras
**Escopo:** Colunas usadas como FK (lado "Many" do relacionamento)

**Problema:** FK aparece pro usuário final e pode ser confundida com atributo real. Slicer em `ClienteID` não faz sentido — o usuário quer slicer em `Nome do Cliente`.

**Correção:** Setar `IsHidden = true` em todas as colunas que são FKs.

**Fix automático:** disponível.

---

### 🔵 `MARK_PRIMARY_KEYS` — Marque chaves primárias
**Escopo:** Colunas usadas como PK (lado "One" do relacionamento)

**Problema:** Coluna PK deveria ter a propriedade `IsKey = true` para que o engine saiba que os valores são únicos. Isso habilita otimizações de query.

**Correção:** Setar `IsKey = true` nas colunas do lado "One". Fix automático disponível. Exceção: tabelas calendário (`DataCategory = "Time"`) têm tratamento próprio e a regra ignora.

---

### 🟡 `HIDE_FACT_TABLE_COLUMNS` — Oculte colunas de fato usadas em agregações
**Escopo:** Colunas numéricas da fato referenciadas em SUM/COUNT/AVERAGE/etc. em medidas

**Problema:** Coluna da fato (ex.: `f_Vendas[Valor]`) usada em medidas (ex.: `Total Vendas = SUM(f_Vendas[Valor])`) deveria estar oculta. O usuário final deve interagir com a medida, não com a coluna.

**Detecção:** coluna numérica + visível + referenciada em SUM/COUNT/AVERAGE/MIN/MAX/DISTINCTCOUNT/COUNTA/AVERAGEA/etc.

**Correção:** Setar `IsHidden = true`. Fix automático.

**Motivos de ocultar:**
1. Usuário não confunde coluna com medida (evita SUM implícito problemático)
2. Field List fica mais limpo
3. Força padronização — tudo passa pela medida oficial

---

## 6. Flags Yes/No

### 🔵 `FORMAT_FLAG_COLUMNS_AS_YES/NO_VALUE_STRINGS` — Formatar flags como Yes/No (strings)
**Escopo:** Colunas com `Is...` ou terminando em `Flag`

**Problema:** Coluna `IsAtivo` como 0/1 inteiro em slicers mostra "0" e "1", pouco legível. Melhor mostrar "Sim"/"Não".

**Correção (duas opções):**

**Opção 1 — Transformar no Power Query:**
```m
Table.TransformColumns(Source, {{"IsAtivo", each if _ = 1 then "Sim" else "Não", type text}})
```

**Opção 2 — Coluna calculada no modelo:**
```dax
Ativo = IF(f_Clientes[IsAtivo] = 1, "Sim", "Não")
```
E oculta a coluna original 0/1.

**Para modelo em inglês:** use "Yes"/"No" no padrão original.

---

## 7. Capitalização e espaços

### 🔵 `FIRST_LETTER_OF_OBJECTS_MUST_BE_CAPITALIZED` — Primeira letra de objetos deve ser maiúscula
**Escopo:** Tabelas, medidas, hierarquias, colunas calculadas, tabelas calculadas, calculation groups

**Problema:** Inconsistência de capitalização (algumas tabelas com primeira letra maiúscula, outras não) deixa o modelo amadorístico.

**Correção:** Renomear para começar com maiúscula. Script C# no Tabular Editor:

```csharp
foreach (var obj in Model.GetChildrenRecursive()) {
    if (obj is INamedObject named && !string.IsNullOrEmpty(named.Name)) {
        var first = named.Name.Substring(0, 1);
        if (first != first.ToUpper()) {
            named.Name = first.ToUpper() + named.Name.Substring(1);
        }
    }
}
```

---

### 🔴 `OBJECTS_SHOULD_NOT_START_OR_END_WITH_A_SPACE` — Objetos não devem ter espaço no começo ou fim
**Escopo:** Model, tabelas, medidas, hierarquias, perspectivas, partições, colunas

**Problema:** Diferente da regra `TRIM_OBJECT_NAMES` (severity 1, naming), essa é severity 3 — bloqueia deploy em vários cenários.

**Correção:** Aplicar `.Trim()` em todos os nomes.

---

## 8. Sort By em colunas de mês

### 🟡 `MONTH_(AS_A_STRING)_MUST_BE_SORTED` — Coluna de mês (string) deve ter SortByColumn
**Escopo:** Colunas string com "Month"/"Mes" no nome

**Problema:** Colunas de mês em string (`"Janeiro"`, `"Fevereiro"`...) sem SortByColumn ordenam alfabeticamente (`Abril, Agosto, Dezembro...`). Errado.

**Correção:** Crie uma coluna numérica `MesNum` (1-12) e configure o `SortByColumn` da coluna `Mes` para apontar para `MesNum`.

**No .tmdl:**
```tmdl
column Mes
    dataType: string
    sourceColumn: Mes
    sortByColumn: MesNum

column MesNum
    dataType: int64
    sourceColumn: MesNum
    isHidden: true
```

**Adaptação BR:** colunas `Mes`, `NomeMes`, `MesNome` também devem ser pegas — a regra original filtra por "MONTH" mas quando auditar um modelo BR, estenda pra `MES`/`MÊS`.

---

## 9. Complementos fora do BPA

### `discourageImplicitMeasures`
Complemento de `NUMERIC_COLUMN_SUMMARIZE_BY`: com todas as agregações relevantes já como medidas explícitas, defina `discourageImplicitMeasures: true` no `model.tmdl`. O usuário deixa de arrastar coluna numérica e obter "Soma de …" por acidente, e o Copilot só enxerga medidas explícitas (ver `ai-readiness.md`).

### Format strings de abreviação para cards e eixos (PT-BR)
Regra: **abreviado em card e eixo, exato em tabela e tooltip** (a medida tem um único `formatString`; a abreviação em card/eixo vem de `labelDisplayUnits` do visual ou de uma medida irmã para exibição).

| Uso | Format string | Exemplo |
|---|---|---|
| Milhões em card | `#,0,, "mi"` | `12 mi` |
| Milhões com 1 decimal | `#,0,,.0 "mi"` | `12,3 mi` |
| Milhares | `#,0, "mil"` | `845 mil` |
| Percentual em card | `0%` (≥ 10 %) / `0.0%` (< 10 %) | `53%` / `4,2%` |
| Variação com sinal | `+0.0%;-0.0%;0.0%` | `+3,4%` |
| Eixo temporal | coluna `AnoMes` com `sortByColumn` (nunca nome de mês solto) | `set/26` |

Em DAX, as vírgulas de escala vêm imediatamente antes do ponto decimal (`#,0,,.0`); a forma `#,0.0,,` não escala dentro de `FORMAT`.

### Data Category é pré-requisito do mapa
`azureMap` (e os mapas legados) só reconhecem localização quando a coluna tem `dataCategory` (`City`, `StateOrProvince`, `Country`, `PostalCode`, `Latitude`, `Longitude`). Sem isso o campo não entra no well de localização.

### Nome de exibição no visual
Uma coluna numérica arrastada sem medida aparece como "Soma de Valor". Em PBIR, a projeção aceita `displayName` para renomear; a solução definitiva é a medida explícita com nome de negócio.

## Checklist rápido de Formatting

Ao auditar Formatting, percorra nesta ordem:

1. **Format strings em medidas visíveis** — crítico (sev 3)
2. **SummarizeBy None em numéricas** — crítico (sev 3)  
3. **Trim de nomes** — crítico (sev 3)
4. **Hide FKs** — importante (sev 2)
5. **Hide colunas de fato que agregam** — importante (sev 2)
6. **Mark PKs** — nice-to-have (sev 1)
7. **Data Category em geográficas** — nice-to-have (sev 1)
8. **Sort By em mês string** — se houver colunas de mês (sev 2)
9. **Percentuais e inteiros com formato padrão** — polish (sev 2)
10. **Format strings de data/mês** — polish (sev 1)

Muitas dessas regras têm **fix automático** no Tabular Editor — depois de auditar, pode rodar o BPA com "Auto Fix" em batch para resolver centenas de violações de uma vez (CUIDADO: sempre com backup e validação depois).
