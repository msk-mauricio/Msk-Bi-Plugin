# Referência da estrutura PBIP/PBIR

Este documento reúne a hierarquia de arquivos, os esquemas JSON e a sintaxe TMDL dos projetos Power BI no formato moderno PBIP/PBIR, além das mecânicas de filtros, expressões, formatação, tema, imagens e slicers necessárias para escrever `visual.json`, `page.json` e `report.json` à mão.

Convenções usadas nos exemplos:

- Projeto de exemplo genérico (fictício) — modelo `ProjetoVendas`; tabelas fato `fVendas` e `fMetas`; dimensões `dCliente`, `dProduto`, `dVendedor` e `dCalendario`; tabela de medidas `Medidas` (`Total Vendas`, `Margem %`, `Total Meta`, `Atingimento %`, `Qtd Pedidos`).
- Fonte de verdade para nomes de tipos de visual, papéis (wells) e propriedades: o CLI `powerbi-report-author` — `catalog describe <tipo>`, `formatting list-objects <tipo>`, `formatting describe-object <tipo> <objeto> --pretty`, `expr encode --kind <tipo> <valor>`. Os valores desta referência foram conferidos com a versão 0.1.4 do CLI e com os schemas públicos (`page/2.1.0`, `report/3.3.0`, `visualContainer/2.9.0`, `visualConfiguration/2.3.0`, `filterConfiguration/1.3.0`, `semanticQuery/1.4.0`, `formattingObjectDefinitions/1.5.0`).
- Validação: `powerbi-report-author validate <caminho.Report>`; conferência visual no Desktop: `powerbi-desktop screenshot <pageId>`.
- Todos os blocos de código JSON são JSON válido. Quando um exemplo é parcial (um trecho de `objects`, por exemplo), o texto acima dele diz onde ele se encaixa.
- **Precedência neste kit:** para sintaxe TMDL de baixo nível e schemas JSON PBIR, prefira as skills de plugin `pbip:tmdl` e `pbip:pbir-format` quando disponíveis na sessão; para validação, `pbip:pbip-validator` / skill `qa-validation`. Esta referência é o conhecimento de fallback e cobre as convenções do kit.
- **Layout do projeto no kit:** os artefatos ficam em `powerbi/<NomeDoProjeto>.Report/` e `powerbi/<NomeDoProjeto>.SemanticModel/` (ver CLAUDE.md/AGENTS.md § Power BI artifact layout). Nos exemplos abaixo, `ProjetoVendas` = `<NomeDoProjeto>`.

## Sumário

