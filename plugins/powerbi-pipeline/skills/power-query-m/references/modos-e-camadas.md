# Modos de armazenamento e camadas de preparação

O mesmo código M vale coisas diferentes conforme o modo da tabela. Em Import, folding é otimização: quebrou, fica lento. Em DirectQuery, folding é requisito: quebrou, não funciona. E em Direct Lake não há M nenhum — a preparação migrou para outro lugar.

Esta referência responde duas perguntas de arquitetura que mudam a auditoria antes de olhar qualquer step: **em que modo essa tabela está** e **onde a preparação deveria acontecer**.

## Sumário

1. [Onde o M vive em cada modo](#1-onde-o-m-vive-em-cada-modo)
2. [DirectQuery — o M vira gerador de SQL](#2-directquery--o-m-vira-gerador-de-sql)
3. [Dual — regras de DirectQuery numa tabela que às vezes é Import](#3-dual--regras-de-directquery-numa-tabela-que-às-vezes-é-import)
4. [Tabela híbrida — Import com a última partição em DirectQuery](#4-tabela-híbrida--import-com-a-última-partição-em-directquery)
5. [Direct Lake — sem M](#5-direct-lake--sem-m)
6. [Parâmetros M dinâmicos](#6-parâmetros-m-dinâmicos)
7. [Dataflow Gen2 como camada de staging](#7-dataflow-gen2-como-camada-de-staging)
8. [Checklist de auditoria por modo](#8-checklist-de-auditoria-por-modo)

---

## 1. Onde o M vive em cada modo

Antes de auditar, descubra o modo. No TMDL ele está na partição; no Desktop, em Model view → tabela → Properties → Advanced → Storage mode.

| Modo | TMDL | O M existe? | O que a auditoria cobra |
|---|---|---|---|
| **Import** | `partition fVendas = m` / `mode: import` | Sim, e roda no refresh | Tudo que está nas outras referências desta skill |
| **DirectQuery** | `mode: directQuery` | Sim, mas só como gerador de SQL | Folding total — seção 2 |
| **Dual** | `mode: dual` | Sim, com as mesmas restrições do DirectQuery | Seções 2 e 3 |
| **Híbrida** | várias partições `m`, a última em DirectQuery | Sim | `RangeStart`/`RangeEnd` + seção 2 na partição quente |
| **Direct Lake** | `partition dProduto = entity` / `mode: directLake` | **Não** | Nada aqui; a preparação está no Lakehouse — seção 5 |

Pelo modelo aberto ou publicado, `EVALUATE INFO.PARTITIONS()` traz `Mode` e `QueryDefinition` de cada partição — é o inventário de modo e M numa consulta só.

**Modelo composto** é um modelo com tabelas em mais de um modo. É a configuração em que essa distinção mais dói: `fVendas` em DirectQuery e `dCliente` em Import na mesma auditoria seguem regras diferentes de M.

---

## 2. DirectQuery — o M vira gerador de SQL

### 🔴 A regra única: tudo tem que foldar

Em DirectQuery nada é importado. Cada visual dispara consultas, e as etapas M precisam se condensar em **uma consulta nativa** enviada à fonte. Etapa que não folda não degrada em silêncio como no Import: ou a operação nem é oferecida na UI, ou a consulta falha pedindo que você simplifique a lógica ou mude a tabela para Import.

Consequência prática: metade do repertório de M sai de cena.

| Fora de DirectQuery | Por quê |
|---|---|
| `Table.Buffer`, `List.Buffer` | Materializam local — não existe "local" aqui |
| Funções `fx` em `Table.AddColumn`/`Table.TransformColumns` | Sem tradução para SQL |
| `List.Generate`, `List.Accumulate`, `Table.AddIndexColumn` | Idem |
| `fxGeraCalendario` e qualquer tabela gerada em M | `dCalendario` tem que vir da fonte (ou ser Import num modelo composto) |
| `Text.Proper` | Não tem equivalente SQL |
| `try/otherwise` linha a linha | Vira avaliação local |
| Merge com fonte que não folda | Quebra a consulta única |
| Stored procedure e CTE | Não são suportadas de forma que permita folding em DirectQuery |
| Fontes OLAP (SAP BW) | Não aceitam transformação na query: o modelo externo é exposto inteiro |

O corolário para a auditoria: numa tabela DirectQuery, "renomear steps e organizar" continua valendo, mas **toda sugestão de transformação tem que passar antes pelo teste do View Native Query**. Se a correção exige quebrar folding, a recomendação certa é outra: fazer na fonte (view, coluna materializada) ou mudar a tabela para Import.

### 🔴 Filtro de data relativa vira literal fixo

Essa é a armadilha que mais gera "o relatório parou no tempo". Um filtro relativo montado no Power Query ("últimos 14 dias") é traduzido para uma **data literal** na consulta nativa, calculada quando a definição da query foi avaliada. Em Import isso se corrige a cada refresh; em DirectQuery, que não tem refresh de dados, a data congela.

```m
// ❌ Em DirectQuery: vira WHERE data_venda >= '2026-08-21' e fica assim para sempre
ultimos14Dias = Table.SelectRows(vw_vendas,
    each [data_venda] >= Date.AddDays(Date.From(DateTime.LocalNow()), -14))
```

Lógica relativa a "hoje" pertence ao modelo (coluna de offset em `dCalendario`, medida com `TODAY()`) ou à camada de relatório, nunca ao M de uma tabela DirectQuery.

### 🔴 Um milhão de linhas de resultado intermediário

Qualquer consulta ou operação intermediária que devolva mais de 1.000.000 de linhas falha (capacidades Premium podem elevar o teto). Isso torna filtro cedo e chave numérica não uma boa prática, mas condição de funcionamento.

### 🟡 Outras restrições que aparecem como bug de dado

- **Fonte case-sensitive.** O engine do Power BI é case-insensitive e assume que a fonte já eliminou duplicados. Com fonte case-sensitive, `ACME` e `Acme` viram duplicata e o resultado é indefinido. Normalize o casing na origem ou no M — `Text.Upper` folda em SQL Server.
- **Precisão de tempo até segundos.** Milissegundos precisam ser truncados na origem.
- **Texto acima de 32.764 caracteres** não é suportado.
- **Timeout de 4 minutos por consulta** no Serviço. Se a fonte não responde em segundos, DirectQuery é a escolha errada antes de ser um problema de M.
- **Joins em coluna calculada ou `uniqueidentifier`** derrubam o uso de índice: materialize a chave na fonte.

### Mudança de modo é caminho de mão única

Não dá para converter um modelo Import inteiro em DirectQuery. O caminho existe na outra direção: uma tabela criada por conexão DirectQuery pode virar Import ou Dual — **desde que todas as transformações aplicadas ainda foldem** — e essa conversão não tem volta (exceto na modelagem web e na edição ao vivo, que têm controle de versão).

---

## 3. Dual — regras de DirectQuery numa tabela que às vezes é Import

Dual é a tabela que responde do cache quando dá e vai à fonte quando precisa. Existe para modelo composto: com `fVendas` em DirectQuery e `dCliente` em Import, a relação entre elas é *limitada* (o `JOIN` não pode ser empurrado para a fonte). Marcando `dCliente` como Dual, ela pode agir como DirectQuery na hora do join e como Import na hora de popular um slicer.

**O que isso significa para o M — e é o ponto que passa despercebido:** *tabelas Dual têm as mesmas restrições funcionais das tabelas DirectQuery*, transformações M incluídas. Ou seja: acrescentar um `Table.Buffer` ou uma coluna com função `fx` numa dimensão Dual não deixa a query lenta — deixa a tabela inválida naquele modo.

Outros pontos de auditoria:

- **Propagação.** Ao converter uma tabela para Import, o Desktop oferece marcar as dimensões como Dual e calcula o conjunto mínimo, percorrendo só o lado *um* das relações um-para-muitos. Aceitar a sugestão costuma ser certo; marcar tudo como Dual, não.
- **Cache pode divergir da fonte.** Consulta que mistura coluna de tabela Dual com medida de tabela DirectQuery vai inteira à fonte; a mesma coluna sozinha vem do cache. Se o cache está velho, os dois números não batem, e o engine não tenta disfarçar. Dual é otimização de performance, não garantia de consistência.
- Dual é oferecido ao converter uma tabela DirectQuery — vale a mesma regra de mão única da seção 2.

---

## 4. Tabela híbrida — Import com a última partição em DirectQuery

A tabela híbrida junta os dois mundos: histórico em partições Import, janela mais recente em DirectQuery, para ter dado quase em tempo real sem abrir mão da compressão. É a opção "Get the latest data in real time with DirectQuery" da policy de Incremental Refresh.

Para o M isso significa acumular os dois conjuntos de exigências:

- O filtro `>= RangeStart and < RangeEnd` foldando, como em [`incremental-refresh.md`](incremental-refresh.md) — sem isso não há particionamento.
- Todas as restrições da seção 2, porque a partição quente é DirectQuery de verdade.

Na prática: se a query passa no teste de DirectQuery, ela serve para híbrida; se só passa no teste de Import, a policy pode ser configurada mas a partição em tempo real vai falhar.

---

## 5. Direct Lake — sem M

Tabela Direct Lake lê a tabela delta do OneLake direto: a partição é `entity`, não `m`, e **não existe código M para auditar**. Não é query faltando, e nada desta skill se aplica à tabela em si.

O que muda é o endereço da auditoria: a preparação que estaria no Power Query passou a viver no Lakehouse — notebook, pipeline ou Dataflow Gen2 (seção 7). Quando o cliente pergunta "onde eu limpo o CNPJ agora?", a resposta é lá, não aqui.

Dois detalhes que voltam a nos interessar:

- **Direct Lake on SQL cai para DirectQuery** quando a origem é uma view, quando há segurança granular no SQL ou quando um guardrail é atingido. Nesses momentos as regras da seção 2 valem para a consulta gerada.
- **V-Order** no destino melhora a leitura em Direct Lake. Se o Dataflow Gen2 grava a tabela que o modelo Direct Lake consome, deixe a compressão V-Order ligada nesse destino (é o padrão).

---

## 6. Parâmetros M dinâmicos

É o único recurso em que o M continua sendo protagonista dentro de DirectQuery: o parâmetro deixa de ter valor fixo e passa a receber o que o usuário selecionou no slicer, entrando na consulta enviada à fonte. Em vez de filtrar depois, filtra na origem.

### Como monta

1. Crie o parâmetro (Manage Parameters) e referencie-o na query.
2. Crie uma tabela auxiliar com os valores possíveis. A coluna precisa ter nome **diferente** de qualquer coluna real do modelo: se repetir o nome, a seleção do usuário também vira filtro comum, além de alimentar o parâmetro. Para escolher a UF, por exemplo, crie `dUfSelecao` com a coluna `UfEscolhida` — não reaproveite `dVendedor[Uf]`.
3. Em Model view, selecione essa coluna → Properties → Advanced → **Bind to parameter**, e escolha o parâmetro. O tipo da coluna tem que bater com o tipo do parâmetro.
4. Multi-select: `Não` exige slicer de seleção única; `Sim` exige que a query trate lista.

```m
// fVendas em DirectQuery, filtrada pela UF escolhida no slicer.
// ufParametro (Text) está ligado a dUfSelecao[UfEscolhida].
let
    Source = Sql.Database(servidorSQL, bancoSQL),
    vw_vendas = Source{[Schema="dbo", Item="vw_vendas"]}[Data],
    // ✅ operação M que folda: o conector monta o WHERE, sem concatenar texto
    filtroUf = Table.SelectRows(vw_vendas, each [uf] = ufParametro)
in
    filtroUf
```

### 🔴 Injeção: nunca concatene o parâmetro na consulta nativa

Quem escolhe o valor do parâmetro é o leitor do relatório. Concatenar esse valor dentro de uma string de query nativa entrega a ele a possibilidade de reescrever a consulta — comentar o resto do `WHERE` e ver dados que não deveria, por exemplo.

```m
// ❌ Injeção: o valor do slicer vira texto dentro da query
Source = Sql.Database(servidorSQL, bancoSQL,
    [Query = "SELECT * FROM vw_vendas WHERE uf = '" & ufParametro & "'"])
```

As saídas corretas, em ordem de preferência: consumir o parâmetro por operação M que folda (como no exemplo bom acima), usar o mecanismo de parâmetros da própria fonte (`Value.NativeQuery(..., [uf = ufParametro], [EnableFolding = true])`, `declare query_parameters` no Kusto) ou invocar uma stored procedure parametrizada.

### Limites que decidem se dá para usar

- **Tipos não suportados:** Any, Duration, True/False, Binary.
- **Filtros que não acionam o parâmetro:** data relativa, hora relativa, TopN, hierarquia, filtros de exclusão, cross-highlight, drill-down e drill cruzado.
- **Operações não suportadas:** `And`, contém, maior que, menor que, começa com, é vazio e as respectivas negações. Sobra igualdade e lista de valores.
- **Sem RLS e sem agregações.**
- Um parâmetro liga a um único campo, e vice-versa.
- Parâmetro `Date/Time` precisa ser convertido na query: `DateTime.Date(dataParametro)`.
- Nome do parâmetro sem espaço e fora das palavras reservadas do DAX — a convenção da casa (`dataInicial`, `ufParametro`) já resolve.
- Em fontes SQL, cada mudança de valor pode abrir a caixa de aprovação de consulta nativa (desligável em Options → Security).

---

## 7. Dataflow Gen2 como camada de staging

Dataflow é Power Query rodando na nuvem, com resultado persistido. Para esta skill, é a resposta para o problema que [`performance.md` §5](performance.md#5-tablebuffer-e-listbuffer) levanta: **referência não é cache** — e entre arquivos .pbip diferentes, nem isso existe. Se três modelos repetem a mesma limpeza da mesma origem, ela roda três vezes, e qualquer correção precisa ser feita três vezes.

### 🟡 Quando vale a pena

Vale quando:

- A mesma transformação alimenta **mais de um modelo** — o dataflow vira a fonte única.
- A origem é lenta, sem folding ou instável (planilha em rede, API paginada), e você quer pagar esse custo uma vez por dia em vez de a cada refresh de cada modelo.
- A regra de negócio precisa ser central e auditável (a limpeza de CNPJ, o de-para de filial).
- Você quer preparar dado para Direct Lake sem escrever notebook.

Não vale quando o projeto tem um modelo só e poucas queries: o dataflow acrescenta latência (mais um refresh na corrente), consumo de capacidade e mais um lugar onde procurar o bug. Exige capacidade Fabric, trial ou Premium.

### O que muda no M

O M é o mesmo. O que muda é onde ele roda e o que acontece na saída:

- **Staging.** Por padrão as queries são "staged": o resultado vai para um Lakehouse interno do próprio dataflow (os itens `DataflowsStagingLakehouse` e `DataflowsStagingWarehouse` que aparecem no workspace são de sistema — não mexa). Isso costuma acelerar, porque as etapas seguintes podem foldar contra o endpoint SQL em vez de processar em memória. Quando o destino é Lakehouse, o staging vem **desligado** por padrão (grava direto). Para destino Warehouse, staging é **obrigatório**.
- **Destinos de saída.** Lakehouse (tabelas ou arquivos), Warehouse, Fabric SQL database, KQL database, Azure SQL, Azure Data Lake Gen2, Snowflake, PostgreSQL, SharePoint. Cada query tabular pode ter o seu; funções e listas não podem ter destino.
- **O destino tem contrato de schema**, e é aqui que a auditoria de M ganha um item novo:

| Configuração | O que acontece a cada refresh |
|---|---|
| Automatic settings (Lakehouse, Azure SQL) | Replace + mapeamento gerenciado + **drop and recreate**: relacionamentos e medidas criados na tabela de destino somem |
| Manual + dynamic schema | Recria a tabela quando o schema muda — mesmo efeito quando muda |
| Manual + fixed schema | Só as linhas são substituídas; relacionamentos e medidas sobrevivem. Publicação falha se a query mudar de schema |

Warehouse e Snowflake aceitam **apenas** fixed schema. Regra prática: destino que outras pessoas modelam em cima pede fixed schema.

- 🟡 **Nullable importa aqui.** No modelo semântico, `type number` e `type nullable number` dão no mesmo ([`qualidade-e-seguranca.md` §3](qualidade-e-seguranca.md#3-tratamento-de-nulls)). Gravando em destino, não: uma coluna detectada como não-nullable derruba o refresh com `E104100 ... We can't insert null data into a non-nullable column`. A correção é tipar explicitamente com `type nullable text` / `type nullable Int64.Type` na query — e, se a tabela de destino já foi criada errada, apagá-la, remover o destino, corrigir os tipos e reconfigurar.
- 🔵 **Vacuum no Lakehouse de destino** deve ficar desligado quando há refresh incremental em cima — ele interfere no processo.

### Como o modelo consome

Aqui mora a diferença entre gerações que mais confunde:

- **Gen1** guarda o resultado no próprio armazenamento interno e o conector de dataflow oferece DirectQuery.
- **Gen2 não oferece DirectQuery pelo conector de dataflow.** Consumido assim, é Import e ponto.

Se você precisa de DirectQuery, Dual ou Direct Lake em cima do dado preparado, mande o Gen2 gravar em Lakehouse ou Warehouse e conecte o modelo ao endpoint SQL ou à tabela delta. Aí o dado volta a ser uma fonte que folda (seção 2) ou uma entidade Direct Lake (seção 5).

### Versionamento

Desde abril de 2026 todo Dataflow Gen2 novo nasce com suporte a CI/CD e integração com Git — a versão sem esse suporte não pode mais ser criada, e as existentes seguem funcionando (migráveis por *Save As*). Na prática, o M do dataflow passa a viver em `Mashup.pq` no repositório, versionado ao lado do `.pbip`. As convenções de nomenclatura e organização desta skill valem lá dentro exatamente como valem no Desktop.

---

## 8. Checklist de auditoria por modo

Antes de aplicar qualquer checklist das outras referências, confirme o modo e some estes itens:

**DirectQuery e Dual**
- [ ] Todo step passa no View Native Query (não só o filtro)
- [ ] Sem `Table.Buffer`, função `fx` em coluna, índice, pivot dinâmico ou tabela gerada em M
- [ ] Sem filtro de data relativa no M (a lógica de "hoje" está no modelo ou no relatório)
- [ ] Nenhuma operação intermediária passa de 1.000.000 de linhas
- [ ] Casing normalizado se a fonte é case-sensitive
- [ ] Chaves de join são numéricas e materializadas na fonte (não calculadas em M)
- [ ] Se há parâmetro dinâmico: valor consumido por operação que folda, nunca concatenado em consulta nativa

**Híbrida**
- [ ] Tudo do bloco acima, mais o checklist de [`incremental-refresh.md`](incremental-refresh.md)

**Direct Lake**
- [ ] Nenhuma tabela `entity` foi reportada como "query faltando"
- [ ] A preparação equivalente foi localizada (notebook, dataflow, pipeline) e auditada lá

**Dataflow Gen2**
- [ ] Existe motivo declarado para a camada (mais de um consumidor, origem cara, regra central)
- [ ] Staging coerente com o destino (obrigatório para Warehouse, desligado por padrão para Lakehouse)
- [ ] Destino com fixed schema quando a tabela recebe relacionamentos ou medidas
- [ ] Colunas que aceitam vazio tipadas como `type nullable ...`
- [ ] Consumo compatível com o modo pretendido (Gen2 pelo conector é Import; para DirectQuery/Direct Lake, passe por Lakehouse ou Warehouse)

---

## Referências externas

- [DirectQuery in Power BI — when to use, limitations](https://learn.microsoft.com/power-bi/connect-data/desktop-directquery-about)
- [Table storage mode (Import, DirectQuery, Dual)](https://learn.microsoft.com/power-bi/transform-model/desktop-storage-mode)
- [Dynamic M query parameters](https://learn.microsoft.com/power-bi/connect-data/desktop-dynamic-m-query-parameters)
- [Diferenças entre Dataflow Gen1 e Gen2](https://learn.microsoft.com/fabric/data-factory/dataflows-gen2-overview)
- [Destinos e configurações do Dataflow Gen2](https://learn.microsoft.com/fabric/data-factory/dataflow-gen2-data-destinations-and-managed-settings)
