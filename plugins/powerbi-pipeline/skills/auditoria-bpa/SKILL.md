---
name: auditoria-bpa
description: Auditoria e correção de modelos semânticos Power BI seguindo as 71 regras do Best Practice Analyzer (BPA) adaptadas para português, em Performance, DAX, Prevenção de Erros, Manutenção, Nomenclatura e Formatação. Use SEMPRE que o usuário pedir análise/auditoria de modelo Power BI, revisão de medidas DAX, diagnóstico de performance, validação de formatação, "meu modelo está lento", "revisa meu PBIP/PBIX", "analisa este .tmdl", "quais problemas tem nesse modelo", "boas práticas Power BI", "BPA rules", "Tabular Editor", "Vertipaq Analyzer", "audita esse relatório", ou quando compartilhar arquivos .tmdl/.pbip/.pbir/.pbix/.bim. 
---

# Auditoria de Boas Práticas Power BI (regras BPA)

Skill para auditar, diagnosticar e corrigir modelos semânticos do Power BI aplicando as 71 regras oficiais do Best Practice Analyzer (BPA) do Tabular Editor, adaptadas para português brasileiro e contextualizadas no fluxo real de trabalho com PBIP/PBIR, Power BI MCP e Tabular Editor.

## Por que essa skill existe

O BPA é o padrão de fato para qualidade de modelos semânticos Power BI/Analysis Services, mas as regras originais estão em inglês, usam expressões C# do Tabular Editor e pressupõem que o dev já saiba o "porquê" por trás de cada regra. Na prática, a maioria dos modelos que chegam para auditoria quebra as mesmas 10-15 regras repetidamente e os profissionais perdem tempo procurando o significado de cada ID.

Essa skill traduz, explica o impacto de negócio e entrega recomendações prontas em PT-BR, acoplada ao fluxo do usuário (Power BI Desktop + MCP, PBIP/TMDL, Tabular Editor 2/3).

## Antes de qualquer auditoria

1. **Entenda o escopo.** O usuário quer auditar o modelo inteiro, uma categoria específica (ex.: só DAX, só Formatação), validar uma correção pontual, ou preparar o modelo para Copilot/Data Agents (categoria extra `ai-readiness`)? Quando em dúvida, pergunte brevemente — uma auditoria completa das 71 regras em um modelo grande vira um relatório enorme, então pode ser melhor focar.

2. **Identifique a fonte.** Pode ser:
   - **Arquivos .tmdl/.pbip/.pbir** → leia diretamente via filesystem. Para extração sistemática, siga o padrão da skill `pbir` (ler TODOS os .tmdl de `definition/tables/`, não apenas os primeiros).
   - **Power BI Desktop conectado via MCP** → use as ferramentas do Power BI Modeling MCP (listar tabelas, medidas, colunas, relacionamentos).
   - **Screenshot ou lista em texto** do usuário → trabalhe com o que foi fornecido, mas declare as limitações (não dá para detectar violações de cardinalidade sem os dados do Vertipaq).
   - **.bim/JSON exportado do Tabular Editor** → parseie o JSON.

3. **Carregue a referência da categoria relevante** (progressive disclosure):
   - `references/performance.md` — 24 regras de performance (cardinalidade, relacionamentos, Direct Query, tabelas calendário, partições)
   - `references/dax-expressions.md` — 12 regras de DAX (DIVIDE, TREATAS, IFERROR, qualificação de referências, padrões de filtro)
   - `references/error-prevention.md` — 8 regras de prevenção de erros (source column, tipos iguais em relacionamentos, caracteres inválidos)
   - `references/maintenance.md` — 9 regras de manutenção (colunas/medidas órfãs, integridade referencial, descrições)
   - `references/naming-conventions.md` — 3 regras de nomenclatura (caracteres especiais, trim, partition = table)
   - `references/formatting.md` — 15 regras de formatação (format strings, SummarizeBy, hide FK, mark PK, Data Category) + complementos fora do BPA (§ 9: `discourageImplicitMeasures`, abreviações PT-BR, Data Category para mapa)
   - `references/ai-readiness.md` — **categoria extra, fora do BPA**: preparar o modelo para Copilot e Data Agents (descrições de até 200 caracteres, `isDefaultLabel`, nomes de negócio, AI instructions, AI data schema). Só quando o modelo vai responder perguntas em linguagem natural.

   Leia apenas as categorias necessárias. Se o usuário pediu auditoria completa, leia todas; se pediu só "revisa minhas medidas DAX", leia apenas `dax-expressions.md`; se o modelo é lento, `performance.md` § 11 (FE/SE, padrões de modelo) e `../dax/references/performance-dax.md` (padrões de medida).