1. [Hierarquia do projeto](#1-hierarquia-do-projeto)
2. [Arquivo `.pbip`](#2-arquivo-pbip)
3. [Estrutura do relatório (PBIR)](#3-estrutura-do-relatório-pbir)
4. [Filtros (`filterConfig`)](#4-filtros-filterconfig)
5. [Árvore de expressões](#5-árvore-de-expressões)
6. [Formatação condicional](#6-formatação-condicional)
7. [Seletores](#7-seletores)
8. [Tabela e matriz (`tableEx` e `pivotTable`)](#8-tabela-e-matriz-tableex-e-pivottable)
9. [`page.json` avançado: interações, drillthrough, painel de filtros, acessibilidade](#9-pagejson-avançado-interações-drillthrough-painel-de-filtros-acessibilidade)
10. [Cascata de formatação e estratégia de cor](#10-cascata-de-formatação-e-estratégia-de-cor)
11. [Tema — estrutura do JSON](#11-tema--estrutura-do-json)
12. [Imagens](#12-imagens)
13. [Slicers](#13-slicers)
14. [IDs — formato e geração](#14-ids--formato-e-geração)
15. [Catálogo de `visualType`](#15-catálogo-de-visualtype)
16. [Modelo semântico (`.pbism`, `diagramLayout.json`)](#16-modelo-semântico-pbism-diagramlayoutjson)
17. [TMDL resumido](#17-tmdl-resumido)
18. [URLs de `$schema`](#18-urls-de-schema)
19. [CLI `powerbi-report-author` — comandos usados nesta referência](#19-cli-powerbi-report-author--comandos-usados-nesta-referência)

---

## 1. Hierarquia do projeto

```
ProjetoVendas/
├── ProjetoVendas.pbip                            # Manifesto do projeto
├── .gitignore                                   # Regras de ignore geradas pelo Desktop
│
├── ProjetoVendas.Report/                         # Artefato de relatório
│   ├── definition.pbir                          # Metadados do relatório + referência ao modelo
│   ├── .platform                                # Metadados de integração com o Fabric
│   ├── .pbi/
│   │   ├── localSettings.json                   # Configurações pessoais (IGNORADO no Git)
│   │   └── cache.abf                            # Cache local (IGNORADO no Git)
│   ├── definition/
│   │   ├── version.json                         # Versão do formato PBIR
│   │   ├── report.json                          # Configurações globais, temas, recursos
│   │   ├── pages/
│   │   │   ├── pages.json                       # Ordem das páginas e página ativa
│   │   │   └── <IdDaPagina>/
│   │   │       ├── page.json                    # Dimensões, fundo, filtros, interações
│   │   │       └── visuals/
│   │   │           └── <IdHexDoVisual>/
│   │   │               └── visual.json          # Definição de um visual
│   │   └── bookmarks/
│   │       ├── bookmarks.json                   # Lista de bookmarks
│   │       └── <IdDoBookmark>.bookmark.json     # Estado de um bookmark
│   ├── CustomVisuals/
│   │   └── <IdDoVisual>/
│   │       ├── package.json
│   │       └── resources/
│   │           ├── .pbiviz.json
│   │           ├── *.js
│   │           ├── *.css
│   │           └── icon.png
│   └── StaticResources/
│       ├── RegisteredResources/                 # Imagens do usuário, temas customizados
│       └── SharedResources/                     # Temas base (BaseThemes/)
│
└── ProjetoVendas.SemanticModel/                  # Artefato de modelo semântico
    ├── definition.pbism                         # Metadados do modelo
    ├── .platform                                # Metadados de integração com o Fabric
    ├── diagramLayout.json                       # Layout da exibição de diagrama
    ├── .pbi/
    │   ├── localSettings.json                   # IGNORADO no Git
    │   └── cache.abf                            # IGNORADO no Git
    └── definition/
        ├── database.tmdl                        # Nível de compatibilidade
        ├── model.tmdl                           # Configuração do modelo, cultura, refs de tabelas
        ├── relationships.tmdl                   # Todos os relacionamentos
        ├── tables/
        │   ├── fVendas.tmdl                     # Esquema da tabela + consulta M
        │   ├── dProduto.tmdl
        │   ├── dCalendario.tmdl
        │   └── Medidas.tmdl                     # Tabela dedicada de medidas
        └── cultures/
            └── pt-BR.tmdl                       # Metadados linguísticos
```

---

## 2. Arquivo `.pbip`

**Arquivo:** `ProjetoVendas.pbip`

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/pbip/pbipProperties/1.0.0/schema.json",
  "version": "1.0",
  "artifacts": [
    {
      "report": {
        "path": "ProjetoVendas.Report"
      }
    }
  ],
  "settings": {
    "enableAutoRecovery": true
  }
}
```

---

## 3. Estrutura do relatório (PBIR)

### 3.1 definition.pbir

`datasetReference` tem duas formas mutuamente exclusivas:

- **`byPath`** — projeto PBIP local / Git: o relatório aponta para a pasta irmã `.SemanticModel` por caminho relativo.
- **`byConnection`** — relatório apontando para um modelo semântico **publicado** (workspace do Fabric). É a forma exigida pela API REST do Fabric (`getDefinition`/`updateDefinition`) — **a API rejeita `byPath`**.

**`byPath` (projeto local / Git):**

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definitionProperties/2.0.0/schema.json",
  "version": "4.0",
  "datasetReference": {
    "byPath": {
      "path": "../ProjetoVendas.SemanticModel"
    }
  }
}
```

**`byConnection` (modelo publicado / API do Fabric):**

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definitionProperties/2.0.0/schema.json",
  "version": "4.0",
  "datasetReference": {
    "byConnection": {
      "connectionString": "semanticmodelid=<IdDoModeloSemantico>"
    }
  }
}
```

### 3.2 .platform

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/gitIntegration/platformProperties/2.0.0/schema.json",
  "metadata": {
    "type": "Report",
    "displayName": "Projeto Vendas"
  },
  "config": {
    "version": "2.0",
    "logicalId": "uuid-string"
  }
}
```

`type` pode ser `"Report"`, `"SemanticModel"` ou `"Dashboard"`.

### 3.3 report.json

Configurações globais do relatório, temas, visuais customizados e pacotes de recursos. Propriedades de nível superior aceitas pelo schema 3.3.0: `themeCollection`, `filterConfig` (filtros de relatório — seção 4), `objects` (só `outspacePane` e `section`), `reportSource`, `publicCustomVisuals`, `resourcePackages`, `organizationCustomVisuals`, `annotations`, `dataSourceVariables`, `settings`, `slowDataSourceSettings`.

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/report/3.3.0/schema.json",
  "themeCollection": {
    "baseTheme": {
      "name": "Fluent2-CY26SU07",
      "reportVersionAtImport": { "visual": "2.11.0", "report": "3.4.0", "page": "2.3.1" },
      "type": "SharedResources"
    },
    "customTheme": {
      "name": "TemaProjeto-a1b2c3d4.json",
      "reportVersionAtImport": { "visual": "2.11.0", "report": "3.4.0", "page": "2.3.1" },
      "type": "RegisteredResources"
    }
  },
  "publicCustomVisuals": ["VisualId1", "VisualId2"],
  "resourcePackages": [
    {
      "name": "SharedResources",
      "type": "SharedResources",
      "items": [
        { "name": "Fluent2-CY26SU07", "path": "BaseThemes/Fluent2-CY26SU07.json", "type": "BaseTheme" }
      ]
    },
    {
      "name": "RegisteredResources",
      "type": "RegisteredResources",
      "items": [
        { "name": "logo-empresa17123456789012345.png", "path": "logo-empresa17123456789012345.png", "type": "Image" },
        { "name": "TemaProjeto-a1b2c3d4.json", "path": "TemaProjeto-a1b2c3d4.json", "type": "CustomTheme" }
      ]
    }
  ],
  "settings": {
    "useStylableVisualContainerHeader": true,
    "defaultFilterActionIsDataFilter": true,
    "defaultDrillFilterOtherVisuals": true,
    "allowChangeFilterTypes": true,
    "useEnhancedTooltips": true,
    "filterPaneHiddenInEditMode": false
  }
}
```

**`settings` mais usados** (todos booleanos, salvo indicação):

| Chave | Efeito |
|-------|--------|
| `useStylableVisualContainerHeader` | usa o cabeçalho de visual formatável (necessário para `visualHeader` nos VCOs) |
| `defaultFilterActionIsDataFilter` | seleção em um visual filtra os demais (em vez de realçar) |
| `defaultDrillFilterOtherVisuals` | drill em um visual filtra os demais; pode ser sobrescrito por visual (`drillFilterOtherVisuals`) |
| `allowChangeFilterTypes` | permite mudar o tipo de filtro no modo de exibição |
| `allowInlineExploration` | habilita "Personalizar este visual" para o leitor |
| `useEnhancedTooltips` | dicas de ferramenta modernas |
| `filterPaneHiddenInEditMode` / `disableFilterPaneSearch` | esconde o painel de filtros / desliga a busca do painel |
| `exportDataMode` | `AllowSummarized`, `AllowSummarizedAndUnderlying` ou `None` |
| `isPersistentUserStateDisabled` | não persiste slicers/filtros alterados pelo leitor |
| `pagesPosition` | `PagesPane` ou `Bottom` (onde fica o navegador de páginas) |
| `useCrossReportDrillthrough` | aceita drillthrough vindo de outros relatórios |

`resourcePackages[].items[].type` aceita, entre outros: `Image`, `CustomTheme`, `BaseTheme`, `ShapeMap`, `CustomVisualJavascript`, `CustomVisualsCss`, `CustomVisualIcon`, `CustomVisualMetadata`. `resourcePackages[].type` aceita `CustomVisual`, `RegisteredResources`, `SharedResources`, `OrganizationalStoreCustomVisual`.

**Registro de tema customizado — três lugares precisam bater (verificado em projeto salvo pelo Power BI Desktop):**

1. `themeCollection.customTheme.name` é o **nome do arquivo COM `.json`** (ex.: `"TemaProjeto-a1b2c3d4.json"`), não um nome de exibição. `type` deve ser `"RegisteredResources"` — com `"SharedResources"` o tema é ignorado em silêncio.
2. Em `resourcePackages` → `RegisteredResources` → `items`, **`name` e `path` são o nome puro do arquivo com `.json`** — `path` é relativo a `StaticResources/RegisteredResources/`, portanto SEM prefixo de diretório. Um caminho como `"RegisteredResources/TemaProjeto.json"` faz o Desktop **ignorar o tema em silêncio** (sem erro; usa o tema base). Temas base em `SharedResources` são diferentes: `name` sem extensão e `path` = `BaseThemes/<nome>.json`.
3. O campo `name` **dentro do JSON do tema** é o mesmo nome de arquivo com `.json` (`"name": "TemaProjeto-a1b2c3d4.json"`).
4. **Cache:** o Desktop guarda o tema em cache **pelo nome do arquivo**; editar o arquivo no lugar pode não ser percebido ao recarregar. Para forçar a releitura, renomeie para `<Nome>-<guid>.json` (mantendo `<Nome>`, trocando só o `<guid>`) e atualize os três lugares acima. Detalhes na seção 11.

### Limite da cascata do tema — o que o JSON de tema não entrega

Um tema customizado cascateia padrões, mas os itens abaixo costumam exigir propriedades PBIR por visual, porque nem sempre herdam de `visualStyles`:

- Cantos arredondados de contêiner, fundos explícitos e `padding` interno (VCOs — seção 10).
- Barras de destaque e os demais objetos de `cardVisual` configurados via `selector: { "id": "default" }` (`accentBar`, `outline`, `padding` — seção 7).
- Ordem de classificação (`query.sortDefinition` — sempre por visual; seção 5).
- Gradientes e regras de formatação condicional (`FillRule`, `Conditional`) — dependem da medida específica, então ficam por visual com hex `Literal` (seção 6).
- Em qualquer troca de paleta ou de tema claro↔escuro, stops de gradiente, barras de destaque de cartão e botões com estados precisam de revisão por visual.

**Efeitos colaterais de trocar o tema (verificar antes de editar o JSON do tema):**

- Regras condicionais que referenciam posições da paleta podem parar de resolver após a troca — reconfira limiares e expressões de cor.
- Em trocas claro↔escuro, cada par texto/fundo precisa ser revalidado por visual.
- Depois de editar o tema, renomeie o arquivo (`<Nome>-<guid>.json`), atualize `report.json` e o `name` interno, ou feche e reabra o Desktop; um simples recarregar pode não pegar as edições.

### 3.4 pages.json

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/pagesMetadata/1.1.0/schema.json",
  "pageOrder": [
    "ReportSection0a1b2c3d4e5f6a7b8c9d0e1f",
    "ReportSection1b2c3d4e5f6a7b8c9d0e1f2a",
    "ReportSection2c3d4e5f6a7b8c9d0e1f2a3b"
  ],
  "activePageName": "ReportSection0a1b2c3d4e5f6a7b8c9d0e1f"
}
```

### 3.5 page.json

Propriedades de nível superior aceitas pelo schema 2.1.0: `name`, `displayName`, `displayOption`, `height`, `width`, `filterConfig`, `pageBinding`, `objects`, `type`, `visibility`, `visualInteractions`, `annotations`, `howCreated`.

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/page/2.1.0/schema.json",
  "name": "ReportSection0a1b2c3d4e5f6a7b8c9d0e1f",
  "displayName": "Visão Geral",
  "displayOption": "FitToPage",
  "height": 720,
  "width": 1280,
  "visibility": "AlwaysVisible",
  "objects": {
    "background": [
      {
        "properties": {
          "color": { "solid": { "color": { "expr": { "Literal": { "Value": "'#FFFFFF'" } } } } },
          "transparency": { "expr": { "Literal": { "Value": "0D" } } },
          "image": {
            "image": {
              "name": { "expr": { "Literal": { "Value": "'fundo-pagina.png'" } } },
              "url": {
                "expr": {
                  "ResourcePackageItem": {
                    "PackageName": "RegisteredResources",
                    "PackageType": 1,
                    "ItemName": "fundo-pagina17123456789012345.png"
                  }
                }
              },
              "scaling": { "expr": { "Literal": { "Value": "'Fit'" } } }
            }
          }
        }
      }
    ]
  }
}
```

- **`displayOption`:** `"FitToPage"` (escala largura e altura), `"FitToWidth"` (escala só a largura), `"ActualSize"` (sem escala, centralizado). `height`/`width` em pixels são obrigatórios.
- **`visibility`:** `"AlwaysVisible"` (padrão) ou `"HiddenInViewMode"` (página oculta — típico de drillthrough e tooltip).
- **`type`:** `"Drillthrough"` ou `"Tooltip"` — acompanha `pageBinding` (seção 9).
- **Objetos de página** (`objects`): `background`, `outspace` (papel de parede), `outspacePane` (painel de filtros), `filterCard`, `pageInformation`, `pageSize`, `displayArea`, `pageRefresh`, `personalizeVisual`. Detalhes na seção 9.

### 3.6 visual.json

Propriedades de nível superior aceitas: `name`, `position`, `visual`, `visualGroup`, `parentGroupName`, `filterConfig` (filtros de visual — seção 4), `isHidden`, `annotations`, `howCreated`. Dentro de `visual`: `visualType`, `autoSelectVisualType`, `query` (`queryState`, `sortDefinition`, `options`), `expansionStates`, `objects`, `visualContainerObjects`, `syncGroup` (só slicers), `drillFilterOtherVisuals`.

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.11.0/schema.json",
  "name": "f4214b297bb2c1e49dfe",
  "position": {
    "x": 100,
    "y": 50,
    "z": 5000,
    "height": 300,
    "width": 400,
    "tabOrder": 1000
  },
  "visual": {
    "visualType": "clusteredColumnChart",
    "query": {
      "queryState": {
        "Category": {
          "projections": [
            {
              "field": {
                "Column": {
                  "Expression": { "SourceRef": { "Entity": "dProduto" } },
                  "Property": "Categoria"
                }
              },
              "queryRef": "dProduto.Categoria",
              "nativeQueryRef": "Categoria",
              "active": true
            }
          ]
        },
        "Y": {
          "projections": [
            {
              "field": {
                "Measure": {
                  "Expression": { "SourceRef": { "Entity": "Medidas" } },
                  "Property": "Total Vendas"
                }
              },
              "queryRef": "Medidas.Total Vendas",
              "nativeQueryRef": "Total Vendas"
            }
          ]
        }
      },
      "sortDefinition": {
        "sort": [
          {
            "field": {
              "Measure": {
                "Expression": { "SourceRef": { "Entity": "Medidas" } },
                "Property": "Total Vendas"
              }
            },
            "direction": "Descending"
          }
        ],
        "isDefaultSort": false
      }
    },
    "objects": {
      "labels": [
        {
          "properties": {
            "show": { "expr": { "Literal": { "Value": "true" } } },
            "fontSize": { "expr": { "Literal": { "Value": "12D" } } },
            "color": { "solid": { "color": { "expr": { "ThemeDataColor": { "ColorId": 1, "Percent": 0 } } } } }
          }
        }
      ],
      "categoryAxis": [
        { "properties": { "show": { "expr": { "Literal": { "Value": "true" } } } } }
      ],
      "valueAxis": [
        { "properties": { "show": { "expr": { "Literal": { "Value": "true" } } } } }
      ]
    },
    "drillFilterOtherVisuals": true
  }
}
```

**Projeções** (`projections[]`): `field` e `queryRef` são obrigatórios; `nativeQueryRef` é o nome usado por cálculos visuais e rótulos (para agregações precisa ser `"Sum of Coluna"`, ver seção 5); `displayName` sobrescreve o rótulo; `format` é uma string de formato local ao visual; `active` só em hierarquias de drill; `hidden` esconde o campo (cálculos visuais).

**Papéis (wells)** dependem do tipo de visual — um nome de papel errado é ignorado em silêncio e o visual fica em branco. Confirme com `powerbi-report-author catalog describe <tipo>`:

- `Category` — eixo/dimensão nos gráficos cartesianos; `Y` — medidas (**não** `Values`); `Series` — legenda (máx. 1); `Rows` — pequenos múltiplos; `Tooltips`.
- `Values` — slicers (`slicer`, `listSlicer`, `advancedSlicerVisual`, máx. 1 campo) e colunas de `tableEx`.
- `Data` — `cardVisual` (nunca `Fields`, que é o papel do `card` legado).
- `Rows` / `Columns` / `Values` — `pivotTable` (dimensões em Rows/Columns, medidas em Values).
- Na dúvida, copie de um visual do mesmo tipo já existente no projeto.

**Rótulos de dados:** nos gráficos cartesianos (coluna/barra/linha/área/combo) o objeto é **`labels`** (`show`, `fontSize`, `color`, `labelPrecision`, `labelDisplayUnits`, `labelPosition`, …). **Não existe `dataLabels`** — uma entrada com esse nome é ignorada. Confirme com `powerbi-report-author formatting describe-object clusteredColumnChart labels`.

**Posição** (tela 1280×720): `z` = ordem de empilhamento (maior fica por cima; incremente de 1000 em 1000); `tabOrder` = ordem de navegação por teclado (normalmente igual ao `z`); mantenha `x + width ≤ 1280` e `y + height ≤ 720`; `angle` é opcional.

### 3.7 bookmarks.json

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/bookmarksMetadata/1.0.0/schema.json",
  "items": [
    { "name": "Bookmark1a2b3c4d5e6f7a8b9c0d1e2f" },
    { "name": "Bookmark2b3c4d5e6f7a8b9c0d1e2f3a" }
  ]
}
```

### 3.8 Bookmark individual

Um bookmark captura estado composto — filtros, visibilidade e configuração dos visuais — referenciando os visuais pelo `name` hexadecimal (renomear um visual quebra os bookmarks que o citam). A visibilidade é gravada em `singleVisual.display.mode` (`"hidden"`, `"spotlight"`, `"maximize"`, `"elevation"`); um visual listado com objeto vazio fica visível.

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/bookmark/2.0.0/schema.json",
  "displayName": "Visão por produto",
  "name": "Bookmark1a2b3c4d5e6f7a8b9c0d1e2f",
  "options": {
    "targetVisualNames": ["f4214b297bb2c1e49dfe", "a1b2c3d4e5f6a7b8c9d0"],
    "applyOnlyToTargetVisuals": true,
    "suppressData": true
  },
  "explorationState": {
    "version": "1.0",
    "activeSection": "ReportSection0a1b2c3d4e5f6a7b8c9d0e1f",
    "sections": {
      "ReportSection0a1b2c3d4e5f6a7b8c9d0e1f": {
        "visualContainers": {
          "f4214b297bb2c1e49dfe": {
            "singleVisual": { "display": { "mode": "hidden" } }
          },
          "a1b2c3d4e5f6a7b8c9d0": {}
        }
      }
    }
  }
}
```

`options` aceita `targetVisualNames`, `applyOnlyToTargetVisuals`, `suppressActiveSection`, `suppressData` e `suppressDisplay` — é assim que se monta um bookmark "só de visibilidade" (dados suprimidos) ou "só de dados". Evite carrosséis de bookmarks com temporizador (violação de acessibilidade) — use vistas estáticas com botões próximo/anterior.

### 3.9 version.json

Declara a versão do formato PBIR do relatório. Escrito pelo Desktop; ao criar um relatório do zero, copie de um relatório irmão sem alterar — nunca invente valores.

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/versionMetadata/1.0.0/schema.json",
  "version": "2.0.0"
}
```

---

## 4. Filtros (`filterConfig`)

Filtros existem em três níveis — relatório (`report.json`), página (`page.json`) e visual (`visual.json`) — e todos usam o mesmo formato `filterConfig.filters[]`. Inventário rápido de todos os filtros de um relatório: `powerbi-report-author preview-filters <caminho.Report>` (devolve `path`, `scope`, `name`, `type`, `displayName`, `isHiddenInViewMode`, `isLockedInViewMode`; abra o arquivo em `path` para ver o `Where`).

> Para operações de filtro de nível mais alto (TopN, intervalos de data, categóricos), prefira a skill de plugin `power-bi-filters` quando disponível na sessão; esta seção é o conhecimento de fallback.

### 4.1 Anatomia de um filtro

```json
{
  "filterConfig": {
    "filters": [
      {
        "name": "Filter1a2b3c4d5e6f7a8b9c0d1e2f",
        "displayName": "Categoria do produto",
        "field": {
          "Column": {
            "Expression": { "SourceRef": { "Entity": "dProduto" } },
            "Property": "Categoria"
          }
        },
        "type": "Categorical",
        "howCreated": "User",
        "isHiddenInViewMode": false,
        "isLockedInViewMode": false,
        "filter": {
          "Version": 2,
          "From": [ { "Name": "p", "Entity": "dProduto", "Type": 0 } ],
          "Where": [
            {
              "Condition": {
                "In": {
                  "Expressions": [
                    {
                      "Column": {
                        "Expression": { "SourceRef": { "Source": "p" } },
                        "Property": "Categoria"
                      }
                    }
                  ],
                  "Values": [
                    [ { "Literal": { "Value": "'Eletrônicos'" } } ],
                    [ { "Literal": { "Value": "'Vestuário'" } } ]
                  ]
                }
              }
            }
          ]
        }
      }
    ]
  }
}
```

| Campo | Obrigatório | Descrição |
|-------|-------------|-----------|
| `name` | sim | `Filter` + 24 hex minúsculos; **único em todo o relatório** (o `validate` acusa duplicidade com `PBIR_FILTER_NAME_DUPLICATE_*`) |
| `field` | sim (exceto `Include`/`Exclude`) | expressão do campo filtrado (`Column`, `Measure`, `HierarchyLevel`, `Aggregation`) usando `SourceRef.Entity` |
| `type` | sim | `Categorical`, `Range`, `Advanced`, `TopN`, `RelativeDate`, `RelativeTime`, `Include`, `Exclude` (o schema também lista `Passthrough`, `Tuple`, `VisualTopN`) |
| `howCreated` | **sim — sem ele o filtro é inválido** | `User` (criado no painel), `Auto` (campo usado no visual), `Drill`, `Include`, `Exclude`, `Drillthrough` |
| `filter` | sim quando há condição | `{ "Version": 2, "From": [...], "Where": [...] }` — um filtro sem `filter` aparece no painel sem valor aplicado |
| `displayName` | não | nome alternativo mostrado no painel |
| `isHiddenInViewMode` / `isLockedInViewMode` | não | oculta / trava o cartão do filtro no modo de exibição |
| `ordinal` | não | posição quando a ordem do painel é personalizada |

**`From`** declara os aliases: `{ "Name": "<alias>", "Entity": "<tabela>", "Type": 0 }` (`Type` 0 = tabela do modelo; 2 = tabela produzida por expressão, usada em subconsultas). **`Where`** é uma lista de `{ "Condition": <expressão booleana> }`.

### 4.2 Regra crítica: `Source` dentro de `Where`, `Entity` no `field`

O `field` (fora do objeto `filter`) referencia a tabela por `SourceRef.Entity`. Dentro de `Where`, toda `SourceRef` **usa `Source` com o alias declarado em `From`** — nunca `Entity`. Usar `Entity` dentro de `Where` passa no schema e o Desktop não acusa erro, mas **o filtro não é aplicado** (falha silenciosa). O `validate` detecta com `PBIR_FILTER_ENTITY_IN_WHERE`. O erro só existe dentro de `Where`: não troque `Entity` por `Source` no `field`.

### 4.3 `Advanced` — condições com comparação, texto e lógica

Combina `And`/`Or` com `Comparison`, `Contains`, `StartsWith`, `Not`, `In`. Exemplo: cidade começa com "São" e não é "São Carlos".

```json
{
  "name": "Filter2b3c4d5e6f7a8b9c0d1e2f3a",
  "field": {
    "Column": {
      "Expression": { "SourceRef": { "Entity": "dCliente" } },
      "Property": "Cidade"
    }
  },
  "type": "Advanced",
  "howCreated": "User",
  "filter": {
    "Version": 2,
    "From": [ { "Name": "c", "Entity": "dCliente", "Type": 0 } ],
    "Where": [
      {
        "Condition": {
          "And": {
            "Left": {
              "StartsWith": {
                "Left": {
                  "Column": {
                    "Expression": { "SourceRef": { "Source": "c" } },
                    "Property": "Cidade"
                  }
                },
                "Right": { "Literal": { "Value": "'São'" } }
              }
            },
            "Right": {
              "Not": {
                "Expression": {
                  "Comparison": {
                    "ComparisonKind": 0,
                    "Left": {
                      "Column": {
                        "Expression": { "SourceRef": { "Source": "c" } },
                        "Property": "Cidade"
                      }
                    },
                    "Right": { "Literal": { "Value": "'São Carlos'" } }
                  }
                }
              }
            }
          }
        }
      }
    ]
  }
}
```

Para medidas, o `field` e o `Left` usam `Measure` em vez de `Column` (o alias em `From` é a tabela da medida). Para "diferente de", use `Not` + `Comparison` 0 — não existe `ComparisonKind` de desigualdade. `Contains`/`StartsWith` só funcionam com texto.

### 4.4 Intervalo numérico ou de datas — `Between`

O Desktop grava intervalos como `type: "Advanced"` com `Between` (o valor `Range` existe no schema, mas o padrão gravado é este). `LowerBound` e `UpperBound` são inclusivos.

```json
{
  "name": "Filter3c4d5e6f7a8b9c0d1e2f3a4b",
  "field": {
    "Column": {
      "Expression": { "SourceRef": { "Entity": "fVendas" } },
      "Property": "Valor"
    }
  },
  "type": "Advanced",
  "howCreated": "User",
  "filter": {
    "Version": 2,
    "From": [ { "Name": "v", "Entity": "fVendas", "Type": 0 } ],
    "Where": [
      {
        "Condition": {
          "Between": {
            "Expression": {
              "Column": {
                "Expression": { "SourceRef": { "Source": "v" } },
                "Property": "Valor"
              }
            },
            "LowerBound": { "Literal": { "Value": "100D" } },
            "UpperBound": { "Literal": { "Value": "500D" } }
          }
        }
      }
    ]
  }
}
```

Para datas fixas, os limites são literais `datetime'2025-01-01T00:00:00'` — copie o formato de um filtro gravado pelo Desktop.

### 4.5 `TopN` — só em nível de visual

Estrutura: `From` traz uma **subconsulta** (`Type: 2`) que seleciona o campo, ordena por uma agregação e corta com `Top`; `Where` filtra o campo com `In` apontando para a subconsulta via `Table`.

```json
{
  "name": "Filter4d5e6f7a8b9c0d1e2f3a4b5c",
  "field": {
    "Column": {
      "Expression": { "SourceRef": { "Entity": "dProduto" } },
      "Property": "Produto"
    }
  },
  "type": "TopN",
  "howCreated": "User",
  "filter": {
    "Version": 2,
    "From": [
      {
        "Name": "subquery",
        "Expression": {
          "Subquery": {
            "Query": {
              "Version": 2,
              "From": [
                { "Name": "p", "Entity": "dProduto", "Type": 0 },
                { "Name": "v", "Entity": "fVendas", "Type": 0 }
              ],
              "Select": [
                {
                  "Column": {
                    "Expression": { "SourceRef": { "Source": "p" } },
                    "Property": "Produto"
                  },
                  "Name": "field"
                }
              ],
              "OrderBy": [
                {
                  "Direction": 2,
                  "Expression": {
                    "Aggregation": {
                      "Expression": {
                        "Column": {
                          "Expression": { "SourceRef": { "Source": "v" } },
                          "Property": "Valor"
                        }
                      },
                      "Function": 0
                    }
                  }
                }
              ],
              "Top": 5
            }
          }
        },
        "Type": 2
      },
      { "Name": "p", "Entity": "dProduto", "Type": 0 }
    ],
    "Where": [
      {
        "Condition": {
          "In": {
            "Expressions": [
              {
                "Column": {
                  "Expression": { "SourceRef": { "Source": "p" } },
                  "Property": "Produto"
                }
              }
            ],
            "Table": { "SourceRef": { "Source": "subquery" } }
          }
        }
      }
    ]
  }
}
```

Regras do `TopN`:

- Só pode existir em `visual.json` — nunca em página ou relatório.
- `OrderBy.Expression` **precisa ser `Aggregation`** (coluna + `Function`). Uma expressão `Measure` no `OrderBy` derruba o Desktop (`Cannot read properties of undefined (reading 'accept')` em `SemanticQueryRewriter.rewriteOrderBy`).
- `Direction`: `1` = Bottom (menores), `2` = Top (maiores). `Top` = quantidade.
- O campo filtrado deve ser coluna ou medida simples (não hierarquia).

### 4.6 `RelativeDate` / `RelativeTime` — "últimos N períodos"

Usa `DateSpan` (arredonda para a unidade), `DateAdd` (soma/subtrai unidades) e `Now` (data/hora atual). Exemplo "últimos 12 meses, incluindo o mês atual": limite inferior = `Now` + 1 dia − 12 meses, truncado em dia; limite superior = `Now` truncado em dia.

```json
{
  "name": "Filter5e6f7a8b9c0d1e2f3a4b5c6d",
  "field": {
    "Column": {
      "Expression": { "SourceRef": { "Entity": "dCalendario" } },
      "Property": "Data"
    }
  },
  "type": "RelativeDate",
  "howCreated": "User",
  "filter": {
    "Version": 2,
    "From": [ { "Name": "d", "Entity": "dCalendario", "Type": 0 } ],
    "Where": [
      {
        "Condition": {
          "Between": {
            "Expression": {
              "Column": {
                "Expression": { "SourceRef": { "Source": "d" } },
                "Property": "Data"
              }
            },
            "LowerBound": {
              "DateSpan": {
                "Expression": {
                  "DateAdd": {
                    "Expression": {
                      "DateAdd": {
                        "Expression": { "Now": {} },
                        "Amount": 1,
                        "TimeUnit": 0
                      }
                    },
                    "Amount": -12,
                    "TimeUnit": 2
                  }
                },
                "TimeUnit": 0
              }
            },
            "UpperBound": {
              "DateSpan": {
                "Expression": { "Now": {} },
                "TimeUnit": 0
              }
            }
          }
        }
      }
    ]
  }
}
```

`TimeUnit`: `0` = Day, `1` = Week, `2` = Month, `3` = Year, `4` = Decade, `5` = Second, `6` = Minute, `7` = Hour. `RelativeTime` é a variante para horas/minutos (unidades 5–7) sobre colunas de data/hora.

### 4.7 `Include` / `Exclude` — ponto de dado incluído ou excluído

Criados ao clicar com o botão direito em um ponto do visual. Não têm `field`; `type` e `howCreated` recebem o mesmo valor.

```json
{
  "name": "Filter6f7a8b9c0d1e2f3a4b5c6d7e",
  "type": "Exclude",
  "howCreated": "Exclude",
  "filter": {
    "Version": 2,
    "From": [ { "Name": "c", "Entity": "dCliente", "Type": 0 } ],
    "Where": [
      {
        "Condition": {
          "In": {
            "Expressions": [
              {
                "Column": {
                  "Expression": { "SourceRef": { "Source": "c" } },
                  "Property": "Cidade"
                }
              }
            ],
            "Values": [ [ { "Literal": { "Value": "'Curitiba'" } } ] ]
          }
        }
      }
    ]
  }
}
```

### 4.8 Seleção invertida ("tudo exceto")

Em um filtro `Categorical`, envolva o `In` com `Not` no `Where`. Se a seleção vier de um slicer, marque também `objects.data[0].properties.isInvertedSelectionMode = true` no `visual.json` do slicer, para que os próximos cliques subtraiam de "tudo selecionado" (seção 13).

### 4.9 Regras críticas (resumo)

- `howCreated` é obrigatório; `name` é único no relatório inteiro; `Version` é sempre `2`.
- `Source` no `Where`, `Entity` no `field` (4.2).
- Literais: texto entre aspas simples dentro das aspas duplas (`"'Curitiba'"`), decimais com sufixo `D`, inteiros com `L`, `null` sem aspas (seção 5).
- `TopN` só em visual e sempre com `Aggregation` no `OrderBy` (4.5).
- **Seleções de slicer não vivem em `filterConfig`.** A seleção atual de um slicer é persistida só no próprio `visual.json`, em `objects.general.filter` (e, em slicers hierárquicos expandidos, em `expansionStates`) — nunca no `filterConfig` de outros visuais.
- Filtros de drillthrough usam `howCreated: "Drillthrough"` e são pareados com `pageBinding.parameters[].boundFilter` (seção 9).
- A aparência do painel e dos cartões de filtro fica em `page.json → objects.outspacePane` / `filterCard`, separada das definições acima (seção 9).

---

## 5. Árvore de expressões

Toda referência a dados em `queryState`, `filterConfig`, `sortDefinition`, `expansionStates` e nas propriedades de formatação usa o mesmo formato de árvore de expressão (Semantic Query). Os nós abaixo são os que aparecem em relatórios reais.

### 5.1 Referências a campos

**Fonte (tabela)** — dentro de `From` de um filtro:

```json
{ "Name": "v", "Entity": "fVendas", "Type": 0 }
```

**Coluna:**

```json
{
  "Column": {
    "Expression": { "SourceRef": { "Entity": "dProduto" } },
    "Property": "Categoria"
  }
}
```

**Medida:**

```json
{
  "Measure": {
    "Expression": { "SourceRef": { "Entity": "Medidas" } },
    "Property": "Total Vendas"
  }
}
```

**Agregação de coluna** (coluna numérica sem medida):

```json
{
  "Aggregation": {
    "Expression": {
      "Column": {
        "Expression": { "SourceRef": { "Entity": "fVendas" } },
        "Property": "Valor"
      }
    },
    "Function": 0
  }
}
```

`Function` (schema `QueryAggregateFunction`): `0` = Sum, `1` = Avg, `2` = Count — **contagem distinta** ("Contagem (Distinta)" na interface), `3` = Min, `4` = Max, `5` = CountNonNull ("Contagem" na interface), `6` = Median, `7` = StandardDeviation, `8` = Variance.

Na projeção, uma agregação exige `queryRef` no formato `Sum(fVendas.Valor)` (nome da função + tabela.coluna; `CountNonNull(fVendas.Pedido)` etc.) e **`nativeQueryRef` no formato `"Sum of Valor"`** — com o nome cru da coluna o visual fica **em branco, sem erro**.

**Nível de hierarquia** (hierarquia definida no modelo):

```json
{
  "HierarchyLevel": {
    "Expression": {
      "Hierarchy": {
        "Expression": { "SourceRef": { "Entity": "dProduto" } },
        "Hierarchy": "Hierarquia de Produto"
      }
    },
    "Level": "Categoria"
  }
}
```

**Hierarquia de data automática** (`PropertyVariationSource`) — quando a coluna de data tem `variation` no modelo (data automática ligada), cada nível é uma projeção separada e a raiz é `PropertyVariationSource` em vez de `SourceRef`:

```json
{
  "field": {
    "HierarchyLevel": {
      "Expression": {
        "Hierarchy": {
          "Expression": {
            "PropertyVariationSource": {
              "Expression": { "SourceRef": { "Entity": "dCalendario" } },
              "Name": "Variation",
              "Property": "Data"
            }
          },
          "Hierarchy": "Date Hierarchy"
        }
      },
      "Level": "Year"
    }
  },
  "queryRef": "dCalendario.Data.Variation.Date Hierarchy.Year",
  "nativeQueryRef": "Data Year",
  "active": true
}
```

Níveis padrão: `Year`, `Quarter`, `Month`, `Day`. `active: true` no nível inicial do drill, `false` nos mais profundos. **Nunca use `active` em projeções de `tableEx`/`pivotTable`** — dispara comportamento de drill e faz colunas sumirem. Prefira uma `dCalendario` própria com colunas de ano/mês a depender da hierarquia automática.

### 5.2 Literais

| Tipo | Forma em `"Value"` | Exemplos |
|------|--------------------|----------|
| Texto | `'texto'` (aspas simples dentro das duplas) | `"'#118DFF'"`, `"'Fit'"`, `"''"` (texto vazio) |
| Número decimal (double) | `12D` | `"0D"`, `"12.5D"`, `"-0.01D"` |
| Inteiro | `12L` | `"1000L"` |
| Decimal exato | `2.4M` | `"2.4M"` |
| Booleano | `true` / `false` | `"true"` |
| Nulo | `null` | `"null"` |
| Data/hora | `datetime'AAAA-MM-DDThh:mm:ss'` | `"datetime'2025-01-31T00:00:00'"` |

Nas propriedades de formatação o literal vem embrulhado em `expr`: `{ "expr": { "Literal": { "Value": "12D" } } }`. Cores usam `{ "solid": { "color": { "expr": ... } } }`. Gere sem errar com `powerbi-report-author expr encode --kind <bool|number|integer|string|color|themeColor> <valor>` (ex.: `expr encode --kind color "#118DFF"`; `expr encode --kind themeColor 2 --percent 0.4`). Decodifique com `expr decode '<json>'`.

**Cor do tema:**

```json
{ "solid": { "color": { "expr": { "ThemeDataColor": { "ColorId": 2, "Percent": 0.4 } } } } }
```

`ColorId` é o índice 0-based em `dataColors` do tema (o tema base tem 41 cores; um tema customizado substitui a lista inteira — mantenha `ColorId` abaixo do tamanho dela). `Percent` entre −1 e 1: positivo clareia, negativo escurece (seção 11).

**Recurso registrado** (imagem):

```json
{ "expr": { "ResourcePackageItem": { "PackageName": "RegisteredResources", "PackageType": 1, "ItemName": "logo-empresa17123456789012345.png" } } }
```

Objeto plano — `PackageType` e `ItemName` ficam ao lado de `PackageName`, nunca aninhados.

### 5.3 Operadores booleanos (usados em `Where`, `Conditional` e `scopeId`)

**Comparação:**

```json
{
  "Comparison": {
    "ComparisonKind": 2,
    "Left": {
      "Measure": {
        "Expression": { "SourceRef": { "Entity": "Medidas" } },
        "Property": "Atingimento %"
      }
    },
    "Right": { "Literal": { "Value": "1D" } }
  }
}
```

`ComparisonKind`: `0` = Equal, `1` = GreaterThan, `2` = GreaterThanOrEqual, `3` = LessThan, `4` = LessThanOrEqual. Não existe "diferente": use `Not` em volta de `Comparison` 0. `Not` + GreaterThan equivale a LessThanOrEqual.

**`In`** (lista de valores; cada item de `Values` é uma tupla):

```json
{
  "In": {
    "Expressions": [
      {
        "Column": {
          "Expression": { "SourceRef": { "Source": "p" } },
          "Property": "Categoria"
        }
      }
    ],
    "Values": [
      [ { "Literal": { "Value": "'Eletrônicos'" } } ],
      [ { "Literal": { "Value": "'Vestuário'" } } ]
    ]
  }
}
```

`In` também aceita `Table` (uma `SourceRef` para subconsulta) no lugar de `Values` — é o mecanismo do `TopN`.

**`Not`**, **`Contains`** / **`StartsWith`** (só texto), **`And`** / **`Or`** (`Left`/`Right`), **`Between`** (`Expression`, `LowerBound`, `UpperBound`), **`DateSpan`** / **`DateAdd`** / **`Now`** — ver exemplos na seção 4.

### 5.4 `Conditional` — regras "se… então cor"

Avaliada em ordem; o resultado é o `Value` do primeiro `Case` verdadeiro, senão `DefaultValue` (senão nulo).

```json
{
  "expr": {
    "Conditional": {
      "Cases": [
        {
          "Condition": {
            "Comparison": {
              "ComparisonKind": 2,
              "Left": {
                "Measure": {
                  "Expression": { "SourceRef": { "Entity": "Medidas" } },
                  "Property": "Atingimento %"
                }
              },
              "Right": { "Literal": { "Value": "1D" } }
            }
          },
          "Value": { "Literal": { "Value": "'#1AAB40'" } }
        }
      ],
      "DefaultValue": { "Literal": { "Value": "'#D64554'" } }
    }
  }
}
```

`Left` precisa ser autoagregável: `Measure`, ou `Column` embrulhada em `Aggregation`. Uma `Column` crua em `Left` quebra o visual. Chaves em PascalCase: `Conditional`, `Cases`, `Condition`, `Comparison`, `ComparisonKind`, `Value`, `DefaultValue`.

### 5.5 `FillRule` — gradiente por valor

Estrutura e armadilhas na seção 6. Resumo: `{ "FillRule": { "Input": <Measure | Aggregation | SelectRef>, "FillRule": { "linearGradient2" | "linearGradient3": { "min": {...}, "mid": {...}, "max": {...}, "nullColoringStrategy": {...} } } } }`. Em tabela/matriz o `Input` é `{ "SelectRef": { "ExpressionName": "<queryRef>" } }`.

### 5.6 Projeção e ordenação

**Projeção** (item de `projections[]`): `field` + `queryRef` (único por visual; `Tabela.Campo` ou `Sum(Tabela.Coluna)`) + `nativeQueryRef` (normalmente o nome do campo; se repetir entre papéis, acrescente um número: `Valor1`) + `active` (só drill).

**`sortDefinition`** fica em `visual.query` (irmão de `queryState`):

```json
{
  "sortDefinition": {
    "sort": [
      {
        "field": {
          "Measure": {
            "Expression": { "SourceRef": { "Entity": "Medidas" } },
            "Property": "Total Vendas"
          }
        },
        "direction": "Descending"
      }
    ],
    "isDefaultSort": false
  }
}
```

- `direction`: `"Ascending"` ou `"Descending"`. `isDefaultSort: false` = ordenação explícita do usuário (o Power BI não sobrescreve); `true`/omitido = o Power BI pode trocar pela ordenação padrão do tipo de visual.
- Limitação: `sortDefinition` ordena pelo **valor** do campo; categorias de texto (nome do mês, trimestre) ordenam **alfabeticamente**. Para ordem cronológica use coluna de data ou numérica (número do mês) — ou defina `sortByColumn` na coluna de texto no TMDL do modelo (o PBIR não cria nem sobrescreve `sortByColumn`).

### 5.7 `expansionStates` — resumo

Só em visuais com hierarquia (matriz com vários níveis em `Rows`/`Columns`, slicer hierárquico). Omita em todos os outros.

- `roles`: papéis que contêm a hierarquia (`["Rows"]` na matriz, `["Values"]` no slicer).
- `levels[]`: uma entrada por nível; `queryRefs` deve bater com um `queryRef` do `queryState`; `identityKeys` são as expressões dos campos (só no nível que pode ser expandido, não em folhas); `isCollapsed` / `isPinned` controlam o estado inicial.
- `root.children[]`: nós que o usuário abriu; cada um tem `identityValues` (literais que identificam o nó, incluindo `"null"`) e `isToggled: true`; `children` aninhados representam níveis mais profundos.

```json
{
  "expansionStates": [
    {
      "roles": ["Rows"],
      "levels": [
        {
          "queryRefs": ["dProduto.Categoria"],
          "isCollapsed": true,
          "identityKeys": [
            {
              "Column": {
                "Expression": { "SourceRef": { "Entity": "dProduto" } },
                "Property": "Categoria"
              }
            }
          ],
          "isPinned": true
        }
      ],
      "root": {
        "children": [
          {
            "identityValues": [ { "Literal": { "Value": "'Eletrônicos'" } } ],
            "isToggled": true
          }
        ]
      }
    }
  ]
}
```

---

## 6. Formatação condicional

Formatação orientada a dados é suportada em `dataPoint` dos gráficos e nas células `values` de tabela/matriz — **não** em eixos, legendas nem objetos de contêiner.

### 6.1 Tipos e onde ficam

| Tipo | Visual | Objeto.propriedade | Seletor |
|------|--------|--------------------|---------|
| Gradiente (2 ou 3 cores) | tabela/matriz | `values.backColor` / `values.fontColor` com `FillRule` | `data: [dataViewWildcard 1]` **+** `metadata` |
| Gradiente | gráfico | `dataPoint.fill` com `FillRule` | `data: [dataViewWildcard 0]` **sem** `metadata` |
| Regras (`Conditional.Cases`) | tabela/matriz | `values.backColor` / `values.fontColor` | `data: [dataViewWildcard 1]` **+** `metadata` |
| Regras | gráfico | `dataPoint.fill` | sem seletor, ou só `data: [dataViewWildcard 1]` |
| Valor de campo (coluna com hex) | tabela/matriz e gráfico | mesma propriedade de cor, com `Aggregation` (`Function` 3 ou 4) sobre a coluna de cor | como acima |
| Ícones | tabela/matriz | `values.icon` | `data: [dataViewWildcard 1]` + `metadata` |
| Barras de dados | tabela/matriz | `columnFormatting.dataBars` | **só** `metadata` |
| URL da web | tabela/matriz | `values.webURL` com `Column` | `metadata` |

Regras gerais:

- **Não existem** `backColorRule`, `fontColorRule`, `iconRule`, `dataBar`, `fillRule` como objetos de `tableEx`/`pivotTable` — são descartados em silêncio. Tudo vai na propriedade de cor normal (`backColor.solid.color.expr.FillRule` ou `.Conditional`).
- Em tabela/matriz, a entrada vai no array `values` (exceto barras, em `columnFormatting`). `columnFormatting` é para estilo estático (alinhamento, unidades).
- **Seletor errado apaga a formatação em silêncio.** Tabela/matriz exige `data` **e** `metadata`; gráfico não pode ter `metadata` em formatação condicional (o `metadata` em gráfico serve para cor estática por série — seção 10).
- `metadata` e `SelectRef.ExpressionName` são o `queryRef` da medida no `queryState` do próprio visual.

### 6.2 Gradiente em matriz — `linearGradient2` com `SelectRef`

Entrada do array `objects.values` de um `pivotTable`/`tableEx`:

```json
{
  "properties": {
    "backColor": {
      "solid": {
        "color": {
          "expr": {
            "FillRule": {
              "Input": { "SelectRef": { "ExpressionName": "Medidas.Total Vendas" } },
              "FillRule": {
                "linearGradient2": {
                  "min": { "color": { "Literal": { "Value": "'#DEEFFF'" } } },
                  "max": { "color": { "Literal": { "Value": "'#118DFF'" } } },
                  "nullColoringStrategy": {
                    "strategy": { "Literal": { "Value": "'noColor'" } }
                  }
                }
              }
            }
          }
        }
      }
    }
  },
  "selector": {
    "data": [ { "dataViewWildcard": { "matchingOption": 1 } } ],
    "metadata": "Medidas.Total Vendas"
  }
}
```

- **Os stops (`min`/`mid`/`max`) NÃO levam `expr`**: escreva `{ "Literal": { "Value": "'#hex'" } }` direto em `color`. Um `expr` dentro do stop derruba o Desktop (`visitFillRuleStop`). O `expr` existe só no nível externo (`color.expr.FillRule`).
- **`ThemeDataColor` dentro de `FillRule` renderiza preto.** Use hex `Literal`; para seguir o tema, leia `dataColors[N]` do arquivo de tema e calcule o tom claro (`powerbi-report-author theme shade-color "#118DFF" 0.6`).
- `linearGradient3` **exige `mid`** (`min`, `mid`, `max`); remover `mid` causa erro de renderização ou corpo em branco. Se quer 2 cores, use `linearGradient2`.
- `value` em cada stop é opcional (`{ "Literal": { "Value": "0D" } }`); sem ele o Power BI calcula pelo intervalo dos dados.
- `nullColoringStrategy.strategy`: `'asZero'` (trata nulo como zero), `'noColor'` (sem cor), `'specificColor'` (usa `color` no objeto da estratégia).
- Escolha por significado: magnitude ("quanto?") → gradiente de **uma** cor, claro → saturado; variação/desempenho ("bom ou ruim?", com ponto neutro em zero ou meta) → `linearGradient3` divergente (ruim → neutro → bom). Não use vermelho/verde para magnitude pura.

### 6.3 Gradiente em gráfico de uma série — `dataPoint.fill`

Objeto `dataPoint` completo de um `clusteredColumnChart` (barra mais alta escura, mais baixa clara):

```json
{
  "dataPoint": [
    {
      "properties": {
        "fill": {
          "solid": {
            "color": {
              "expr": {
                "FillRule": {
                  "Input": {
                    "Measure": {
                      "Expression": { "SourceRef": { "Entity": "Medidas" } },
                      "Property": "Total Vendas"
                    }
                  },
                  "FillRule": {
                    "linearGradient2": {
                      "min": { "color": { "Literal": { "Value": "'#D0E8F5'" } } },
                      "max": { "color": { "Literal": { "Value": "'#56B4E9'" } } },
                      "nullColoringStrategy": {
                        "strategy": { "Literal": { "Value": "'noColor'" } }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      },
      "selector": {
        "data": [ { "dataViewWildcard": { "matchingOption": 0 } } ]
      }
    }
  ]
}
```

`Input` referencia a medida do eixo Y (`Measure` ou `Aggregation`, com `SourceRef.Entity`); sem o seletor `dataViewWildcard 0` o gradiente não renderiza. Suportado em `dataPoint.fill` de barChart, clusteredBarChart, columnChart, clusteredColumnChart, funnel, hundredPercentStacked*, ribbonChart, combos, treemap, scatterChart, heatMap, filledMap, shapeMap.

### 6.4 Regras — `Conditional.Cases`

Entrada de `values` em matriz (verde a partir da meta, vermelho abaixo de 80 %, branco no resto):

```json
{
  "properties": {
    "backColor": {
      "solid": {
        "color": {
          "expr": {
            "Conditional": {
              "Cases": [
                {
                  "Condition": {
                    "Comparison": {
                      "ComparisonKind": 2,
                      "Left": {
                        "Measure": {
                          "Expression": { "SourceRef": { "Entity": "Medidas" } },
                          "Property": "Atingimento %"
                        }
                      },
                      "Right": { "Literal": { "Value": "1D" } }
                    }
                  },
                  "Value": { "Literal": { "Value": "'#1AAB40'" } }
                },
                {
                  "Condition": {
                    "Comparison": {
                      "ComparisonKind": 3,
                      "Left": {
                        "Measure": {
                          "Expression": { "SourceRef": { "Entity": "Medidas" } },
                          "Property": "Atingimento %"
                        }
                      },
                      "Right": { "Literal": { "Value": "0.8D" } }
                    }
                  },
                  "Value": { "Literal": { "Value": "'#D64554'" } }
                }
              ],
              "DefaultValue": { "Literal": { "Value": "'#FFFFFF'" } }
            }
          }
        }
      }
    }
  },
  "selector": {
    "data": [ { "dataViewWildcard": { "matchingOption": 1 } } ],
    "metadata": "Medidas.Atingimento %"
  }
}
```

Em gráfico, a mesma expressão vai em `dataPoint.fill`, sem seletor (ou com `dataViewWildcard 1`), nunca com `metadata`.

### 6.5 Ícones — `values.icon`

```json
{
  "properties": {
    "icon": {
      "kind": "Icon",
      "layout": { "expr": { "Literal": { "Value": "'Before'" } } },
      "verticalAlignment": { "expr": { "Literal": { "Value": "'Middle'" } } },
      "value": {
        "expr": {
          "Conditional": {
            "Cases": [
              {
                "Condition": {
                  "Comparison": {
                    "ComparisonKind": 2,
                    "Left": {
                      "Measure": {
                        "Expression": { "SourceRef": { "Entity": "Medidas" } },
                        "Property": "Atingimento %"
                      }
                    },
                    "Right": { "Literal": { "Value": "1D" } }
                  }
                },
                "Value": { "Literal": { "Value": "'CircleHigh'" } }
              },
              {
                "Condition": {
                  "Comparison": {
                    "ComparisonKind": 3,
                    "Left": {
                      "Measure": {
                        "Expression": { "SourceRef": { "Entity": "Medidas" } },
                        "Property": "Atingimento %"
                      }
                    },
                    "Right": { "Literal": { "Value": "0.8D" } }
                  }
                },
                "Value": { "Literal": { "Value": "'CircleLow'" } }
              }
            ],
            "DefaultValue": { "Literal": { "Value": "'CircleMedium'" } }
          }
        }
      }
    }
  },
  "selector": {
    "data": [ { "dataViewWildcard": { "matchingOption": 1 } } ],
    "metadata": "Medidas.Atingimento %"
  }
}
```

`kind` é sempre `"Icon"`; `layout`: `'Before'` (padrão), `'After'`, `'IconOnly'`; `verticalAlignment`: `'Top'`, `'Middle'`, `'Bottom'`. Nomes de ícone válidos (um nome inválido derruba o Desktop com "Unable to find resource"): `CircleHigh`/`CircleMedium`/`CircleLow`, `CircleFilled`/`Circle75`/`CircleHalf`/`Circle25`/`CircleEmpty`, `SymbolHigh`/`SymbolMedium`/`SymbolLow`, `TriangleHigh`/`TriangleMedium`/`TriangleLow`, `ColoredArrowUp`/`ColoredArrowUpRight`/`ColoredArrowRight`/`ColoredArrowDownRight`/`ColoredArrowDown`, `GreyArrowUp`/…/`GreyArrowDown`, `TrafficHigh`/`TrafficMedium`/`TrafficLow`, `FlagHigh`/`FlagMedium`/`FlagLow`, `StarHigh`/`StarMedium`/`StarLow`, `SignalBarFull`/`SignalBarMedium2`/`SignalBarMedium`/`SignalBarLow`/`SignalBarEmpty`, `QuadrantFull`/`Quadrant75`/`Quadrant50`/`Quadrant25`/`QuadrantEmpty`.

### 6.6 Barras de dados — `columnFormatting.dataBars`

Entrada do array `columnFormatting`, com seletor **somente `metadata`** (um `dataViewWildcard` aqui faz as barras sumirem):

```json
{
  "properties": {
    "dataBars": {
      "positiveColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#118DFF'" } } } } },
      "negativeColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#D64554'" } } } } },
      "axisColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#999999'" } } } } },
      "reverseDirection": { "expr": { "Literal": { "Value": "false" } } },
      "hideText": { "expr": { "Literal": { "Value": "false" } } }
    }
  },
  "selector": { "metadata": "Medidas.Total Vendas" }
}
```

Propriedades: `positiveColor`, `negativeColor`, `axisColor`, `reverseDirection`, `hideText`, `minValue`/`maxValue` (opcionais).

### 6.7 Cor vinda de uma coluna (valor de campo)

Não há propriedade especial: coloque uma `Aggregation` (`Function` 3 = Min ou 4 = Max) sobre a coluna que contém o hex (`dProduto[CorHex]`, por exemplo) no lugar do literal em `backColor`/`fontColor`/`fill`. O `metadata` do seletor aponta para a **coluna colorida**, não para a coluna de cor. A coluna de cor deve conter hex válidos (`#FF6B35`).

---

## 7. Seletores

Cada entrada de um array de objeto de formatação pode ter um `selector` que restringe a quais dados a entrada se aplica.

### 7.1 Precedência

| Prioridade | Tipo | Sintaxe | Uso |
|-----------|------|---------|-----|
| 1 | `data` com `scopeId` | `"data": [{ "scopeId": { "Comparison": ... } }]` | um valor de categoria específico (só gráficos) |
| 2 | `data` com `dataViewWildcard` | `"data": [{ "dataViewWildcard": { "matchingOption": N } }]` | todas as instâncias, totais, ou ambos |
| 3 | `metadata` | `"metadata": "Medidas.Total Vendas"` | uma medida/coluna específica (`queryRef`) |
| 4 | `id` | `"id": "default"` | instância definida pelo visual (cartões, botões, cartões de filtro) |
| 5 | nenhum (estático) | sem `selector` | base/fallback; único modo dos objetos de visual inteiro (eixos, legenda, VCOs) |

Dentro da mesma prioridade, **a primeira entrada que casa, na ordem do array, vence**. O schema também aceita `highlightMatching`, `hierarchyMatching` e `order` no seletor.

### 7.2 `dataViewWildcard.matchingOption` e `highlightMatching`

| `matchingOption` | Significado |
|------------------|-------------|
| `0` | instâncias **e** totais (padrão) |
| `1` | só instâncias (linhas de dados; exclui subtotais/totais) |
| `2` | só totais e subtotais |

`highlightMatching` (opcional, no próprio seletor): `0` = só valores não realçados (padrão), `1` = valores e realces, `2` = realçado se existir, senão o valor normal.

Exemplo — rótulos com cor diferente nos totais (objeto `labels`):

```json
{
  "labels": [
    { "properties": { "show": { "expr": { "Literal": { "Value": "true" } } } } },
    {
      "properties": {
        "color": { "solid": { "color": { "expr": { "Literal": { "Value": "'#333333'" } } } } }
      },
      "selector": { "data": [ { "dataViewWildcard": { "matchingOption": 1 } } ] }
    },
    {
      "properties": {
        "color": { "solid": { "color": { "expr": { "Literal": { "Value": "'#000000'" } } } } },
        "bold": { "expr": { "Literal": { "Value": "true" } } }
      },
      "selector": { "data": [ { "dataViewWildcard": { "matchingOption": 2 } } ] }
    }
  ]
}
```

### 7.3 `scopeId` — cor por valor de categoria

Só em gráficos (barra, coluna, pizza, rosca, linha, área, dispersão, treemap, funil). Só `ComparisonKind: 0` é honrado (1–4 passam no schema mas são ignorados; ≥ 5 falham no schema). Para condições compostas, use `Conditional.Cases` (seção 6).

```json
{
  "properties": {
    "fill": { "solid": { "color": { "expr": { "Literal": { "Value": "'#E66C37'" } } } } }
  },
  "selector": {
    "data": [
      {
        "scopeId": {
          "Comparison": {
            "ComparisonKind": 0,
            "Left": {
              "Column": {
                "Expression": { "SourceRef": { "Entity": "dProduto" } },
                "Property": "Categoria"
              }
            },
            "Right": { "Literal": { "Value": "'Eletrônicos'" } }
          }
        }
      }
    ]
  }
}
```

### 7.4 `id` — instâncias por tipo de visual

| Tipo de visual | Valores de `id` | Objetos afetados |
|----------------|-----------------|------------------|
| `cardVisual` | `"default"` | `accentBar`, `outline`, `fillCustom`, `label`, `value`, `layout`, `spacing`, `padding`, `divider`, `image`, `shadowCustom`, `glowCustom`, `referenceLabelTitle`/`Value`/`Detail` |
| `actionButton`, `pageNavigator`, `bookmarkNavigator` | `"default"`, `"hover"`, `"selected"`, `"disabled"` | `fill`, `outline`, `text`, `icon`, `shadow`, `glow` |
| `advancedSlicerVisual` | `"default"`, `"hover"`, `"press"`, `"selected"`, `"mixed"` | `accentBar`, `background`, `label`, `outline`, `padding`, `selectionIcon`, `spacing` |
| `pivotTable` | `"Row"`, `"Column"` | `subTotals` |
| `filterCard` (em `page.json`) | `"Applied"`, `"Available"` (PascalCase obrigatório) | `filterCard` |

`powerbi-report-author formatting list-objects <tipo>` anota os objetos que exigem seletor (`fill (selector: default|hover|selected|disabled)`), e `formatting describe-object <tipo> <objeto>` mostra `_selectorHint`. **Sem o `id`, as propriedades são descartadas em silêncio** — o objeto renderiza com a aparência padrão do tema, sem erro.

**Dupla entrada** — `actionButton`, `pageNavigator` e `bookmarkNavigator` exigem **duas** entradas por objeto: uma estática (sem seletor) e uma com `id`. Em `cardVisual` e `shape` a entrada com `id` sozinha basta.

```json
{
  "fill": [
    {
      "properties": {
        "show": { "expr": { "Literal": { "Value": "true" } } },
        "fillColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#118DFF'" } } } } },
        "transparency": { "expr": { "Literal": { "Value": "0D" } } }
      }
    },
    {
      "properties": {
        "show": { "expr": { "Literal": { "Value": "true" } } },
        "fillColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#118DFF'" } } } } },
        "transparency": { "expr": { "Literal": { "Value": "0D" } } }
      },
      "selector": { "id": "default" }
    }
  ]
}
```

Barra de destaque de `cardVisual` (entrada única):

```json
{
  "accentBar": [
    {
      "properties": {
        "show": { "expr": { "Literal": { "Value": "true" } } },
        "position": { "expr": { "Literal": { "Value": "'Left'" } } },
        "color": { "solid": { "color": { "expr": { "Literal": { "Value": "'#118DFF'" } } } } },
        "width": { "expr": { "Literal": { "Value": "4D" } } }
      },
      "selector": { "id": "default" }
    }
  ]
}
```

### 7.5 Quais objetos aceitam seletor

| Objeto | Seletores |
|--------|-----------|
| `dataPoint` | `metadata`, `data` (wildcard e `scopeId`) |
| `labels` | `data`, `metadata` |
| `columnFormatting` | `metadata` |
| `values` | `metadata`, `data` |
| `filterCard` | `id` (`Applied`/`Available`) |
| objetos de cardVisual / botões / navegadores / slicers modernos / shape | `id` |
| `legend`, `categoryAxis`, `valueAxis`, `title`, `background`, `border` (VCOs) | **nenhum** — omita `selector` |

---

## 8. Tabela e matriz (`tableEx` e `pivotTable`)

### 8.1 Papéis e escolha do tipo

- `tableEx` — todos os campos em `Values` (colunas; aceita dimensões e medidas). `catalog describe tableEx` → papel único `Values`.
- `pivotTable` — `Rows` (dimensões de linha), `Columns` (dimensões de coluna) e `Values` (medidas; papel obrigatório). Quando o usuário pede "matriz", é este.
- Uma `tableEx` com dimensões e medidas onde se queria matriz renderiza **cabeçalhos sem linhas** — use `pivotTable` com as dimensões em `Rows`.
- **`active` nunca aparece em projeções de `tableEx`/`pivotTable`** — dispara drill e faz colunas desaparecerem.

### 8.2 Padrão obrigatório: largura de coluna

Sem `columnHeaders.autoSizeColumnWidth: true` + `columnHeaders.columnAdjustment: 'growToFit'`, as colunas renderizam encolhidas com espaço sobrando à direita. Valores de `columnAdjustment` (CLI): `fitToContent`, `growToFit`, `fixedWidth`. Aplique em todo `tableEx`/`pivotTable`, salvo pedido explícito em contrário:

```json
{
  "columnHeaders": [
    {
      "properties": {
        "columnAdjustment": { "expr": { "Literal": { "Value": "'growToFit'" } } },
        "autoSizeColumnWidth": { "expr": { "Literal": { "Value": "true" } } }
      }
    }
  ]
}
```

Para o relatório inteiro, o mesmo par pode ir no tema em `visualStyles.tableEx["*"].columnHeaders` e `visualStyles.pivotTable["*"].columnHeaders` (JSON plano, sem `expr`) — nunca em `visualStyles["*"]`, porque `columnHeaders` não existe em outros tipos.

### 8.3 Template de matriz

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.11.0/schema.json",
  "name": "a1b2c3d4e5f6a7b8c9d0",
  "position": { "x": 20, "y": 160, "z": 2000, "height": 400, "width": 700, "tabOrder": 2000 },
  "visual": {
    "visualType": "pivotTable",
    "query": {
      "queryState": {
        "Rows": {
          "projections": [
            {
              "field": {
                "Column": {
                  "Expression": { "SourceRef": { "Entity": "dVendedor" } },
                  "Property": "Nome"
                }
              },
              "queryRef": "dVendedor.Nome",
              "nativeQueryRef": "Nome"
            }
          ]
        },
        "Values": {
          "projections": [
            {
              "field": {
                "Measure": {
                  "Expression": { "SourceRef": { "Entity": "Medidas" } },
                  "Property": "Total Vendas"
                }
              },
              "queryRef": "Medidas.Total Vendas",
              "nativeQueryRef": "Total Vendas"
            },
            {
              "field": {
                "Measure": {
                  "Expression": { "SourceRef": { "Entity": "Medidas" } },
                  "Property": "Atingimento %"
                }
              },
              "queryRef": "Medidas.Atingimento %",
              "nativeQueryRef": "Atingimento %"
            }
          ]
        }
      }
    },
    "objects": {
      "columnHeaders": [
        {
          "properties": {
            "columnAdjustment": { "expr": { "Literal": { "Value": "'growToFit'" } } },
            "autoSizeColumnWidth": { "expr": { "Literal": { "Value": "true" } } },
            "fontColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#FFFFFF'" } } } } },
            "backColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#2B579A'" } } } } }
          }
        }
      ],
      "values": [
        {
          "properties": {
            "fontColorPrimary": { "solid": { "color": { "expr": { "Literal": { "Value": "'#252423'" } } } } },
            "fontColorSecondary": { "solid": { "color": { "expr": { "Literal": { "Value": "'#252423'" } } } } },
            "backColorPrimary": { "solid": { "color": { "expr": { "Literal": { "Value": "'#FFFFFF'" } } } } },
            "backColorSecondary": { "solid": { "color": { "expr": { "Literal": { "Value": "'#F5F5F5'" } } } } }
          }
        }
      ],
      "rowTotal": [
        {
          "properties": {
            "fontColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#FFFFFF'" } } } } },
            "backColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#1B3A5C'" } } } } },
            "applyToHeaders": { "expr": { "Literal": { "Value": "true" } } }
          }
        }
      ]
    },
    "visualContainerObjects": {
      "stylePreset": [
        { "properties": { "name": { "expr": { "Literal": { "Value": "'None'" } } } } }
      ]
    }
  }
}
```

### 8.4 Cores customizadas — as três armadilhas

1. **`stylePreset: 'None'` é obrigatório** sempre que houver cor customizada de linha, cabeçalho ou total. Sem o VCO `stylePreset`, o preset padrão se aplica e **sobrescreve** `backColorPrimary`/`backColorSecondary`/`columnHeaders.backColor` com fundo branco — sem erro, sem aviso. É o bug mais comum em tabelas de tema escuro. Presets disponíveis: `None`, `Minimal`, `BoldHeader`, `AlternatingRows`, `ContrastAlternatingRows`, `FlashyRows`, `BoldHeaderFlashyRows`, `Sparse`, `Condensed`; `tableEx` ainda tem `Default` e `AlternatingRowsNew`.
2. **`values.fontColor` e `values.backColor` são slots de formatação condicional** (descrição no CLI: "Format the font color based on a value"). Definir `values.fontColor` estático **não tem efeito** — o texto herda o `foreground` do tema (texto invisível em matrizes escuras). Para cor estática use `fontColorPrimary`/`fontColorSecondary` (linhas ímpares/pares) e `backColorPrimary`/`backColorSecondary`. Sempre que definir `backColorPrimary/Secondary`, defina também `fontColorPrimary/Secondary`. Nos demais objetos (`columnHeaders`, `rowHeaders`, `rowTotal`, `columnTotal`, `subTotals`), `fontColor`/`backColor` são estáticos normais.
3. **Totais em matriz são `rowTotal` (linha de total) e `columnTotal` (coluna "Total")** — não `total`, cujo `fontColor` também é slot condicional. Ambos têm `fontColor`, `backColor`, `applyToHeaders`. `subTotals` exige seletor `id` `"Row"` ou `"Column"` e tem `rowSubtotals`, `rowSubtotalsPosition` (`Top`/`Bottom`), `columnSubtotals`, `perRowLevel`, `applyToHeaders`.

### 8.5 Regiões de formatação

| Região | Objeto | Propriedades-chave |
|--------|--------|--------------------|
| Células de dados + cabeçalhos de linha | `values` | `backColorPrimary/Secondary`, `fontColorPrimary/Secondary`, `bandedRowHeaders` (matriz), `wordWrap`, `icon`, `webURL` |
| Cabeçalhos de coluna | `columnHeaders` | `fontColor`, `backColor`, `outlineStyle`, `outlineColor`, `autoSizeColumnWidth`, `columnAdjustment`, `wordWrap` |
| Cabeçalhos de linha (matriz) | `rowHeaders` | `fontColor`, `backColor`, `stepped`, `showExpandCollapseButtons`, `autoExpand`, `repeatRowHeaders` |
| Linha de totais | `rowTotal` | `fontColor`, `backColor`, `applyToHeaders` |
| Coluna de totais | `columnTotal` | `fontColor`, `backColor`, `applyToHeaders` |
| Subtotais | `subTotals` (id `Row`/`Column`) | `fontColor`, `backColor`, `rowSubtotals`, `columnSubtotals` |
| Grade | `grid` | linhas horizontais/verticais, `rowPadding` |
| Estilo por coluna | `columnFormatting` (seletor `metadata`) | `alignment`, `labelDisplayUnits`, `labelPrecision`, `dataBars` |

Listas completas: `powerbi-report-author formatting list-objects tableEx` (objetos: `accessibility`, `clustering`, `columnFormatting`, `columnHeaders`, `columnWidth`, `general`, `grid`, `sparklines`, `total`, `values`) e `list-objects pivotTable` (acrescenta `annotationTemplate`, `blankRows`, `columnTotal`, `rowHeaders`, `rowTotal`, `subTotals`). Formatação condicional: seção 6. Expandir/recolher hierarquias: `expansionStates` (seção 5.7).

---

## 9. `page.json` avançado: interações, drillthrough, painel de filtros, acessibilidade

### 9.1 Interações entre visuais — `visualInteractions`

Por padrão, todo visual filtra/realça os demais. Só adicione entradas para **sobrescrever** o padrão:

```json
{
  "visualInteractions": [
    { "source": "f4214b297bb2c1e49dfe", "target": "a1b2c3d4e5f6a7b8c9d0", "type": "NoFilter" },
    { "source": "f4214b297bb2c1e49dfe", "target": "0d1e2f3a4b5c6d7e8f9a", "type": "DataFilter" }
  ]
}
```

| `type` | Efeito |
|--------|--------|
| `NoFilter` | a seleção na origem é ignorada pelo destino (visuais de referência/benchmark) |
| `DataFilter` | a seleção filtra o destino (cartões e KPIs devem receber filtro, não realce) |
| `HighlightFilter` | a seleção realça os dados correspondentes no destino (padrão dos gráficos) |
| `Default` | o tipo do destino decide entre filtro e realce |

Configure deliberadamente; não entregue os padrões sem revisar. Para tornar "filtrar" o padrão do relatório inteiro, use `settings.defaultFilterActionIsDataFilter: true` em `report.json`.

### 9.2 Página de drillthrough — `pageBinding`

Cada campo de drillthrough precisa de **duas** coisas: um filtro em `filterConfig` com `howCreated: "Drillthrough"` e uma entrada em `pageBinding.parameters` cujo `boundFilter` aponta para o `name` desse filtro.

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/page/2.1.0/schema.json",
  "name": "ReportSection2c3d4e5f6a7b8c9d0e1f2a3b",
  "displayName": "Detalhe do Produto",
  "displayOption": "FitToPage",
  "height": 720,
  "width": 1280,
  "type": "Drillthrough",
  "visibility": "HiddenInViewMode",
  "filterConfig": {
    "filters": [
      {
        "name": "Filter7a8b9c0d1e2f3a4b5c6d7e8f",
        "field": {
          "Column": {
            "Expression": { "SourceRef": { "Entity": "dProduto" } },
            "Property": "Produto"
          }
        },
        "type": "Categorical",
        "howCreated": "Drillthrough"
      }
    ]
  },
  "pageBinding": {
    "name": "Pod",
    "type": "Drillthrough",
    "parameters": [
      {
        "name": "Param_Filter7a8b9c0d1e2f3a4b5c6d7e8f",
        "boundFilter": "Filter7a8b9c0d1e2f3a4b5c6d7e8f",
        "fieldExpr": {
          "Column": {
            "Expression": { "SourceRef": { "Entity": "dProduto" } },
            "Property": "Produto"
          }
        }
      }
    ]
  }
}
```

