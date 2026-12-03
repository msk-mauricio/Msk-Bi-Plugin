# Regras de DAX Expressions

12 regras focadas em qualidade de expressões DAX — padrões de referência de colunas/medidas, uso correto de funções (DIVIDE, TREATAS, IFERROR), padrões de filtro e detecção de código ineficiente.

## Sumário

1. [Qualificação de referências](#1-qualificação-de-referências)
2. [Funções a preferir e evitar](#2-funções-a-preferir-e-evitar)
3. [Padrões de filtro](#3-padrões-de-filtro)
4. [Duplicação de medidas](#4-duplicação-de-medidas)
5. [Sintaxes ineficientes](#5-sintaxes-ineficientes)
6. [Relacionamentos inativos](#6-relacionamentos-inativos)
7. [Código de debug em produção](#7-código-de-debug-em-produção)

---

## 1. Qualificação de referências

### 🔴 `DAX_COLUMNS_FULLY_QUALIFIED` — Referências de coluna devem ser totalmente qualificadas
**Escopo:** Medidas, KPIs, RLS, calculation items

**Problema:** Referenciar uma coluna só com `[ColumnName]` (sem nome da tabela) pode confundir com referência de medida e gera erros em certos contextos.

**Errado:**
```dax
Total Vendas = SUM([Valor])
```

**Correto:**
```dax
Total Vendas = SUM(f_Vendas[Valor])
```

**Regra de ouro:** coluna SEMPRE com nome da tabela antes. Exceção: dentro de iteradores como `SUMX('Tabela', [Coluna])` em que a tabela já está no escopo — mesmo assim, muita gente (e o BPA) considera boa prática qualificar.

---

### 🔴 `DAX_MEASURES_UNQUALIFIED` — Referências de medida devem ser NÃO qualificadas
**Escopo:** Medidas, colunas calculadas, tabelas calculadas, KPIs, calculation items

**Problema:** É o oposto da regra anterior. Medidas devem ser referenciadas SÓ com `[NomeMedida]`, sem o nome da tabela. Isso diferencia visualmente coluna de medida no código.

**Errado:**
```dax
Margem % = DIVIDE(f_Vendas[Total Lucro], f_Vendas[Total Receita])
```

**Correto:**
```dax
Margem % = DIVIDE([Total Lucro], [Total Receita])
```

**Por quê:** ajuda qualquer leitor do código a identificar imediatamente o que é coluna (qualificada) e o que é medida (não qualificada). É padrão da comunidade SQLBI.

---

## 2. Funções a preferir e evitar

### 🟡 `USE_THE_DIVIDE_FUNCTION_FOR_DIVISION` — Use DIVIDE em vez de / (fora de iteradores)
**Escopo:** Medidas, colunas calculadas, calculation items

**Problema:** O operador `/` retorna erro quando o denominador é 0 ou BLANK. Isso aparece como "Infinito" ou mensagem de erro em visuais.

**Errado:**
```dax
Ticket Médio = SUM(f_Vendas[Valor]) / DISTINCTCOUNT(f_Vendas[PedidoID])
```

**Correto:**
```dax
Ticket Médio = 
DIVIDE(
    SUM(f_Vendas[Valor]),
    DISTINCTCOUNT(f_Vendas[PedidoID])
)
```

Com fallback customizado:
```dax
Ticket Médio = 
DIVIDE(
    SUM(f_Vendas[Valor]),
    DISTINCTCOUNT(f_Vendas[PedidoID]),
    0  -- retorna 0 em vez de BLANK quando divisão por zero
)
```

**Exceção — dentro de iteradores:** `DIVIDE` é o padrão fora de iteradores. Dentro de `SUMX`, `AVERAGEX` e afins, `DIVIDE` provoca CallbackDataID (a divisão passa a ser avaliada linha a linha no formula engine, em vez de no storage engine). Ali use `/` quando o denominador é garantidamente ≠ 0 ou quando as linhas já foram pré-filtradas:
```dax
Soma Preço Unitário = 
SUMX (
    FILTER ( f_Vendas, f_Vendas[Qtd] <> 0 ),
    f_Vendas[Valor] / f_Vendas[Qtd]
)
```

**Referência:** [DIVIDE function (Microsoft)](https://docs.microsoft.com/power-bi/guidance/dax-divide-function-operator)

---

### 🟡 `AVOID_USING_THE_IFERROR_FUNCTION` — Evite IFERROR
**Escopo:** Medidas, colunas calculadas

**Problema:** IFERROR força o engine a avaliar a expressão, detectar o erro e só então executar o fallback. Isso é caro. Para divisão por zero, DIVIDE resolve sem essa penalidade.

**Correção:**
```dax
// Em vez de:
Margem = IFERROR([Lucro] / [Receita], 0)

// Use:
Margem = DIVIDE([Lucro], [Receita], 0)
```

Se realmente há um cenário de erro não-divisional, trate a condição explicitamente com IF + ISBLANK/ISNUMBER em vez de IFERROR.

---

### 🟡 `USE_THE_TREATAS_FUNCTION_INSTEAD_OF_INTERSECT` — Use TREATAS em vez de INTERSECT para relacionamentos virtuais
**Escopo:** Medidas, calculation items

**Problema:** INTERSECT era a técnica clássica para propagar filtros entre tabelas sem relacionamento físico. TREATAS foi otimizado pra isso e é significativamente mais rápido.

**Errado (INTERSECT):**
```dax
Vendas por Cliente Filtrado = 
CALCULATE(
    [Total Vendas],
    INTERSECT(
        VALUES(d_Cliente[ClienteID]),
        VALUES(d_Segmentos[ClienteID])
    )
)
```

**Correto (TREATAS):**
```dax
Vendas por Cliente Filtrado = 
CALCULATE(
    [Total Vendas],
    TREATAS(
        VALUES(d_Segmentos[ClienteID]),
        d_Cliente[ClienteID]
    )
)
```

**Requer nível de compatibilidade 1400+** (suportado em todo Power BI moderno).

**Referência:** [Propagate filters using TREATAS (SQLBI)](https://www.sqlbi.com/articles/propagate-filters-using-treatas-in-dax/)

---

## 3. Padrões de filtro

### 🟡 `FILTER_COLUMN_VALUES` — Filtre valores de coluna com a sintaxe correta
**Escopo:** Medidas, colunas calculadas, calculation items

**Problema:** Usar FILTER dentro de CALCULATE quando o filtro é só uma comparação simples de coluna é desnecessário e mais lento.

**Errado:**
```dax
Vendas SP = 
CALCULATE(
    [Total Vendas],
    FILTER(d_Cliente, d_Cliente[UF] = "SP")
)
```

**Correto (opção 1 — filtro simples):**
```dax
Vendas SP = 
CALCULATE(
    [Total Vendas],
    d_Cliente[UF] = "SP"
)
```

**Correto (opção 2 — com KEEPFILTERS quando preciso preservar contexto):**
```dax
Vendas SP = 
CALCULATE(
    [Total Vendas],
    KEEPFILTERS(d_Cliente[UF] = "SP")
)
```

**Quando usar KEEPFILTERS:** quando você quer FAZER INTERSECÇÃO com o filtro atual em vez de SOBRESCREVER. Se o visual já filtra por região e você quer mostrar só SP dentro dessa região filtrada, KEEPFILTERS. Se quer forçar SP ignorando o filtro da região, sem KEEPFILTERS.

**Referências:** 
- [Avoid FILTER as filter argument (Microsoft)](https://docs.microsoft.com/power-bi/guidance/dax-avoid-avoid-filter-as-filter-argument)
- [Using KEEPFILTERS in DAX (SQLBI)](https://www.sqlbi.com/articles/using-keepfilters-in-dax/)

---

### 🟡 `FILTER_MEASURE_VALUES_BY_COLUMNS` — Filtre valores de medida por colunas, não por tabelas
**Escopo:** Medidas, colunas calculadas, calculation items

**Problema:** Quando o filtro envolve uma medida (`[Medida] > 1000`), FILTER precisa iterar uma tabela. Iterar a tabela inteira é caro; iterar só a coluna relevante é muito mais leve.

**Errado:**
```dax
Clientes VIP = 
CALCULATE(
    DISTINCTCOUNT(d_Cliente[ClienteID]),
    FILTER(d_Cliente, [Total Vendas] > 100000)
)
```

**Correto:**
```dax
Clientes VIP = 
CALCULATE(
    DISTINCTCOUNT(d_Cliente[ClienteID]),
    FILTER(VALUES(d_Cliente[ClienteID]), [Total Vendas] > 100000)
)
```

Ou com ALL se quiser ignorar filtros externos:
```dax
Clientes VIP = 
CALCULATE(
    DISTINCTCOUNT(d_Cliente[ClienteID]),
    FILTER(ALL(d_Cliente[ClienteID]), [Total Vendas] > 100000)
)
```

---

## 4. Duplicação de medidas

### 🟡 `AVOID_DUPLICATE_MEASURES` — Não tenha medidas com DAX idêntico
**Escopo:** Medidas

**Problema:** Duas medidas com nomes diferentes mas mesma expressão DAX = dívida técnica. Quando precisar mudar a lógica, vai esquecer de uma e gerar inconsistência.

**Correção:** 
1. Identifique qual é a "oficial"
2. Redirecione referências para ela
3. Delete a duplicada

Se as duas existem por motivos de UX (ex.: "Total Vendas" e "Vendas Totais" aparecem em lugares diferentes por questão de display folder), considere manter uma e criar a outra só como alias: `Vendas Totais = [Total Vendas]` — mas aí cai na próxima regra 👇

---

### 🟡 `MEASURES_SHOULD_NOT_BE_DIRECT_REFERENCES_OF_OTHER_MEASURES` — Medidas não devem ser referências diretas de outras medidas
**Escopo:** Medidas

**Problema:** Medida `B = [A]` é redundante. Ocupa espaço, cria ambiguidade no catálogo e confunde quem mantém o modelo.

**Correção:** Exclua a medida redundante e aponte os visuais/medidas dependentes para a original.

**Exceção válida:** calculation groups que criam variações de uma medida base — nesse caso, é por design.

---

## 5. Sintaxes ineficientes

### 🟡 `AVOID_USING_'1-(X/Y)'_SYNTAX` — Evite sintaxe `1 - (X/Y)`
**Escopo:** Medidas, colunas calculadas, calculation items

**Problema:** Cálculos como `1 - (Custos / Receita)` para obter margem têm dois problemas:
1. Performance: o `1 +/-` sempre retorna valor, mesmo quando deveria ser BLANK, gerando linhas extras
2. Manutenibilidade: a intenção não é óbvia — quem lê precisa "decodificar" que isso é margem

**Pior:**
```dax
Margem = 1 - ( SUM(f_Vendas[Custo]) / SUM(f_Vendas[Receita]) )
```

**Melhor:**
```dax
Margem = 
DIVIDE(
    SUM(f_Vendas[Receita]) - SUM(f_Vendas[Custo]),
    SUM(f_Vendas[Receita])
)
```

**Ótimo (com VAR para performance):**
```dax
Margem = 
VAR __Receita = SUM(f_Vendas[Receita])
VAR __Custo = SUM(f_Vendas[Custo])
RETURN
    DIVIDE(__Receita - __Custo, __Receita)
```

A terceira versão evita reler a fato duas vezes e torna a intenção explícita.

---

## 6. Relacionamentos inativos

### 🟡 `INACTIVE_RELATIONSHIPS_THAT_ARE_NEVER_ACTIVATED` — Relacionamentos inativos que nunca são ativados
**Escopo:** Relacionamentos

**Problema:** Relacionamento inativo só faz sentido se existe uma medida que o ativa com USERELATIONSHIP. Se ninguém chama, o relacionamento está "morto" — dívida técnica.

**Detecção:** a regra procura por uso de `USERELATIONSHIP(Tabela1[Col1], Tabela2[Col2])` em todas as medidas. Se o relacionamento existe e inativo mas não aparece em nenhum USERELATIONSHIP, é descartável.

**Correção:**
- Se era role-playing (ex.: data de pedido vs data de envio), crie a medida que usa: `Vendas por Data de Envio = CALCULATE([Total Vendas], USERELATIONSHIP(f_Vendas[DataEnvio], d_Calendario[Data]))`
- Se não lembra pra que era, exclua o relacionamento inativo

**Referências:**
- [Active vs inactive relationships (Microsoft)](https://docs.microsoft.com/power-bi/guidance/relationships-active-inactive)
- [USERELATIONSHIP (DAX Guide)](https://dax.guide/userelationship/)

---

## 7. Código de debug em produção

### 🔵 `EVALUATEANDLOG_SHOULD_NOT_BE_USED_IN_PRODUCTION_MODELS` — EVALUATEANDLOG não deve ir pra produção
**Escopo:** Medidas

**Problema:** `EVALUATEANDLOG` é uma função de debug que grava logs em arquivo no servidor. É útil em dev, mas em produção gera overhead de I/O e polui disco.

**Correção:** Procure por `EVALUATEANDLOG(` em todas as medidas e remova antes do deploy. Mantenha as chamadas em uma "branch de debug" se quiser.

**Referência:** [EVALUATEANDLOG function (blog)](https://pbidax.wordpress.com/2022/08/16/introduce-the-dax-evaluateandlog-function/)

---

## Padrão recomendado para medidas DAX (convenção do kit)

Ao sugerir correções, siga esse padrão em todas as medidas reescritas:

```dax
Nome da Medida = 
VAR __VariavelComPrefixo = [Medida Base]
VAR __OutraVariavel = CALCULATE(...)
RETURN
    DIVIDE(__VariavelComPrefixo, __OutraVariavel, BLANK())
```

**Características:**
- Prefixo `__` em variáveis para distinguir de colunas/medidas (a Microsoft usa `_`)
- Uma variável por cálculo reutilizável
- RETURN explícito
- DIVIDE em vez de / (fora de iteradores)
- Format string definido na medida
- Display folder categorizando
- Descrição preenchida (mesmo que curta)
