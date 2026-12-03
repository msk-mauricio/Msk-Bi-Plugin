# Regras de Naming Conventions

3 regras focadas em convenções de nomenclatura — consistência entre partições e tabelas, caracteres especiais e espaços extras.

## Sumário

1. [Partições vs Tabelas](#1-partições-vs-tabelas)
2. [Caracteres especiais em nomes](#2-caracteres-especiais-em-nomes)
3. [Espaços extras](#3-espaços-extras)

---

## 1. Partições vs Tabelas

### 🔵 `PARTITION_NAME_SHOULD_MATCH_TABLE_NAME_FOR_SINGLE_PARTITION_TABLES` — Nome da partição deve bater com o nome da tabela
**Escopo:** Tabelas com 1 partição

**Problema:** Em tabelas com uma única partição, o Power BI Desktop automaticamente cria a partição com o mesmo nome da tabela. Se depois de renomear a tabela (ou criar via XMLA), a partição ficou com nome diferente, isso confunde quem olha o modelo via Tabular Editor.

**Regra geral:**
- **1 partição**: partition name = table name
- **N partições**: cada partition name deve começar com o table name (ex.: tabela `Vendas` com partições `Vendas_2023`, `Vendas_2024`, `Vendas_2025`)

**Correção:** A regra tem fix automático — renomeia a partição para o nome da tabela. No Tabular Editor: selecione a partição → Properties → Name → ajuste.

---

## 2. Caracteres especiais em nomes

### 🟡 `SPECIAL_CHARS_IN_OBJECT_NAMES` — Nomes de objetos não devem ter caracteres especiais
**Escopo:** Model, Table, Measure, Hierarchy, Perspective, Partition, DataColumn, CalculatedColumn, CalculatedTable, CalculatedTableColumn, CalculationGroup, CalculationItem

**Problema:** Tabs (`\t`), line breaks (`\n`), carriage returns (`\r`) em nomes de objetos são invisíveis mas causam bugs:
- Impossível referenciar corretamente em DAX
- Confundem comparações de string em scripts
- Podem quebrar exports e documentação automática

**Diferença em relação ao Error Prevention:** essa regra tem severity 2 (warning) porque alguns caracteres de controle são "toleráveis" pelo engine mesmo que ruins. A outra regra (`AVOID_INVALID_NAME_CHARACTERS`) pega os casos que quebram deploy.

**Correção:** Renomear removendo caracteres de controle. No Tabular Editor, pode usar Advanced Script em C#:

```csharp
foreach (var obj in Model.GetChildrenRecursive()) {
    if (obj is INamedObject named) {
        named.Name = named.Name
            .Replace("\t", " ")
            .Replace("\n", " ")
            .Replace("\r", " ")
            .Trim();
    }
}
```

---

## 3. Espaços extras

### 🔵 `TRIM_OBJECT_NAMES` — Dê trim nos nomes
**Escopo:** Todos os objetos nomeados

**Problema:** Nome com espaço no início ou fim é um clássico de copy/paste e duplicação via Tabular Editor ("Vendas ", "Vendas" — são nomes diferentes para o engine mas parecem idênticos para humanos).

**Correção:** Trim em todos os nomes. Fix pode ser aplicado com script C# no Tabular Editor:

```csharp
foreach (var obj in Model.GetChildrenRecursive()) {
    if (obj is INamedObject named && named.Name != named.Name.Trim()) {
        named.Name = named.Name.Trim();
    }
}
```

**Contexto:** existe uma regra muito parecida em Formatting (`OBJECTS_SHOULD_NOT_START_OR_END_WITH_A_SPACE`) com severity 3 — as duas se complementam, mas a de Formatting é mais rigorosa.

---

## Convenções recomendadas (além do BPA)

O BPA não impõe um estilo específico de naming (ex.: se usa `dim_` ou `d_` como prefixo), mas essas são convenções comuns na comunidade brasileira de BI que vale seguir por consistência:

### Prefixos de tabelas (escolha UM padrão e mantenha consistente)

| Padrão | Exemplos | Uso comum |
|---|---|---|
| Português curto | `dCliente`, `fVendas` (ou `d_Cliente`, `f_Vendas`) | Convenção do kit MSK Code, comum no BR |
| Português longo | `dim_Cliente`, `fato_Vendas`, `calendario` | Mais formal |
| Inglês | `dim_Customer`, `fact_Sales`, `dim_Date` | Times internacionais |
| Sem prefixo | `Cliente`, `Vendas`, `Calendario` | Modelos simples/expostos ao usuário final |

**Regra:** **consistência > padrão**. Se o modelo já usa `d_`, não misture `dim_` em novas tabelas.

### Medidas

- **Sem prefixo de tabela** — o usuário final não precisa saber onde a medida está (ex.: `Total Vendas`, não `Vendas.Total Vendas`)
- **Use espaços** — `Total Vendas` em vez de `TotalVendas` ou `total_vendas`. Medida é exposta ao usuário final
- **Primeira letra maiúscula** — capitalize primeira letra de cada palavra: `Ticket Médio Por Cliente`
- **Unidade no nome quando ajuda** — `Margem %`, `Receita R$`, `Tempo Médio (min)` facilitam leitura
- **Display Folder** — use barras para hierarquizar: `01. Receita\YoY` aparece ordenado no Field List

### Colunas

- Colunas usadas em slicers/filtros: nomes "naturais" para o usuário final (`Nome do Cliente`, `Estado`, `Mês`)
- Colunas técnicas/chaves: ocultar e usar nomes técnicos (`ClienteID`, `ProdutoKey`, `DataKey`)
- Evitar abreviações ambíguas (`Qtd` ok, `QT` não)

### Variáveis DAX

- Prefixo `__` para distinguir de colunas e medidas (convenção do kit, D-18; a Microsoft usa `_`): `VAR __Vendas = [Total Vendas]`
- Nomes descritivos em português: `vVendasAnoAnterior` em vez de `vLY`

## Exemplo de auditoria de naming

**Modelo com problemas:**
- Tabela `f_vendas` (minúscula — viola capitalização recomendada)
- Coluna ` CodigoCliente` (espaço no início)
- Medida `Total	Vendas` (tab no meio do nome)
- Partição `Partition 1` em tabela `f_Vendas` (não bate com nome da tabela)

**Relatório esperado:**
```markdown
🔵 TRIM_OBJECT_NAMES — Coluna " CodigoCliente" em f_Vendas
   Correção: renomear para "CodigoCliente"

🟡 SPECIAL_CHARS_IN_OBJECT_NAMES — Medida "Total\tVendas"
   Correção: renomear para "Total Vendas"

🔵 PARTITION_NAME_SHOULD_MATCH_TABLE_NAME — Partição "Partition 1" em f_Vendas
   Correção: renomear partição para "f_Vendas"

🔵 (Não é regra BPA, mas recomendação do kit): 
   Tabela "f_vendas" — considere padronizar para "f_Vendas" (capitalização)
```