4. **Use o asset `assets/bpa-rules.json`** como índice rápido de todas as 71 regras (ID, Nome, Categoria, Severity, Scope) quando precisar mencionar uma regra específica sem ler a referência inteira.

## Sistema de severidade

O BPA usa 3 níveis. Respeite eles no relatório final porque ajudam o usuário a priorizar:

- **Severity 3 — 🔴 Erro (Error)**: bloqueia ou quebra o modelo. Deve ser corrigido antes do deploy (ex.: coluna sem source column, tipos diferentes em relacionamento, caracteres inválidos no nome).
- **Severity 2 — 🟡 Aviso (Warning)**: problema real de performance, qualidade ou manutenibilidade. Corrigir na próxima sprint (ex.: uso de DOUBLE, IFERROR em medidas, m:n com RLS dinâmico).
- **Severity 1 — 🔵 Info (Info)**: recomendação/melhoria de polish. Corrigir quando sobrar tempo (ex.: descrições faltando, trim de nomes, format string de datas).

## Fluxo padrão de auditoria

### Passo 1 — Inventário

Extraia do modelo:
- Lista de tabelas (nome, tipo: dim/fact/calendar/bridge, quantidade de linhas se disponível)
- Lista de medidas (nome, expressão DAX, format string, display folder, tabela de origem)
- Lista de colunas (nome, tabela, data type, SummarizeBy, IsHidden, IsKey, Data Category)
- Lista de relacionamentos (from/to tables e columns, cardinality, cross-filter direction, ativo/inativo)
- Partições e fontes de dados

Com MCP ou pbi-cli conectados, extraia o inventário por DAX em vez de pedir ao usuário: `EVALUATE INFO.VIEW.TABLES()`, `EVALUATE INFO.VIEW.COLUMNS()`, `EVALUATE INFO.VIEW.MEASURES()`, `EVALUATE INFO.VIEW.RELATIONSHIPS()`, `EVALUATE INFO.CALCULATIONGROUPS()`, `EVALUATE INFO.ROLES()`; `EVALUATE INFO.DEPENDENCIES()` dá a linhagem (quem usa o quê). Ao usar `SELECTCOLUMNS`, o `ORDER BY` referencia o alias.

Se faltar informação (ex.: não tem Vertipaq Analyzer rodado), declare explicitamente: "Para regras de cardinalidade e tamanho de partições preciso que você rode o script `VertipaqAnnotations.csx` (script de anotações do Vertipaq Analyzer para Tabular Editor), senão só consigo checar estrutura."

### Passo 2 — Aplicação das regras

Para cada regra da(s) categoria(s) selecionada(s), avalie se o modelo viola ou não. Para cada violação encontrada, capture:
- **ID da regra** (ex.: `USE_THE_DIVIDE_FUNCTION_FOR_DIVISION`)
- **Nome em PT-BR**
- **Severity (🔴/🟡/🔵)**
- **Objeto(s) afetado(s)** (ex.: "Medida `[Margem %]` na tabela `vw_Vendas`")
- **Por que importa** (impacto de negócio/performance, não só "está escrito na regra")
- **Como corrigir** (preferencialmente com DAX/passo específico, não só "use DIVIDE")

### Passo 3 — Relatório

Estruture o output sempre assim (não invente outras estruturas salvo pedido explícito):

```markdown
# Auditoria BPA — [Nome do modelo]

## Resumo executivo
- Total de violações: [N]
- 🔴 Críticas: [N]
- 🟡 Avisos: [N]
- 🔵 Infos: [N]
- Categorias mais afetadas: [top 3]
- Top 3 prioridades de correção: [listar]

## 🔴 Críticas (Severity 3)
### [Nome da regra em PT-BR] — `[ID]`
**Objeto:** [...]
**Problema:** [...]
**Impacto:** [...]
**Correção:**
```dax
// se aplicável
```

## 🟡 Avisos (Severity 2)
[mesmo formato]

## 🔵 Infos (Severity 1)
[mesmo formato, mais conciso]

## Regras verificadas e aprovadas
[Lista curta das que o modelo passou, serve de checklist para o usuário]
```