- `pageBinding.name` costuma ser `"Pod"`; `pageBinding.type` é `"Drillthrough"` (ou `"Tooltip"` para páginas de dica de ferramenta, ou `"Default"`). `referenceScope: "CrossReport"` habilita drillthrough entre relatórios; `acceptsFilterContext: "None"` impede que os demais filtros da origem acompanhem o salto.
- Páginas de drillthrough devem ter um botão **Voltar** (`actionButton` com `visualLink.type = 'Back'`) e normalmente `visibility: "HiddenInViewMode"`.
- **Página de dica de ferramenta:** `type: "Tooltip"`, `pageBinding.type: "Tooltip"`, tela pequena (tipicamente 320×240, `displayOption: "ActualSize"`); no visual que a consome, VCO `visualTooltip` com `type: 'Canvas'` e `section` = nome da página. Nunca coloque dados críticos só na dica (não é acessível por teclado).

### 9.3 Fundo e papel de parede — `background` e `outspace`

`background` é o retângulo da tela; `outspace` é a área fora dela (papel de parede). Os dois têm `color`, `transparency` (0–100) e `image`; **nenhum dos dois tem `show`** (o `show` existe só no VCO `background` dos visuais — o schema de página rejeita). Defina `transparency` explicitamente (`0D`): fundo claro com alta transparência deixa o papel de parede vazar e cria cores compostas inesperadas. Antes de editar `outspace`, valide contra o schema via `pbip:pbir-format` quando disponível.

