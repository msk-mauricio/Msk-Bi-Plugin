---
name: requirements-discovery
description: "Skill para transformar transcrições, anotações e conversas com cliente em levantamento de requisitos, dores, KPIs e critérios de aceite para Power BI. Gatilhos: 'levanta os requisitos', 'extrai os KPIs dessa transcrição', 'matriz de rastreabilidade', 'o que o cliente pediu'."
---

# Skill: Requirements Discovery para Projetos Power BI

## Quando usar
Use quando houver transcrição de reunião, ata, briefing, mensagens do cliente, áudio transcrito ou anotações soltas.

## Objetivo
Converter linguagem de negócio em requisitos claros, mensuráveis e rastreáveis para construção de dashboard.

**Regra de ouro:** não pergunte ao cliente o que já está no material. Se a transcrição diz "o diretor olha isso toda segunda", audiência e frequência estão resolvidas — registre `[CONFIRMADO]` com a citação. Pergunte só o irresolvível (vai para `pendencias-cliente.md`).

## Processo

### 0. Audiência e decisão
Fixe antes de extrair dores — a audiência decide o tipo de página depois (Fases 5 e 6):
- **Audiência:** Executivos (KPIs, tendências, riscos) / Analistas (exploração, drilldown, tabelas) / Operadores (monitoramento, exceções, filas de ação) / Externo (narrativa guiada, poucos slicers).
- **Trabalho a ser feito:** entender a história / acompanhar performance / achar outliers / comparar entidades ou segmentos / explorar registros individuais / revisão recorrente.
- **Tom:** executivo, operacional, narrativo.
- **Critério de sucesso:** complete "o relatório funcionou se…". Ex.: "…o diretor comercial identifica na segunda-feira, sem ajuda, quais vendedores fecharam abaixo de 90% da meta".

### 1. Leitura e classificação
Classificar trechos em:
- Dor operacional.
- Dor gerencial.
- Pedido explícito.
- Necessidade implícita.
- Regra de negócio.
- Fonte de dados citada.
- Indicador citado.
- Decisão esperada.
- Pendência de validação.

### 2. Extração de dores
Para cada dor, registrar:
- Dor declarada.
- Evidência textual (citação literal).
- Área impactada.
- Impacto no negócio.
- Frequência do problema.
- Consequência se não resolver.

### 3. Perguntas de negócio
Converter dores em perguntas, por exemplo:
- Quanto vendemos por período?
- Qual vendedor está abaixo da meta?
- Quais clientes reduziram compra?
- Quais produtos têm maior margem?
- Onde há ruptura, atraso ou perda de oportunidade?

### 4. KPIs candidatos
Para cada KPI:
- Nome do indicador.
- Objetivo.
- Fórmula de negócio.
- Granularidade.
- Filtros necessários.
- Dimensões de análise.
- Fonte de dados.
- Frequência de atualização.
- Critério de aceite.
- **Escopo:** primeira entrega / diferido.
- **Interações esperadas:** slicers globais ou por página; busca quando a dimensão tem alta cardinalidade (ex.: nome de cliente); drill-through para detalhe; bookmarks/navegação.

### 5. Regras de negócio
Separar regras confirmadas de hipóteses.

Use marcação:
- `[CONFIRMADO]`
- `[HIPÓTESE]`
- `[PENDENTE CLIENTE]`

### 6. Inventário do modelo existente (se houver)
Quando o cliente já tem modelo/PBIP, inventarie antes de propor KPIs. Ordem de fontes — use a primeira disponível:
1. MCP `powerbi-modeling-mcp` (modelo aberto no Desktop) — **somente leitura** (D-14/D-15, ver skill `desktop-bridge`).
2. `pbi connect` e `pbi dax execute --file inventario.dax`, com `EVALUATE INFO.VIEW.TABLES()`, `EVALUATE INFO.VIEW.MEASURES()` e `EVALUATE INFO.VIEW.RELATIONSHIPS()`.
3. Leitura dos `.tmdl` em `<Nome>.SemanticModel/definition/`.