Se o relatório ficar muito grande (>200 linhas), salve como `docs/auditorias/auditoria-bpa-<nome-do-modelo>.md` no projeto e informe o caminho.

## Uso no pipeline MSK

- **Fase 7 — `bi-qa-validator`:** checagem principal do modelo semântico na skill `qa-validation` (substitui `semantic-models:review-semantic-model` como checagem principal). Auditoria completa das categorias BPA; `ai-readiness` só se o modelo for atender Copilot/Data Agents.
- **Autoverificação do `data-modeler` (Fase 3, antes do gate 3b):** categorias `performance`, `error-prevention`, `naming-conventions`, `formatting` e `maintenance` sobre o TMDL produzido.
- **Autoverificação do `dax-specialist` (Fase 4, antes do gate 4b):** categoria `dax-expressions` (+ regras de `formatting` de medidas: format string, display folder, descrição).
- **Saída:** relatório sempre salvo em `docs/auditorias/auditoria-bpa-<nome-do-modelo>[-faseN].md` (no pipeline, independentemente do tamanho), no formato do Passo 3.
- **Achados críticos (🔴 Severity 3):** registrar no handoff da fase e no `TODO.md` como pendência bloqueante; na Fase 7 entram em "Itens críticos" de `docs/qa/qa-final.md` (item crítico aberto = Reprovado). Avisos 🟡 vão para o handoff/`pendencias.md`; infos 🔵 só no relatório.
- Regras que dependem do Vertipaq sem dados disponíveis: listar como "não avaliadas" no relatório — não bloqueiam gate.
- Exceções deliberadas (ex.: snowflake intencional, regra não aplicável) devem citar a decisão D-xx correspondente em `DECISIONS.md`, ou virar nova decisão proposta no gate.

## Quando usar Power BI MCP

Se o Power BI Modeling MCP estiver ativo, use-o ativamente para:
- Listar tabelas/medidas/colunas em vez de pedir para o usuário colar
- Executar DAX de teste para validar alternativas de correção
- **Não** escrever no modelo pelo MCP: no pipeline MSK o MCP é somente leitura/runtime (D-14/D-15, skill `desktop-bridge`). Correções aprovadas são aplicadas nos arquivos `.tmdl` pela lane dona (data-modeler para modelo, dax-specialist para medidas)
- Ler Display Folders, descrições, hidden status

Sem MCP, o pbi-cli faz o mesmo inventário: `pbi connect` no Desktop aberto e `pbi dax execute --file inventario.dax` com

```dax
EVALUATE INFO.VIEW.MEASURES()
```

(idem `INFO.VIEW.TABLES()`, `INFO.VIEW.COLUMNS()`, `INFO.VIEW.RELATIONSHIPS()`). Pelo MCP, a mesma query vai em `dax_query_operations`. As colunas `Description`, `IsHidden`, `FormatString`, `DisplayFolder` e `Expression` cobrem quase todas as regras de DAX, formatação e manutenção sem abrir o Tabular Editor.

Combine MCP (runtime) + leitura de .tmdl quando ambos estiverem disponíveis. No pipeline MSK, os arquivos `.tmdl` versionados são a **única fonte da verdade** (D-14/D-15); o modelo vivo no Desktop serve para inventário, cardinalidade e testes DAX. Se o modelo em memória divergir do `.tmdl` (edição feita na UI do Desktop), registre a divergência como achado em vez de auditar só o modelo vivo.

## Adaptações para o contexto brasileiro

- **Idioma do relatório:** sempre PT-BR, mesmo que a regra original esteja em inglês. Mantenha o ID em inglês para rastreabilidade com o Tabular Editor.
- **Format strings de moeda:** `R$ #,0.00` como padrão quando sugerir formatação de medidas monetárias (em TMDL, sem aspas externas; com negativo explícito: `"R$"\ #,0.00;-"R$"\ #,0.00;"R$"\ #,0.00`).
- **Nomenclatura de tabelas:** a convenção do kit é `fVendas`/`dCliente` (prefixo curto + PascalCase), mas respeite o que o modelo auditado já usa (`d_`, `f_`, `dim_`, `fat_` ou sem prefixo). Não force um padrão — se o modelo é consistente, está OK.
- **Variáveis DAX em português:** a regra `Avoid using '1-(x/y)' syntax` sugere usar VAR — nomes em português quando o resto do modelo estiver em PT, com o prefixo `__` do kit (D-18) (ex.: `VAR __Vendas = ...`; a Microsoft usa `_`).