```json
{
  "outspace": [
    {
      "properties": {
        "color": { "solid": { "color": { "expr": { "Literal": { "Value": "'#0D1117'" } } } } },
        "transparency": { "expr": { "Literal": { "Value": "0D" } } }
      }
    }
  ]
}
```

**Imagem de fundo** usa o sub-objeto aninhado `image.image` (`name`, `url`, `scaling`) — exemplo completo na seção 3.5. Uma estrutura plana `image.name/url/scaling` falha em silêncio. `scaling`: `'Fit'` (cabe inteira, pode sobrar borda), `'Fill'` (preenche, pode cortar), `'Stretch'` (deforma). A imagem precisa estar em `StaticResources/RegisteredResources/` e registrada em `report.json` (seção 12).

### 9.4 Painel de filtros — `outspacePane` e `filterCard`

Aparência do painel (12 propriedades: `backgroundColor`, `transparency`, `foregroundColor`, `titleSize`, `headerSize`, `searchTextSize`, `fontFamily`, `border`, `borderColor`, `checkboxAndApplyColor`, `inputBoxColor`, `width`):

```json
{
  "outspacePane": [
    {
      "properties": {
        "backgroundColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#FFFFFF'" } } } } },
        "foregroundColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#252423'" } } } } },
        "titleSize": { "expr": { "Literal": { "Value": "12D" } } },
        "headerSize": { "expr": { "Literal": { "Value": "11D" } } },
        "fontFamily": { "expr": { "Literal": { "Value": "'Segoe UI'" } } },
        "border": { "expr": { "Literal": { "Value": "true" } } },
        "borderColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#C8C8C8'" } } } } },
        "checkboxAndApplyColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#118DFF'" } } } } },
        "width": { "expr": { "Literal": { "Value": "250D" } } }
      }
    }
  ],
  "filterCard": [
    {
      "properties": {
        "backgroundColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#FFFFFF'" } } } } },
        "foregroundColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#252423'" } } } } },
        "textSize": { "expr": { "Literal": { "Value": "9D" } } },
        "border": { "expr": { "Literal": { "Value": "true" } } },
        "borderColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#C8C8C8'" } } } } }
      },
      "selector": { "id": "Available" }
    },
    {
      "properties": {
        "backgroundColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#E8F0FE'" } } } } },
        "borderColor": { "solid": { "color": { "expr": { "Literal": { "Value": "'#118DFF'" } } } } }
      },
      "selector": { "id": "Applied" }
    }
  ]
}
```

