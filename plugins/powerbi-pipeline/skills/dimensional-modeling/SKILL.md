---
name: dimensional-modeling
description: "Skill para modelagem dimensional, modelo estrela, relacionamento, granularidade e desenho de modelo semântico Power BI: classificar fatos e dimensões, definir chaves e relacionamentos, escolher tipos de coluna e modo de armazenamento, criar ou validar a tabela calendário. Gatilhos: 'modelo estrela', 'fato ou dimensão', 'granularidade', 'relacionamento muitos-para-muitos', 'tabela calendário', 'Direct Lake ou Import'."
---

# Skill: Dimensional Modeling para Power BI

## Quando usar
Use ao identificar fatos, dimensões, chaves, granularidade, relacionamentos, tipos de coluna e regras de modelagem — antes de escrever TMDL (skill `tmdl`) e medidas (skill `dax`).

## Objetivo
Criar modelos simples, performáticos e compreensíveis para análise de dados.

## Princípios
- Preferir modelo estrela.
- Fatos no centro, dimensões ao redor.
- Evitar snowflake sem necessidade real.
- Evitar relacionamento muitos-para-muitos sem justificativa.
- Evitar filtro bidirecional como solução padrão.
- Separar fatos transacionais, snapshots e metas.
- Garantir granularidade clara para cada fato.
- Criar tabela calendário adequada para inteligência de tempo.
- Uma dimensão conformada quando vários fatos compartilham o mesmo conceito (`dCalendario` e `dVendedor` servem a `fVendas` e a `fMetas`).
- **Modo de armazenamento:** dados no OneLake (lakehouse/warehouse do Fabric) → Direct Lake; senão Import; DirectQuery só sob pedido explícito (latência e limitações de DAX). Tipos de partição correspondentes: `entity` (Direct Lake), `m` (Import/DirectQuery), `calculated` (tabela calculada). Registrar a escolha como decisão D-xx no `DECISIONS.md`.
- **Ordem de construção:** partições/consultas → colunas e tipos → relacionamentos → medidas. Medida antes de relacionamento gera retrabalho.

## Classificação de tabelas

### Fato
Contém eventos ou valores mensuráveis.
Exemplos:
- Vendas
- Pedidos
- Estoque
- Metas
- Financeiro

Prefixo `f` (D-18).

### Dimensão
Contém atributos para segmentação.
Exemplos:
- Cliente
- Produto
- Calendário
- Vendedor
- Canal
- Região

Prefixo `d` (D-18).

### Auxiliar
Tabela de suporte, parâmetro (what-if), bridge para muitos-para-muitos ou a tabela `Medidas` (D-17).
Só usar quando necessário.

## Checklist de granularidade
Para cada fato, responder:
- Uma linha representa o quê?
- Pedido?
- Item do pedido?
- Cliente por mês?
- Produto por loja por dia?
- Meta por vendedor por mês?

Fatos com granularidades diferentes não se misturam na mesma tabela; comparações entre eles acontecem por medidas (por exemplo, atingimento de meta = receita agregada no grão da meta).

## Colunas e tipos
- Chaves em `Int64`; nunca GUID nem texto como chave — substitua por inteiro na fonte ou no Power Query (skill `power-query-m`).
- Moeda em `Decimal` (4 casas, exato); nunca `Double` (impreciso e mais caro).
- Dividir DateTime em Data + Hora quando houver hora: reduz cardinalidade e permite relacionar a coluna de data ao calendário.
- `summarizeBy: none` em IDs, ano, mês, número de mês e qualquer coluna que não se soma.
- `isAvailableInMdx: false` em colunas ocultas sem `sortByColumn` nem hierarquia (economiza memória; não afeta relatórios).
- Ocultar chaves estrangeiras e colunas técnicas no fato; o usuário filtra pela dimensão.
- Mais de ~30 colunas visíveis numa tabela é sinal de desnormalização — quebrar em dimensões.
- Colunas de texto temporal (`MesNome`, `Trimestre`) sempre com `sortByColumn` para uma coluna numérica.

## Checklist de relacionamento
- Chaves têm unicidade no lado dimensão?
- Há nulos nas chaves?
- Há duplicidade inesperada?
- A direção de filtro é single sempre que possível?
- O relacionamento ativo é o principal para análise?
- Há necessidade de relacionamento inativo para USERELATIONSHIP? Inativo órfão (nenhuma medida usa `USERELATIONSHIP`) se remove.
- Sem chaves compostas: crie uma chave inteira única na fonte.
- Sem surrogate key nas tabelas fato (só nas dimensões).
- Relacionamentos bidirecionais e muitos-para-muitos somados abaixo de 30% do total; acima disso, revise o desenho.
- Nunca `USERELATIONSHIP` em medida sobre tabela com RLS — o motor bloqueia. Use `CROSSFILTER` ou uma dimensão role-playing.
- O relacionamento ativo é o principal para análise (data do pedido, não data de entrega).

## Tabela calendário
Regras (D-19):
- Criar `dCalendario` quando houver análise temporal.
- Ter coluna Data contínua (sem lacunas — pré-requisito da marcação como tabela de datas).
- Ter Ano, Mês, Número do Mês, Trimestre, Semana, Dia; nomes de mês e trimestre com `sortByColumn`.
- **Marcar como tabela de datas SEMPRE, imediatamente após criar** — `dataCategory: Time` na tabela + `isKey` na coluna de data (sintaxe exata na skill `tmdl` § 5.2). Não é opcional.
- **Se o modelo já tiver uma tabela calendário** (herdada/scaffold): verificar se está marcada; se não estiver, marcar antes de fechar o gate da fase.
- Desligar o auto date/time do Desktop (Opções → Carregamento de dados) para não gerar tabelas `LocalDateTable_*` escondidas.
- Preferir gerar o calendário no Power Query (função `fxGeraCalendario`, skill `power-query-m`) ou trazer da fonte; `CALENDAR`/`CALENDARAUTO` em DAX serve para protótipo.
- Em dimensões comuns, `isKey` na chave primária é opcional (a regra BPA `MARK_PRIMARY_KEYS` recomenda; a Microsoft não exige). Obrigatório mesmo só na tabela de datas (D-19).
- Evitar várias tabelas calendário sem necessidade; datas secundárias (entrega, vencimento) usam relacionamentos inativos com `USERELATIONSHIP` ou uma dimensão role-playing.

## Manutenção
- Remover colunas ocultas não referenciadas por medidas, relacionamentos, hierarquias ou visuais (com busca de dependências — skill `tmdl`, `references/edicao-avancada.md`).
- Remover relacionamentos inativos órfãos e perspectivas vazias.
- Corrigir violações de integridade referencial (chave no fato sem correspondente na dimensão): aparece como linha em branco na dimensão.

## Entregáveis
- Diagrama conceitual do modelo.
- Lista de fatos e dimensões com granularidade declarada.
- Lista de relacionamentos com direção e cardinalidade.
- Dicionário de dados (tipos, `summarizeBy`, descrição).
- Decisões de modelagem registradas no `DECISIONS.md` (modo de armazenamento, exceções ao modelo estrela, relacionamentos inativos e por quê).
