# AI readiness — preparar o modelo para Copilot e Data Agents

Categoria extra, fora do BPA. Aplique quando o modelo vai responder perguntas em linguagem natural
(Copilot no Power BI, Data Agents do Fabric). Para relatório puro, pule esta referência.

## O modo de consumo decide o investimento

| Consumo | Investimento no modelo |
|---|---|
| Relatórios e exploração ad hoc | Modelo estrela, medidas explícitas, tipos corretos (o BPA cobre) |
| Copilot / Data Agents | Tudo acima **mais** nomes de negócio, sinônimos, descrições escritas para IA, AI instructions, AI data schema |
| Os dois | Investimento completo |

Princípios: a base vem primeiro (nenhuma instrução de IA salva um modelo ruim); o Copilot lê nomes
e descrições **literalmente** (`VlrLiq` não é `Receita Líquida` para um modelo de linguagem);
o que precisa ser alcançável por linguagem natural tem de existir como medida explícita com
metadados (medidas implícitas, extension measures e lógica escondida em visual são invisíveis);
escreva descrições e instruções a partir de perguntas reais dos usuários, não de suposição.

## O que dá para aplicar de onde

| Item | Onde vive | Quem aplica |
|---|---|---|
| Nomes, descrições, relacionamentos, medidas, `isHidden`, tipos, `summarizeBy`, `isDefaultLabel`, `discourageImplicitMeasures` | Metadados TOM (TMDL ou MCP) | Você, direto no modelo |
| AI instructions, AI data schema (visibilidade e sinônimos), Verified Answers | Artefatos de IA do serviço | O usuário, na UI "Prep data for AI" do Power BI Service; você só sugere o texto |

Ao reportar, marque cada item com essa rota, para o usuário saber o que sai pronto e o que ele
configura na UI.

## Checklist (na ordem; se o item 1 falha, o item 4 não ajuda)

### 0. Contexto de negócio
- Entrevistar o usuário: processo, métricas-chave, perguntas frequentes, termos ambíguos.
- Ler os relatórios existentes sobre o modelo: as perguntas que eles respondem são as que o Copilot
  vai receber.
- Identificar métricas contenciosas (margem, orçamento, forecast costumam ter definições
  concorrentes entre áreas) — são o alvo mais valioso das AI instructions.
- Capturar o vocabulário de cada área (viram sinônimos).

### 1. Arquitetura
- Modelo estrela; `dataType` correto em toda coluna (o Copilot deriva agregação e filtro do tipo).
- Medida explícita para cada métrica-chave, inclusive as previsíveis (`Receita YTD`, `Crescimento
  MoM`, `Ticket Médio`): o Copilot acerta mais quando a métrica já existe.
- `discourageImplicitMeasures: true` no `model.tmdl` quando todas as agregações relevantes têm
  medida explícita (complementa a regra BPA `NUMERIC_COLUMN_SUMMARIZE_BY`).
- Consolidar ou diferenciar medidas duplicadas/sobrepostas.
- Hierarquias nas dimensões (`Ano > Trimestre > Mês > Dia`; `País > Estado > Cidade`).
- `summarizeBy: none` em IDs, ano, número de mês, CEP.
- `isDefaultLabel` na coluna que dá o nome natural de cada dimensão (`dProduto[Produto]`,
  `dCliente[Cliente]`): é como o Copilot descobre a coluna "nome" da tabela.
- Remover colunas e tabelas sem uso: poluem o schema que o Copilot vê.

### 2. Nomes
- Nomes legíveis em todo objeto visível (`Valor da Transação`, não `VlrTrans`).
- Nota sobre a convenção do kit: `fVendas`/`dCliente` e colunas PascalCase sem espaço são um
  trade-off. Renomear no visual **não** ajuda o Copilot, que lê o nome do modelo. Se o modelo
  alimentará Copilot ou Data Agent, prefira nomes com espaços (`Vendas`, `Cliente`, `Data da
  Venda`) e mantenha o prefixo só em objetos ocultos — ou compense com sinônimos no AI data schema.
- Idioma dos nomes visíveis = idioma em que o Copilot será perguntado.

### 3. Descrições
- `///` em toda tabela, coluna e medida visível.
- **O Copilot lê só os primeiros ~200 caracteres.** Comece pelo que importa: uso preferido,
  desambiguação contra campos parecidos, grão, unidade.
- Não repita o nome do campo; torne explícito o conhecimento implícito.
- Calculation groups: os *items* não aparecem como metadado; enumere-os na descrição da **coluna**
  do calculation group ("Use com medidas e a tabela de datas para: Atual, MTD, QTD, YTD, PY, YOY,
  YOY%"). Mesmo limite de 200 caracteres.
- Descrições não podem se contradizer entre campos relacionados.
- Não gere descrições só por IA sem contexto de negócio: elas tendem a repetir o que a estrutura já
  mostra. Valide com quem conhece o negócio.

### 4. AI instructions (usuário configura; você sugere)
Texto livre que o Copilot lê sempre. Conteúdo útil: roteamento de termos ambíguos ("margem →
`[Margem Bruta %]`"); siglas ligadas a objetos ("TMS = Total de Mídia, use `[Total Mídia]`");
definições de período (início do ano fiscal, sazonalidade); desambiguação de datas ("`Data da Venda`
é a principal; `Data de Envio` só para logística"); agrupamentos padrão ("sempre por trimestre");
tabelas prioritárias por tipo de pergunta; quando pedir esclarecimento; polaridade ("churn menor é
melhor"); orientação sobre calculation groups, UDFs e field parameters; preferências de visual.
Regras: conciso, sem contradizer descrições, nomes totalmente qualificados, sem duplicar lógica que
já está nas descrições, sem depender delas para regras inegociáveis (o modelo pode ignorar — corrija
o modelo), **até 10.000 caracteres**.

### 5. AI data schema (usuário configura; você sugere)
Define o que o Copilot enxerga e os sinônimos. Incluir só o que um usuário de negócio perguntaria;
incluir todas as dependências das medidas selecionadas; excluir medidas auxiliares, cálculos
intermediários, bridges e duplicatas. Não expor tudo por padrão. Só recomende mudar a visibilidade
de IA quando ela deve diferir da visibilidade do modelo (ex.: medida visível para relatórios, mas
fora do Copilot).

### 6. Verified Answers (usuário configura)
Visuais pré-construídos que o Copilot devolve para perguntas específicas. Sugira candidatos
(as perguntas mais frequentes com resposta visual estável); a configuração é na UI.

## Como auditar

Com pbi-cli ou MCP: `EVALUATE INFO.VIEW.MEASURES()` e `INFO.VIEW.COLUMNS()` trazem `Description`
e `IsHidden` — filtre visíveis sem descrição e descrições acima de 200 caracteres;
`INFO.VIEW.TABLES()` mostra tabelas sem `isDefaultLabel` (coluna `DefaultDetailRowsDefinition`
não; verifique a propriedade no TMDL). Reporte na estrutura padrão da skill, com a rota
(modelo × UI) em cada item.

Referência: Microsoft Learn, "Prepare your data for AI" (Copilot no Power BI).