`filterCard` tem 8 propriedades por estado (`backgroundColor`, `transparency`, `foregroundColor`, `textSize`, `fontFamily`, `inputBoxColor`, `border`, `borderColor`); os ids são `"Applied"` (ativo) e `"Available"` (disponível), **em PascalCase**. O painel **não herda** das cores estruturais do tema: para valer no relatório inteiro, coloque `outspacePane` e `filterCard` em `visualStyles["*"]["*"]` do tema (com `$id` no lugar do seletor — seção 11). `outspacePane` também pode ir em `report.json → objects`.

### 9.5 Outros objetos de página

- `pageSize` (`pageSizeTypes`, `pageSizeWidth`, `pageSizeHeight`) e `displayArea.verticalAlignment` — controlam o tamanho/alinhamento, redundantes com `height`/`width`/`displayOption` na maioria dos casos.
- `pageRefresh` (`show`, `refreshType`, `duration`, `measure`, `checkEvery`) — atualização automática; só tem efeito real com fontes DirectQuery (mínimo 1 s em capacidade Premium; 30 min em capacidade compartilhada).
- `personalizeVisual` (`show`, `perspectiveRef`, `applyToAllPages`) — "Personalizar este visual" por página; a chave global é `settings.allowInlineExploration` em `report.json`.