## Regras que precisam de dados do Vertipaq Analyzer

Algumas regras dependem de anotações geradas pelo script `VertipaqAnnotations.csx` (script de anotações do Vertipaq Analyzer para Tabular Editor). Se o usuário não rodou esse script, elas não podem ser avaliadas:

- `AVOID_BI-DIRECTIONAL_RELATIONSHIPS_AGAINST_HIGH-CARDINALITY_COLUMNS` (cardinalidade > 100k)
- `REDUCE_USAGE_OF_LONG-LENGTH_COLUMNS_WITH_HIGH_CARDINALITY` (>500k linhas long-length)
- `SPLIT_DATE_AND_TIME` (datetime com horas não-zeradas)
- `LARGE_TABLES_SHOULD_BE_PARTITIONED` (>25M linhas sem partição)
- `FIX_REFERENTIAL_INTEGRITY_VIOLATIONS` (linhas com RI violada)

Quando o usuário pedir auditoria completa sem Vertipaq, avise no início: "As regras X, Y, Z precisam do Vertipaq Analyzer rodado primeiro. Quer que eu audite só as regras estruturais/DAX agora e você me manda o Vertipaq depois?"

Alternativa sem Tabular Editor: `EVALUATE INFO.STORAGETABLECOLUMNS()` e `EVALUATE INFO.STORAGETABLECOLUMNSEGMENTS()` trazem cardinalidade e tamanho por coluna; para integridade referencial, consulte `$SYSTEM.DISCOVER_STORAGE_TABLES` e filtre `RIVIOLATION_COUNT > 0`.

## Exemplo de correção (DAX)

**Violação encontrada:**
- Regra: `USE_THE_DIVIDE_FUNCTION_FOR_DIVISION` (🟡 Severity 2)
- Medida: `[Margem %]` na tabela `vw_Vendas`

**DAX original:**
```dax
Margem % = SUM(vw_Vendas[Lucro]) / SUM(vw_Vendas[Receita])
```

**Por que importa:** o operador `/` retorna erro quando o denominador é 0 ou BLANK, forçando o Power BI a mostrar "Infinito" ou erro em visuais. O DIVIDE resolve nativamente e ainda permite customizar o fallback.

**DAX corrigido:**
```dax
Margem % = 
DIVIDE(
    SUM(vw_Vendas[Lucro]),
    SUM(vw_Vendas[Receita]),
    BLANK()
)
```

Esse é o nível de detalhe esperado em cada violação — não só "troque / por DIVIDE", mas o porquê e o código pronto.

## Quando NÃO aplicar uma regra

Nem toda regra do BPA se aplica a todo modelo. Casos comuns onde vale ignorar:

- **Modelos pequenos (<100k linhas)**: regras de cardinalidade/partição não fazem diferença prática.
- **Modelos de prototipagem/POC**: descrições faltando, IsHidden errado não são prioridade.
- **Snowflake intencional**: algumas regras assumem star schema puro. Se o usuário tem motivo pra snowflake (ex.: hierarquia de produto), declare isso e não force o star.
- **Direct Query**: algumas regras que assumem Import (ex.: SummarizeBy None) podem ter comportamento diferente.
- **Calculation Groups**: podem legitimamente ter medidas "vazias" por design — não marque como violação.

Sempre contextualize: "Essa regra não se aplica porque [motivo]" em vez de ignorar silenciosamente.

## Referências externas úteis

Quando o usuário pedir mais profundidade sobre uma regra, aponte para os recursos originais:
- SQLBI (Marco Russo / Alberto Ferrari) — artigos citados em várias regras
- Elegant BI (Michael Kovalsky, criador do BPA) — blog com scripts e detalhes
- Microsoft Learn — docs oficiais de Power BI
- Tabular Editor docs — tabulareditor.com

## Idioma da resposta

Sempre responda em português brasileiro, com estilo direto e prático, sem enrolação, com exemplos concretos. Se o usuário escrever em outra língua, responda na língua dele. Os IDs das regras e nomes de propriedades do modelo permanecem em inglês (padrão do BPA/Tabular Editor).