Template:

```md
Fatos: fVendas (grão: item de pedido; chaves: IdCliente, IdProduto, IdVendedor, Data), fMetas (vendedor × mês)
Dimensões: dCalendario, dCliente, dProduto, dVendedor
Medidas existentes: [Receita Líquida], [Qtd Vendida]
Trabalho de modelo provavelmente faltando: [% Atingimento Meta]; sortByColumn em dCalendario[Nome Mês]; coluna de busca em dCliente
Riscos: IdCliente nulo em 3% de fVendas; relacionamento fMetas→dCalendario inativo; dCliente[Nome] com 40 mil valores
```

O resultado alimenta a coluna `Status` da matriz: `[VIÁVEL]` (o modelo já responde), `[REQUER MODELO]` (falta medida, coluna ou relacionamento — insumo para Fases 3/4), `[REQUER FONTE]` (o dado não existe em nenhuma tabela — vira pendência do cliente ou de Power Query na Fase 2). Sem modelo existente, use o status do template canônico.

## Matriz obrigatória
Gerar a matriz no formato canônico único do kit (template: `docs/templates/matriz-rastreabilidade-template.md`):

```md
| Dor | Pergunta de negócio | KPI | Fórmula de negócio | Fonte | Medida DAX | Visual | Página | Prioridade | Status |
|---|---|---|---|---|---|---|---|---|---|
| Não sabemos quem está abaixo da meta | Qual vendedor está abaixo da meta? | % Atingimento Meta | Receita Líquida ÷ Meta do período | fVendas, fMetas | - | - | - | Alta | [REQUER MODELO] |
```

Na Fase 1, as colunas **Medida DAX / Visual / Página** nascem vazias (`-`) — são preenchidas pelo `dax-specialist` (Fase 4) e pelo `pbir-report-builder` (Fase 6).

## Entregáveis
- `docs/levantamento-requisitos/levantamento-requisitos.md` — seções: Audiência e decisão; Dores; Perguntas de negócio; KPIs; Regras de negócio; Inventário do modelo (se houver); Entrega e restrições; Escopo da primeira entrega × diferido; Interações esperadas.
- `docs/levantamento-requisitos/matriz-rastreabilidade.md` — a matriz canônica.
- `docs/levantamento-requisitos/pendencias-cliente.md` — só itens `[PENDENTE CLIENTE]`, cada um com a pergunta exata a fazer.

### Bloco "Entrega e restrições"
- **Alvo:** PBIP local / workspace existente / modelo + relatório novos no Fabric / atualizar relatório existente / decidir depois.
- **Permissão de editar o modelo:** sim / não / só medidas.
- **Acessibilidade:** WCAG AA por padrão; exigências extras.
- **Ressalvas de dados:** lacunas, atrasos de carga, campos não confiáveis.
- **Ferramental disponível:** Power BI Desktop (e `desktop-bridge`), pbi-cli, MCP `powerbi-modeling-mcp`.

### Escopo da primeira entrega × diferido
O que entra agora (KPIs e páginas) e o que fica para depois, com o motivo. Itens diferidos não entram na matriz da primeira entrega como prioridade Alta.

### Interações esperadas
Slicers globais (período, região) e por página; busca para alta cardinalidade; drill-through (ex.: Vendedores → Clientes); bookmarks/navegação. Insumo direto para o mockup (Fase 5) e o PBIR (Fase 6).

## Critérios de qualidade
- Nenhum KPI sem pergunta de negócio.
- Nenhuma pergunta de negócio sem decisão esperada.
- Nenhuma regra crítica deve ficar implícita.
- Distinguir claramente necessidade real de solução pedida pelo cliente.
- Nenhuma pergunta ao cliente cuja resposta já esteja no material.