### 9.6 Botões, navegação e bookmarks

- **`actionButton`** — a ação fica no VCO `visualLink` (não em uma propriedade `action`): `visualLink.type` aceita `PageNavigation`, `Bookmark`, `Drillthrough`, `WebUrl`, `Back` (o enum do CLI também lista `Qna`, `ApplyAllSlicers`, `ClearAllSlicers`, `DataFunction`), mais `visualLink.show` e `visualLink.tooltip`; o destino vai em `navigationSection` / `bookmark` / `drillthroughSection` / `webUrl` (`powerbi-report-author formatting describe-object actionButton visualLink`). Estados visuais (`fill`, `text`, `outline`, `icon`) exigem a dupla entrada com `id` (seção 7.4). Sempre defina `altText` (VCO `general`); toda página de destino de drillthrough precisa de um botão Voltar.
- **`pageNavigator`** e **`bookmarkNavigator`** geram a barra de navegação automaticamente; o `bookmarkNavigator` referencia um grupo de bookmarks.
- **Slicers sincronizados** persistem via `syncGroup` no `visual.json` do slicer — sincronização por campo, entre páginas (seção 13).
- **Bookmarks** capturam estado composto e referenciam visuais pelo `name` hexadecimal (seção 3.8).

### 9.7 Acessibilidade como propriedades verificáveis

- `position.tabOrder` deve seguir a ordem de leitura (esquerda→direita, cima→baixo), não a ordem de criação.
- Texto alternativo é `visualContainerObjects.general.altText` por visual e aceita valor estático ou expressão orientada por medida (DAX) — escreva o insight e o valor, nunca só o tipo de gráfico.
- Alvos interativos (itens de slicer, botões) com pelo menos 24×24 px.
- Não desligue `visualHeader` indiscriminadamente — "Mostrar como tabela" e as ações do cabeçalho são recursos de acessibilidade (esconda só em visuais decorativos).
- Sem carrossel automático de bookmarks; contraste texto/fundo revalidado a cada troca de tema.

---

## 10. Cascata de formatação e estratégia de cor

### 10.1 As 8 camadas (a mais alta vence)

| Prioridade | Camada | Arquivo | Codificação |
|-----------|--------|---------|-------------|
| 1 (maior) | Formatação condicional | `visual.json → objects` (`FillRule`, `Conditional`) | expressões PBIR |
| 2 | Objetos do visual | `visual.json → visual.objects` | expressões PBIR |
| 3 | Objetos do contêiner (VCO) | `visual.json → visual.visualContainerObjects` | expressões PBIR |
| 4 | Objetos da página | `page.json → objects` | expressões PBIR |
| 5 | Tema customizado (por tipo) | `visualStyles[tipo]["*"][objeto]` | JSON plano |
| 6 | Tema customizado (curinga) | `visualStyles["*"]["*"][objeto]` | JSON plano |
| 7 | Tema base | `StaticResources/SharedResources/BaseThemes/` | JSON plano |
| 8 (menor) | Padrões do sistema | embutidos no Desktop | — |

Uma propriedade definida na camada 2 sobrescreve a mesma propriedade nas camadas 3–8. Trocar o tema mexe só nas camadas 5–6: cores fixas em `page.json` e `visual.json` continuam valendo e precisam ser varridas na mesma operação. Quando o resultado da cascata importa visualmente, confira no Desktop com `powerbi-desktop screenshot <pageId>`.

**Regra da herança parcial:** um grupo de `objects`/`visualContainerObjects` com **uma** propriedade explícita perde a herança das demais propriedades daquele grupo — o Power BI volta às cores/valores do sistema, não aos do tema. Consequências práticas:

- Ao definir qualquer VCO por visual, defina **juntos** `background`, `border` (com `radius`), `padding` e `visualHeader`; um `padding` omitido volta a 0 e o conteúdo cola na borda (slicers cortam a última linha).
- Ao colorir `columnHeaders.backColor`, defina também `columnHeaders.fontColor`; ao definir `backColorPrimary/Secondary`, defina `fontColorPrimary/Secondary`.
- Objetos de `cardVisual` (`accentBar`, `outline`, `layout`, `padding`) não cascateiam do tema com confiabilidade — sempre por visual, com `selector: { "id": "default" }`.

### 10.2 Três codificações do mesmo valor

| Valor | Tema (JSON plano) | Tema `visualStyles` | PBIR (`visual.json`/`page.json`) |
|-------|-------------------|---------------------|----------------------------------|
| Booleano | `true` | `true` | `{"expr":{"Literal":{"Value":"true"}}}` |
| Número | `12` | `12` | `{"expr":{"Literal":{"Value":"12D"}}}` |
| Inteiro | `3` | `3` | `{"expr":{"Literal":{"Value":"3L"}}}` |
| Texto | `"dotted"` | `"dotted"` | `{"expr":{"Literal":{"Value":"'dotted'"}}}` |
| Cor | `"#118DFF"` | `"#118DFF"` ou `{"solid":{"color":"#118DFF"}}` | `{"solid":{"color":{"expr":{"Literal":{"Value":"'#118DFF'"}}}}}` |
| Cor do tema | — | — | `{"solid":{"color":{"expr":{"ThemeDataColor":{"ColorId":0,"Percent":0}}}}}` |

Usar a codificação errada é o erro de formatação número 1. `powerbi-report-author expr encode` gera a forma PBIR; `theme encode --kind <bool|number|integer|string|color> <valor>` gera a forma de tema.

### 10.3 Onde cada mecanismo de cor mora

| Objetivo | Caminho |
|----------|---------|
| Cor base de um gráfico de **1 série** (sem `Series`) | `dataPoint.defaultColor` (sem seletor) |
| Cor por série (2+ medidas em `Y` ou papel `Series`) | `dataPoint.fill` + `selector.metadata` = `queryRef` da medida |
| Cor por valor de categoria | `dataPoint.fill` + `selector.data[].scopeId` |
| Gradiente por valor | `dataPoint.fill` + `FillRule` (stops em hex `Literal`) — seção 6 |
| Barra de destaque de cartão (aceita medida) | `accentBar.color` com `id: "default"` |
| Rótulos de dados / título | `labels.color`, `title.fontColor` |
| Barras, ícones e mapa de calor em tabela/matriz | `columnFormatting.dataBars`, `values.icon`, `values.backColor` — seção 6 |

### 10.4 `defaultColor` × `fill` + `metadata`

- **`defaultColor` pinta tudo de uma cor só.** Em gráfico com `Series` ou várias medidas, todas as barras e a legenda colapsam em uma cor. Use só em 1 série.
- **`fill` sem seletor deixa as barras invisíveis** (os dados existem — a dica de ferramenta funciona — mas nada renderiza). `fill` sempre com `metadata` (por série) ou `scopeId` (por categoria).
- **`ThemeDataColor` com seletor `metadata` pode resolver para branco ou preto.** Nas entradas por série use hex `Literal`.
- **Não cartesianos ignoram `metadata`.** Pizza, rosca, dispersão, treemap e funil descartam `dataPoint.fill` + `metadata` em silêncio e voltam ao tema; use `scopeId` por valor de categoria.
- Gráfico de barras com uma medida renderiza todas as barras na mesma cor porque a paleta atribui cor **por série, não por categoria** — para diferenciar categorias use `scopeId` ou um gradiente `FillRule` (nunca duplique o campo como categoria e legenda).

Exemplo — duas séries com cores fixas (objeto `dataPoint`):

```json
{
  "dataPoint": [
    {
      "properties": {
        "fill": { "solid": { "color": { "expr": { "Literal": { "Value": "'#118DFF'" } } } } }
      },
      "selector": { "metadata": "Medidas.Total Vendas" }
    },
    {
      "properties": {
        "fill": { "solid": { "color": { "expr": { "Literal": { "Value": "'#E66C37'" } } } } }
      },
      "selector": { "metadata": "Medidas.Total Meta" }
    }
  ]
}
```

### 10.5 Mesma medida, mesma cor em todos os visuais

`dataColors` do tema é consumido **por índice na ordem das projeções de cada visual**, não pela identidade da medida. Se o visual A projeta `[Total Vendas, Total Meta]` e o visual B projeta `[Total Meta, Total Vendas]`, `Total Vendas` recebe `dataColors[0]` em A e `dataColors[1]` em B. Convenção: antes de criar os visuais, mantenha um **mapa medida→cor chaveado por `queryRef`** e aplique-o em todo visual que referencia essas medidas — `fill` + `metadata` nos multi-série, `defaultColor` nos de uma série, hex `Literal` sempre, cores saturadas com contraste contra o fundo.

| `queryRef` | Cor | Origem |
|------------|-----|--------|
| `Medidas.Total Vendas` | `#118DFF` | `dataColors[0]` |
| `Medidas.Total Meta` | `#E66C37` | `dataColors[2]` |
| `Medidas.Qtd Pedidos` | `#1AAB40` | `dataColors[9]` |

---

## 11. Tema — estrutura do JSON

Arquivo em `StaticResources/RegisteredResources/<Nome>-<guid>.json`, registrado em `report.json` nos três lugares descritos na seção 3.3. Tudo em **JSON plano** (sem `expr`). Anatomia:

```json
{
  "name": "TemaProjeto-a1b2c3d4.json",
  "dataColors": ["#118DFF", "#12239E", "#E66C37", "#6B007B", "#E044A7", "#744EC2", "#D9B300", "#D64550", "#197278", "#1AAB40"],
  "good": "#1AAB40",
  "neutral": "#D9B300",
  "bad": "#D64554",
  "maximum": "#118DFF",
  "center": "#D9B300",
  "minimum": "#DEEFFF",
  "null": "#FF7F48",
  "firstLevelElements": "#252423",
  "secondLevelElements": "#605E5C",
  "thirdLevelElements": "#F3F2F1",
  "fourthLevelElements": "#B3B0AD",
  "background": "#FFFFFF",
  "secondaryBackground": "#C8C6C4",
  "tableAccent": "#118DFF",
  "textClasses": {
    "callout": { "fontSize": 45, "fontFace": "DIN", "color": "#252423" },
    "title": { "fontSize": 12, "fontFace": "DIN", "color": "#252423" },
    "header": { "fontSize": 12, "fontFace": "Segoe UI Semibold", "color": "#252423" },
    "label": { "fontSize": 10, "fontFace": "Segoe UI", "color": "#252423" }
  },
  "visualStyles": {
    "*": {
      "*": {
        "title": [ { "show": true, "fontSize": 12, "fontColor": { "solid": { "color": "#333333" } } } ],
        "background": [ { "show": true, "color": { "solid": { "color": "#FFFFFF" } }, "transparency": 0 } ],
        "border": [ { "show": true, "color": { "solid": { "color": "#E0E0E0" } }, "radius": 4, "width": 1 } ],
        "filterCard": [
          { "$id": "Applied", "backgroundColor": { "solid": { "color": "#E8F0FE" } } },
          { "$id": "Available", "backgroundColor": { "solid": { "color": "#FFFFFF" } } }
        ]
      }
    },
    "tableEx": {
      "*": {
        "columnHeaders": [ { "autoSizeColumnWidth": true, "columnAdjustment": "growToFit" } ]
      }
    }
  }
}
```

- **`dataColors`** — paleta categórica, indexada por `ThemeDataColor.ColorId`. Um tema customizado **substitui a lista inteira** (não há mesclagem com as 41 cores do tema base); esgotada a lista, o Power BI gera variações.
- **Sentimento:** `good`, `neutral`, `bad` (cascata, KPI). **Padrões de gradiente:** `maximum`, `center`, `minimum`, `null` — só semeiam o seletor de escala de cores; regras condicionais não são escritas no tema.
- **7 cores estruturais** (com alias legado): `firstLevelElements` = `foreground` (rótulos, texto de cartão, itens de slicer); `secondLevelElements` = `foregroundNeutralSecondary` (legenda, eixos, cabeçalhos de tabela); `thirdLevelElements` = `backgroundLight` (linhas de grade, fundo de cabeçalho de slicer, preenchimento de shape); `fourthLevelElements` = `foregroundNeutralTertiary` (legenda esmaecida, rótulo de categoria de cartão); `background`; `secondaryBackground` = `backgroundNeutral` (contorno de grade, botão desabilitado); `tableAccent` (contorno de grade de tabela/matriz). Em tema escuro, ajuste **todas** juntas — só `background` escuro deixa o texto invisível.
- **`textClasses`:** 4 primárias — `label` (valores de tabela/matriz, itens de slicer), `title` (títulos de eixo), `callout` (valor do cartão), `header` — e derivadas automáticas (`largeTitle`, `boldLabel`, `lightLabel`, `smallLabel`, `largeLabel`, `semiboldLabel`, `largeLightLabel`, `smallLightLabel`). Propriedades: `fontFace`, `fontSize` (pt), `color`, opcional `bold`.
- **`visualStyles[tipo][preset][objeto]`** — ordem de resolução (primeiro que casa vence): `tema[tipo][presetAtivo][objeto]` → `tema[tipo]["*"][objeto]` → `tema["*"][presetAtivo][objeto]` → `tema["*"]["*"][objeto]` → tema base (tipo, depois `*`) → sistema. `"*"` no nível 1 = todos os tipos; no nível 2 = sem preset; presets nomeados são escolhidos por visual pelo VCO `stylePreset.name`.
- **`$id`** dentro de uma entrada de `visualStyles` é o equivalente do `selector.id` PBIR (`"Applied"`/`"Available"`, `"default"`, `"Row"`/`"Column"`).
- **Cores em `visualStyles`:** algumas aceitam hex direto, outras exigem `{ "solid": { "color": "#hex" } }` — na dúvida, use a forma estruturada. Slicers modernos usam as chaves `listSlicer`/`advancedSlicerVisual`/`filterSlicer`; a chave `slicer` só afeta o slicer clássico.
- **`shadeColor`:** `ThemeDataColor.Percent` aplica, por canal RGB, `c + (255 − c) × p` se `p > 0` (clareia) ou `c × (1 + p)` se `p < 0` (escurece). `powerbi-report-author theme shade-color "#118DFF" 0.4` → `#70BBFF`; valores negativos precisam de `--` antes: `theme shade-color "#118DFF" -- -0.4` → `#0A5599`. Uso típico: `0` séries, `0.4`–`0.8` fundos, `-0.2`–`-0.4` texto/bordas de ênfase.
- **Cache por nome de arquivo:** a cada edição do tema, gere um novo `<guid>`, mantenha `<Nome>`, renomeie o arquivo (`Rename-Item`/`mv`), atualize o `name` interno e as três referências em `report.json`, e recarregue o Desktop. Depois, `powerbi-report-author validate <caminho.Report>` (e `preview-themes` para conferir o mapeamento).

---

## 12. Imagens

### 12.1 Três fontes para o visual `image`

Objetos do visual: `general`, `image`, `imageScaling` (`imageScalingType`: `Normal`, `Fit`, `Fill`). `image.sourceType` aceita `image`, `imageUrl`, `imageData`.

**Arquivo local registrado** — `general.imageUrl` com `ResourcePackageItem` plano:

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.11.0/schema.json",
  "name": "0d1e2f3a4b5c6d7e8f9a",
  "position": { "x": 16, "y": 16, "z": 0, "height": 104, "width": 304, "tabOrder": 0 },
  "visual": {
    "visualType": "image",
    "objects": {
      "general": [
        {
          "properties": {
            "imageUrl": {
              "expr": {
                "ResourcePackageItem": {
                  "PackageName": "RegisteredResources",
                  "PackageType": 1,
                  "ItemName": "logo-empresa17123456789012345.png"
                }
              }
            }
          }
        }
      ]
    },
    "drillFilterOtherVisuals": true
  }
}
```

**URL pública** — `image.sourceType = 'imageUrl'` + `image.sourceUrl` (objeto `objects.image`; HTTPS, acesso anônimo, apontando direto para o arquivo):

```json
{
  "image": [
    {
      "properties": {
        "sourceType": { "expr": { "Literal": { "Value": "'imageUrl'" } } },
        "sourceUrl": { "expr": { "Literal": { "Value": "'https://exemplo.com/imagens/logo.png'" } } }
      }
    }
  ]
}
```

**Campo do modelo** — `image.sourceType = 'imageData'` + `image.sourceField` (medida, ou coluna embrulhada em `Aggregation` com `Function: 3`); o campo precisa ter `dataCategory: ImageUrl` no TMDL, senão renderiza em branco — confira antes:

```json
{
  "image": [
    {
      "properties": {
        "sourceType": { "expr": { "Literal": { "Value": "'imageData'" } } },
        "sourceField": {
          "expr": {
            "Measure": {
              "Expression": { "SourceRef": { "Entity": "Medidas" } },
              "Property": "URL Logo Categoria"
            }
          }
        }
      }
    }
  ]
}
```

### 12.2 Registro em `report.json`

1. Copie o arquivo para `StaticResources/RegisteredResources/` acrescentando um sufixo numérico único antes da extensão (`logo-empresa.png` → `logo-empresa17123456789012345.png`), como o Desktop faz, para evitar colisões. Se a imagem já existe e está registrada, reutilize.
2. Adicione (ou complete) o pacote `RegisteredResources`:

```json
{
  "resourcePackages": [
    {
      "name": "RegisteredResources",
      "type": "RegisteredResources",
      "items": [
        { "name": "logo-empresa17123456789012345.png", "path": "logo-empresa17123456789012345.png", "type": "Image" }
      ]
    }
  ]
}
```

- `type` deve ser `"Image"` (qualquer outro valor falha no schema).
- `name` e `path` são **só o nome do arquivo com extensão** (sem pasta); `ItemName` no visual deve ser idêntico a `name`. Omitir a extensão muda o tipo do arquivo e quebra a renderização.
- O nome de exibição original (`'logo-empresa.png'`) vai em `image.image.name` quando a imagem é fundo de página ou de área de plotagem.

### 12.3 Formatação do visual de imagem

Duas camadas se sobrepõem: `objects.image` (área da imagem — `strokeShow`/`strokeColor`/`strokeWidth`, `backgroundEnabled`/`backgroundColor`, `cornerRadius`, `fit`: `Fit`/`Stretch`/`Fill`/`Normal`, `transparency`, `altText`, efeitos) e os VCOs (`border`, `background` do contêiner). Antes de setar uma propriedade, ache o objeto dono com `powerbi-report-author formatting search image <propriedade>`.

### 12.4 Imagem de fundo da área de plotagem — `plotArea.image`

Não é um visual de imagem: é um fundo atrás dos dados de um gráfico que expõe `plotArea` (confirme com `formatting search <tipo> plotArea`). Mesma estrutura aninhada `image.image` das páginas; a imagem precisa estar registrada.

```json
{
  "plotArea": [
    {
      "properties": {
        "transparency": { "expr": { "Literal": { "Value": "0D" } } },
        "image": {
          "image": {
            "name": { "expr": { "Literal": { "Value": "'fundo-pagina.png'" } } },
            "url": {
              "expr": {
                "ResourcePackageItem": {
                  "PackageName": "RegisteredResources",
                  "PackageType": 1,
                  "ItemName": "fundo-pagina17123456789012345.png"
                }
              }
            },
            "scaling": { "expr": { "Literal": { "Value": "'Fit'" } } }
          }
        }
      }
    }
  ]
}
```

---

## 13. Slicers

### 13.1 Três tipos

| Tipo | `visualType` | Papéis | Observações |
|------|--------------|--------|-------------|
| Clássico | `slicer` | `Values` (1 coluna ou hierarquia) | único com `objects.data.mode` |
| Lista moderna | `listSlicer` | `Values` (1 coluna/hierarquia) + `Tooltips` (medidas/agregações) | padrão para "slicer de lista"; sem `data.mode` |
| Botões/tiles | `advancedSlicerVisual` | `Values` (1 coluna) + `Label` (1 medida, opcional) + `Tooltips` (agregações) | ≤ 10 valores; sem `data.mode` |

`data.mode` do `slicer` (enum do CLI): `Dropdown`, `Basic` (lista), `Single`, `Between`, `Before`, `After`, `Relative`, `RelativeTime`, `RelativeDatePicker`, `VerticalList`, `HorizontalList`. `Between`/`Before`/`After` exigem coluna de data ou numérica renderizável; `Relative` usa `data.relativeRange` (`Last`/`Next`/`This`), `relativePeriod` (`Days`, `Weeks`, `Calendar Weeks`, `Months`, `Calendar Months`, `Years`, `Calendar Years`) e `relativeDuration`. Só `slicer` (Basic/Dropdown) e `listSlicer` aceitam hierarquias (com `expansionStates` quando expandidos).

### 13.2 Template do slicer clássico (dropdown)

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.11.0/schema.json",
  "name": "9c8b7a6f5e4d3c2b1a00",
  "position": { "x": 24, "y": 72, "z": 1000, "height": 80, "width": 160, "tabOrder": 1000 },
  "visual": {
    "visualType": "slicer",
    "syncGroup": {
      "groupName": "SyncAno",
      "fieldChanges": true,
      "filterChanges": true
    },
    "query": {
      "queryState": {
        "Values": {
          "projections": [
            {
              "field": {
                "Column": {
                  "Expression": { "SourceRef": { "Entity": "dCalendario" } },
                  "Property": "Ano"
                }
              },
              "queryRef": "dCalendario.Ano",
              "nativeQueryRef": "Ano"
            }
          ]
        }
      }
    },
    "objects": {
      "data": [
        { "properties": { "mode": { "expr": { "Literal": { "Value": "'Dropdown'" } } } } }
      ],
      "header": [
        {
          "properties": {
            "show": { "expr": { "Literal": { "Value": "true" } } },
            "text": { "expr": { "Literal": { "Value": "'Ano'" } } }
          }
        }
      ]
    },
    "visualContainerObjects": {
      "padding": [
        {
          "properties": {
            "top": { "expr": { "Literal": { "Value": "8D" } } },
            "bottom": { "expr": { "Literal": { "Value": "8D" } } },
            "left": { "expr": { "Literal": { "Value": "8D" } } },
            "right": { "expr": { "Literal": { "Value": "8D" } } }
          }
        }
      ]
    }
  }
}
```

- **Altura:** dropdown/Between lado a lado = `60 + padding superior + inferior`, arredondado para cima ao múltiplo de 8 (`8/8` → 80; `0/0` → 64). Lista inline (`Basic`, `Single`, `listSlicer`) = `paddings + cabeçalho (~32) + caixa de busca (~32, se houver) + itens × ~24 + 8`; o Power BI **não** cresce o contêiner e esconde a última linha parcial. Ao trocar `Dropdown` por `Basic`, recalcule a altura. O `validate` avisa com `PBIR_SLICER_HEIGHT_BELOW_FLOOR`.
- **`padding` sempre declarado** — assim que o slicer tem qualquer VCO, a herança de `padding` do tema some e o conteúdo cola na borda (seção 10.1).
- `header.text` não cascateia do tema — defina por visual quando o nome do campo não for legível.

### 13.3 Regras por tipo

- **`listSlicer`:** só `Values` e `Tooltips` em `queryState`; `Values` aceita `Column`/`HierarchyLevel`, `Tooltips` aceita `Measure`/`Aggregation`.
- **`advancedSlicerVisual`:** `Values` com **um** campo `Column`; `Label` com **uma** `Measure`/`Aggregation` (se o realce não produzir rótulo para um item, o item fica desabilitado); `Tooltips` com várias agregações. Estados de formatação por `id`: `default`, `hover`, `press`, `selected`, `mixed` (seção 7.4). `behavior.disabledItemsOrder`: `inPlace`/`moveToEnd`.
- **Dica de ferramenta:** colocar campos em `Tooltips` é necessário mas **não suficiente** — o painel fica desligado por padrão. Defina também o VCO `visualTooltip.show = true`:

```json
{
  "visualTooltip": [
    { "properties": { "show": { "expr": { "Literal": { "Value": "true" } } } } }
  ]
}
```

### 13.4 Seleção e sincronização

- **Seleção pré-definida** fica em `objects.general.filter` do slicer (`filter.Version: 2`, `From`, `Where` com `In`, mais `Annotations.filterExpressionMetadata` gravado pelo Desktop). Omita para o estado "Tudo". Nunca copie a seleção para o `filterConfig` de outros visuais.
- **Seleção invertida** ("tudo exceto"): `Where` com `Not` em volta do `In` **e** `objects.data[0].properties.isInvertedSelectionMode = true` (existe em `slicer`, `listSlicer` e `advancedSlicerVisual`), para que os próximos cliques subtraiam do estado "tudo selecionado".
- **`syncGroup`** (irmão de `visualType` dentro de `visual`; só slicers): `groupName` (obrigatório; mesmo nome em todas as páginas), `fieldChanges` e `filterChanges` (normalmente `true`). Todos os slicers do grupo devem ter o **mesmo `visualType` e a mesma coluna**. Os schemas públicos do `visualContainer` não listam `syncGroup`, mas o `visualConfiguration` (schema embutido usado pelo Desktop) inclui — o Desktop lê e grava corretamente.

Descoberta de propriedades: `powerbi-report-author formatting list-objects slicer` (objetos `data`, `date`, `dateRange`, `header`, `items`, `searchBox`, `selection`, `slider`, …), `describe-object slicer data`, `formatting search slicer "font|text|padding"`.

---

## 14. IDs — formato e geração

| Elemento | Formato | Escopo de unicidade |
|----------|---------|---------------------|
| `name` do visual | 20 hex minúsculos (`f4214b297bb2c1e49dfe`) | dentro da página |
| `name` da página | moderno: 20 hex; tradicional: `ReportSection` + 24 hex (`ReportSection0a1b2c3d4e5f6a7b8c9d0e1f`); a primeira página pode ser só `ReportSection` | relatório |
| `name` do filtro | `Filter` + 24 hex (`Filter1a2b3c4d5e6f7a8b9c0d1e2f`) | **relatório inteiro** (todos os níveis) |
| `name` do bookmark | `Bookmark` + hex | relatório |

Node.js:

```javascript
const crypto = require('crypto');
const visualId = crypto.randomBytes(10).toString('hex');                   // 20 hex
const pageId   = 'ReportSection' + crypto.randomBytes(12).toString('hex'); // ReportSection + 24 hex
const filterId = 'Filter' + crypto.randomBytes(12).toString('hex');        // Filter + 24 hex
```

PowerShell:

```powershell
$visualId = [guid]::NewGuid().ToString('N').Substring(0, 20)
$pageId   = 'ReportSection' + [guid]::NewGuid().ToString('N').Substring(0, 24)
$filterId = 'Filter' + [guid]::NewGuid().ToString('N').Substring(0, 24)
```

Versões de conteúdo constantes (não confundir com `$schema`): `version.json` → `"2.0.0"`; `definition.pbir` → `"4.0"`. O nome da pasta do visual e da página deve ser igual ao `name` interno.

---

## 15. Catálogo de `visualType`

**Regra: nunca crie tipos legados.** `powerbi-report-author validate` emite `PBIR_VISUAL_TYPE_DEPRECATED` (código documentado para `multiRowCard`, `map`, `filledMap`; a regra vale para os seis tipos legados abaixo).

**O catálogo do CLI é a fonte de verdade para nomes** — `powerbi-report-author catalog list` devolve todo `visualType` válido e `catalog describe <tipo>` devolve papéis (wells) e objetos de formatação. Lista completa do CLI 0.1.4: `accessibleTable`, `actionButton`, `advancedSlicerVisual`, `aiNarratives`, `animatedNumber`, `areaChart`, `azureMap`, `barChart`, `basicShape`, `bookmarkNavigator`, `card`, `cardVisual`, `clusteredBarChart`, `clusteredColumnChart`, `columnChart`, `dataQueryVisual`, `decompositionTreeVisual`, `donutChart`, `filledMap`, `filterSlicer`, `funnel`, `gauge`, `heatMap`, `hundredPercentStackedAreaChart`, `hundredPercentStackedBarChart`, `hundredPercentStackedColumnChart`, `image`, `keyDriversVisual`, `kpi`, `lineChart`, `lineClusteredColumnComboChart`, `lineStackedColumnComboChart`, `listSlicer`, `map`, `matrix`, `multiRowCard`, `pageNavigator`, `pieChart`, `pivotTable`, `pythonVisual`, `qnaVisual`, `rdlVisual`, `realTimeLineChart`, `ribbonChart`, `scatterChart`, `scorecard`, `scriptVisual`, `shape`, `shapeMap`, `slicer`, `stackedAreaChart`, `table`, `tableEx`, `textSlicer`, `textbox`, `treemap`, `waterfallChart`.

**`stackedColumnChart` e `stackedBarChart` NÃO existem.** Empilhado = `columnChart` / `barChart`; agrupado = `clusteredColumnChart` / `clusteredBarChart`; 100 % empilhado = `hundredPercentStackedColumnChart` / `hundredPercentStackedBarChart` / `hundredPercentStackedAreaChart`; área = `areaChart` / `stackedAreaChart`; combo = `lineClusteredColumnComboChart` / `lineStackedColumnComboChart`.

| visualType | Status | Observações |
|------------|--------|-------------|
| `cardVisual` | moderno | substitui `card` e `multiRowCard` (multivalor = 2+ projeções em `Data`) |
| `tableEx` | moderno | substitui `table` |
| `pivotTable` | moderno | substitui `matrix` |
| `azureMap` | moderno | substitui `map`/`filledMap`. Se o Azure Maps não renderizar (política do tenant/região), use `tableEx` com formatação condicional ou `clusteredBarChart` por região; `shapeMap` é um visual de formas customizadas, não um substituto geral |
| `listSlicer` / `advancedSlicerVisual` / `textSlicer` | moderno | `listSlicer` = lista moderna (**não** `filterSlicer`, que é outro visual); `advancedSlicerVisual` = botões/tiles; `textSlicer` = busca por texto livre; o `slicer` clássico continua válido via `data.mode` |
| `aiNarratives` | moderno | Narrativa inteligente — confira a mecânica de consulta/formatação para a versão do relatório; senão prefira um `textbox` ligado a uma medida narrativa |
| `decompositionTreeVisual`, `keyDriversVisual` | moderno | árvore de decomposição; influenciadores-chave |
| `animatedNumber`, `heatMap`, `realTimeLineChart`, `accessibleTable`, `dataQueryVisual`, `scorecard` | atual (especializado) | existem no catálogo; use só quando o cenário pedir e confirme papéis com `catalog describe <tipo>` |
| `card`, `multiRowCard`, `table`, `matrix` | **LEGADO — nunca criar** | só leia/interprete quando encontrar em relatórios existentes |
| `map`, `filledMap` | **LEGADO — nunca criar** | Bing Maps; use `azureMap` (o CLI marca com `alternative: azureMap`) |
| `qnaVisual` | **não suportado em autoria PBIR** | o CLI marca como não suportado — não crie |
| `columnChart`, `barChart` (empilhados), `clusteredColumnChart`, `clusteredBarChart`, `hundredPercentStacked*`, `lineChart`, `areaChart`, `stackedAreaChart`, combos, `waterfallChart`, `ribbonChart`, `scatterChart`, `treemap`, `pieChart`, `donutChart`, `funnel`, `gauge`, `kpi` | atual | `scatterChart` tem papel de eixo de reprodução (animação temporal); `waterfallChart` tem cores de sentimento `increase`/`decrease`/`total` |
| `textbox`, `shape`, `basicShape`, `image`, `actionButton`, `pageNavigator`, `bookmarkNavigator`, `slicer`, `filterSlicer` | atual | `shape` é a forma moderna (`basicShape` é a antiga — prefira `shape`); `pythonVisual`, `scriptVisual`, `rdlVisual` existem mas estão fora do escopo desta referência |

**Lacunas nativas** (não tente instanciar — não existem como tipos nativos): histograma (agrupe os dados em faixas e use gráfico de colunas), box plot (só visual customizado), Sankey completo (use `decompositionTreeVisual` ou visual customizado), dumbbell/tornado/slope (simule com variantes de barra ou `lineChart` com eixo categórico de 2 períodos), hachuras estilo IBCS (precisam de preenchimento com padrão via tema ou visual customizado).

---

## 16. Modelo semântico (`.pbism`, `diagramLayout.json`)

### 16.1 definition.pbism

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/semanticModel/definitionProperties/1.0.0/schema.json",
  "version": "4.2",
  "settings": {}
}
```

### 16.2 diagramLayout.json

```json
{
  "version": "1.1.0",
  "diagrams": [
    {
      "ordinal": 0,
      "scrollPosition": { "x": -200, "y": 100 },
      "nodes": [
        {
          "location": { "x": 50, "y": 100 },
          "nodeIndex": "fVendas",
          "size": { "height": 300, "width": 250 },
          "zIndex": 0
        }
      ]
    }
  ]
}
```

---

## 17. TMDL resumido

A referência completa de TMDL (sintaxe, regras de segurança, boas práticas) está em `references/tmdl.md`, que aponta para a skill `tmdl`. Aqui fica só o essencial para ler um modelo ao escrever um relatório.

> Os `lineageTag` nos exemplos abaixo ilustram arquivos **já salvos pelo Desktop**. Ao criar objeto novo, omita `lineageTag` (o Desktop gera no primeiro save); preserve os existentes.

### 17.1 database.tmdl

```tmdl
database
	compatibilityLevel: 1600
```

> Copie o valor do `database.tmdl` gerado pelo Desktop (projetos atuais usam `1600` ou `1606`); use `1702` só quando o modelo usa funções DAX definidas pelo usuário (UDFs) ou objetos de calendário.

### 17.2 model.tmdl

```tmdl
model Model
	culture: pt-BR
	defaultPowerBIDataSourceVersion: powerBI_V3
	sourceQueryCulture: pt-BR
	dataAccessOptions
		legacyRedirects
		returnErrorValuesAsNull

	annotation __PBI_TimeIntelligenceEnabled = 0
	annotation PBI_QueryOrder = ["fVendas","fMetas","dCliente","dProduto","dVendedor","dCalendario"]
	annotation PBI_ProTooling = ["MCP-PBIModeling","DevMode"]

	ref table fVendas
	ref table dProduto
	ref table dCalendario
	ref table Medidas

	ref cultureInfo pt-BR
```

### 17.3 Tabela com colunas e partição

```tmdl
/// Dimensão de produtos
table dProduto
	lineageTag: a1b2c3d4-e5f6-7890-abcd-ef1234567890

	/// Identificador único do produto
	column ProdutoID
		dataType: int64
		lineageTag: 11111111-2222-3333-4444-555555555555
		summarizeBy: none
		sourceColumn: ProdutoID

		annotation SummarizationSetBy = Automatic

	column Produto
		dataType: string
		lineageTag: aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee
		summarizeBy: none
		sourceColumn: Produto

		annotation SummarizationSetBy = Automatic

	column Categoria
		dataType: string
		lineageTag: bbbbbbbb-cccc-dddd-eeee-ffffffffffff
		summarizeBy: none
		sourceColumn: Categoria

		annotation SummarizationSetBy = Automatic

	column PrecoLista
		dataType: double
		lineageTag: 12345678-abcd-ef01-2345-678901234567
		summarizeBy: sum
		sourceColumn: PrecoLista

		annotation SummarizationSetBy = Automatic
		annotation PBI_FormatHint = {"isGeneralNumber":true}

	partition dProduto = m
		mode: import
		source =
			let
			    Fonte = Sql.Database("servidor.database.windows.net", "VendasDB"),
			    dbo_Produto = Fonte{[Schema="dbo",Item="Produto"]}[Data]
			in
			    dbo_Produto

		annotation PBI_ResultType = Table
```

Antes de referenciar um campo em `visual.json`, leia o `.tmdl` da tabela para confirmar o nome exato da coluna (é o `column`, não o `sourceColumn`) e, em imagens, o `dataCategory: ImageUrl`.

### 17.4 Tabela de medidas

```tmdl
table Medidas
	lineageTag: 99999999-8888-7777-6666-555555555555

	measure 'Total Vendas' = SUM(fVendas[Valor])
		formatString: "#,0.00"
		displayFolder: Vendas
		lineageTag: aaaa1111-bbbb-2222-cccc-3333dddd4444

	measure 'Margem %' = DIVIDE([Total Vendas] - [Total Custo], [Total Vendas], 0)
		formatString: "0.00%;-0.00%;0.00%"
		displayFolder: Rentabilidade
		lineageTag: eeee5555-ffff-6666-0000-111122223333

	measure 'Vendas YTD' = TOTALYTD([Total Vendas], dCalendario[Data])
		formatString: "R$"\ #,0.00;-"R$"\ #,0.00;"R$"\ #,0.00
		displayFolder: Inteligência Temporal
		lineageTag: 44445555-6666-7777-8888-999900001111

		annotation PBI_FormatHint = {"currencyCulture":"pt-BR"}
```

O nome da medida com espaços (`'Total Vendas'`) vira `"Property": "Total Vendas"` e `"queryRef": "Medidas.Total Vendas"` no PBIR.

### 17.5 relationships.tmdl

```tmdl
relationship 12345678-abcd-ef01-2345-678901234567
	fromColumn: fVendas.ProdutoID
	toColumn: dProduto.ProdutoID

relationship 87654321-dcba-10fe-5432-109876543210
	fromColumn: fVendas.DataKey
	toColumn: dCalendario.DataKey
```

Relacionamentos são muitos-para-um por padrão (`from` = lado muitos, `to` = lado um).

### 17.6 cultures (metadados linguísticos)

```tmdl
cultureInfo pt-BR

	linguisticMetadata =
		{
		  "Version": "2.0.0",
		  "Language": "pt-BR"
		}
```

---

## 18. URLs de `$schema`

Todo arquivo JSON PBIR declara seu schema.

> **Nota de snapshot:** os sufixos de versão abaixo são exemplos, NÃO valores obrigatórios — o Power BI Desktop os incrementa a cada release. Preserve sempre o `$schema` do arquivo real que você está editando; ao criar um arquivo novo, copie o `$schema` de um irmão do mesmo tipo. Nem toda versão gravada pelo Desktop está publicada na URL pública (em setembro de 2026, `visualContainer/2.9.0` responde e `2.10.0`/`2.11.0` retornam 404); se `powerbi-report-author validate` não conseguir baixar um schema, use `validate --no-schema` para as demais verificações.

| Arquivo | URL do schema |
|---------|---------------|
| .pbip | `https://developer.microsoft.com/json-schemas/fabric/pbip/pbipProperties/1.0.0/schema.json` |
| definition.pbir | `https://developer.microsoft.com/json-schemas/fabric/item/report/definitionProperties/2.0.0/schema.json` |
| definition.pbism | `https://developer.microsoft.com/json-schemas/fabric/item/semanticModel/definitionProperties/1.0.0/schema.json` |
| version.json | `https://developer.microsoft.com/json-schemas/fabric/item/report/definition/versionMetadata/1.0.0/schema.json` |
| report.json | `https://developer.microsoft.com/json-schemas/fabric/item/report/definition/report/3.3.0/schema.json` |
| pages.json | `https://developer.microsoft.com/json-schemas/fabric/item/report/definition/pagesMetadata/1.1.0/schema.json` |
| page.json | `https://developer.microsoft.com/json-schemas/fabric/item/report/definition/page/2.1.0/schema.json` |
| visual.json | `https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.11.0/schema.json` |
| bookmarks.json | `https://developer.microsoft.com/json-schemas/fabric/item/report/definition/bookmarksMetadata/1.0.0/schema.json` |
| bookmark.json | `https://developer.microsoft.com/json-schemas/fabric/item/report/definition/bookmark/2.0.0/schema.json` |
| .platform | `https://developer.microsoft.com/json-schemas/fabric/gitIntegration/platformProperties/2.0.0/schema.json` |

Schemas auxiliares referenciados pelos acima (úteis para consultar enums): `filterConfiguration/1.3.0/schema-embedded.json`, `semanticQuery/1.4.0/schema.json`, `formattingObjectDefinitions/1.5.0/schema.json`, `visualConfiguration/2.3.0/schema-embedded.json` — todos sob `https://developer.microsoft.com/json-schemas/fabric/item/report/definition/`.

---

## 19. CLI `powerbi-report-author` — comandos usados nesta referência

| Comando | Para quê |
|---------|----------|
| `catalog list` / `catalog describe <tipo> --pretty` | tipos válidos e deprecados; papéis (wells), `requiredRoles`, `maxPerRole`, objetos de formatação |
| `formatting list-objects <tipo>` | objetos de `visual.objects` e VCOs compartilhados; anota os que exigem seletor `id` |
| `formatting describe-object <tipo> <objeto> --pretty` | todas as propriedades de um objeto, com tipo e enums; `_selectorHint` quando exige `id` |
| `formatting describe-property <tipo> <objeto> <propriedade>` | uma propriedade só |
| `formatting search <tipo> "<regex>"` | acha em que objeto mora uma propriedade |
| `formatting list-vcos` / `formatting effective-properties <tipo>` | VCOs compartilhados / lista achatada objetos + VCOs |
| `expr encode --kind <bool\|number\|integer\|string\|color\|themeColor> <valor> [--percent p]` | gera a codificação PBIR (`expr`, `solid.color`) |
| `expr decode '<json>'` | lê um valor codificado |
| `theme encode --kind <bool\|number\|integer\|string\|color> <valor>` | codificação para JSON de tema |
| `theme shade-color <hex> <p>` (negativo: `-- -0.4`) | aplica o algoritmo `shadeColor` |
| `validate <caminho.Report> [--no-schema] [--format text]` | diagnósticos estruturados (`PBIR_FILTER_ENTITY_IN_WHERE`, `PBIR_FILTER_NAME_DUPLICATE_*`, `PBIR_VISUAL_TYPE_DEPRECATED`, `PBIR_SLICER_HEIGHT_BELOW_FLOOR`, …) |
| `preview-pages` / `preview-visuals [--with-derived]` / `preview-filters` / `preview-themes <caminho.Report>` | inventário do relatório antes de editar |
| `doctor` | checagem do ambiente (Node, provedor de metadados, acesso aos schemas) |

Ciclo obrigatório antes de dar o trabalho por concluído: editar → `powerbi-report-author validate <caminho.Report>` → recarregar no Desktop → `powerbi-desktop screenshot <pageId>` e conferir o resultado.
