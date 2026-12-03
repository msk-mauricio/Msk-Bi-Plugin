# Contrato do JSON de entrada (`scripts/gerar-docx.js`)

Um único arquivo JSON descreve o documento inteiro. Exemplo funcional completo em
[`dados-exemplo.json`](dados-exemplo.json) (modelo fictício `VendasExemplo`, sem bloco `marca` — sai com a identidade MSK Code).

```
node <skill>/scripts/gerar-docx.js dados.json [saida.docx]
```

Regras gerais:

- **Toda seção é opcional.** Seções ausentes são omitidas e a numeração dos H1 se reajusta sozinha.
- Toda tabela aceita `cabecalhos` (array de strings) e `linhas` (array de arrays, na ordem das
  colunas). Se `cabecalhos` for omitido, usa-se o padrão do template.
- `larguras` (array de inteiros DXA que **soma 9840**) sobrescreve a largura padrão daquela tabela.
- Todo texto é pt-BR e vai para o documento sem transformação.
- O bloco `marca` é opcional e só muda a identidade visual (cores, fontes, logo) — nunca a estrutura.

## Estrutura

```jsonc
{
  "modelo": {
    "nome": "VendasExemplo",               // capa, header e nome do arquivo
    "versao": "1.0",
    "data": "3 de Setembro de 2026",      // texto livre, já formatado
    "autor": "Equipe de Dados"            // opcional, vai para as propriedades do .docx
  },

  // Identidade visual — opcional. Ausente = identidade MSK Code (padrão).
  "marca": {
    "empresa": "Empresa Exemplo",           // propriedades do .docx (Autor) se modelo.autor faltar
    "corPrimaria": "#0B3954",             // H1, cabeçalho das tabelas, borda do header, título da capa
    "corSecundaria": "#087E8B",           // H2, subtítulo da capa
    "corDestaque": "#E3F2FD",             // linhas alternadas das tabelas (use um tom claro)
    "fonteTitulo": "Segoe UI",            // título da capa
    "fonteCorpo": "Segoe UI",             // corpo, títulos e tabelas
    "fonteRodape": "Segoe UI",            // header e footer
    "logoPath": "logos/cliente.png"        // PNG/JPG; relativo ao diretório deste JSON
  },

  "visaoGeral": {
    "intro": "Parágrafo de abertura.",
    "cabecalhos": ["Propriedade", "Valor"],
    "linhas": [["Nome do Modelo", "VendasExemplo"], ["Modo de Armazenamento", "Import"]]
  },

  "arquitetura": {
    "intro": "O modelo segue o padrão Star Schema com as seguintes tabelas:",
    "cabecalhos": ["Tabela", "Tipo", "Descrição"],
    "linhas": [["fVendas", "Fato", "Itens vendidos por pedido, com valores e custos"]]
  },

  // Uma seção H1 por tabela do modelo, na ordem do array.
  "tabelas": [
    {
      "nome": "fVendas",
      "tipo": "Fato",                     // vira "3. Tabela fVendas (Fato)"
      "descricao": "Parágrafo descritivo da tabela.",
      "colunas": {                        // opcional (a tabela Medidas, por exemplo, não tem)
        "cabecalhos": ["Coluna", "Tipo", "Sumarizar", "Descrição"],
        "linhas": [["IdPedido", "string", "none", "Número do pedido."]],
        "larguras": [2600, 1200, 1500, 4540]   // opcional
      },
      "fonteDados": {
        "titulo": "Fonte de Dados (Power Query)",  // ou "Fonte de Dados"
        "texto": "Origem: Excel — tbVendas."
      }
    }
  ],

  "relacionamentos": {
    "intro": "O modelo possui 6 relacionamentos…",
    "cabecalhos": ["Origem (N)", "Destino (1)", "Cardinalidade", "Filtragem", "Ativo"],
    "linhas": [["fVendas[DataVenda]", "dCalendario[Data]", "Muitos-para-Um", "Única", "Sim"]],
    "observacoes": ["Parágrafo 1.", "Parágrafo 2."]   // string ou array → subseção N.1
  },

  "medidas": {
    "intro": "Todas as medidas estão centralizadas na tabela Medidas.",
    "cabecalhos": ["Medida", "Expressão DAX", "Formato", "Descrição"],
    "linhas": [["Receita Líquida", "SUMX(fVendas, fVendas[ValorBruto] - fVendas[Desconto])", "R$ #,##0.00", "Valor bruto menos descontos."]]
  },

  "padroesDax":   { "intro": "…", "cabecalhos": ["Padrão", "Medidas que Utilizam", "Descrição"], "linhas": [] },
  "nomenclatura": { "intro": "…", "cabecalhos": ["Elemento", "Convenção", "Exemplos"],           "linhas": [] },

  "fontesDados": {
    "intro": "Todas as tabelas têm origem em um único arquivo Excel:",
    "cabecalhos": ["Tabela", "Fonte", "Sheet/Tabela", "Observações"],
    "linhas": [["fVendas", "VendasExemplo.xlsx", "tbVendas", "Tipagem de colunas no Power Query"]],
    "caminho": ["C:\Projetos\EmpresaExemplo\dados\\", "VendasExemplo.xlsx"],  // uma entrada por linha impressa
    "nota": "Nota: O caminho é absoluto e específico da máquina local."
  },

  "paginas": {
    "intro": "O relatório possui 3 páginas…",
    "cabecalhos": ["Página", "Nome", "Visuais", "Descrição"],
    "linhas": [["1", "Visão Executiva", "9", "KPIs e evolução mensal"]],
    "visuaisCustomizados": {
      "cabecalhos": ["Visual", "Tipo"],
      "linhas": [["Deneb", "Visual declarativo (Vega-Lite)"]]
    },
    "bookmarks": "O relatório possui 3 bookmarks configurados."
  },

  // Seções livres, acrescentadas no fim com a mesma formatação.
  "secoesExtras": [
    {
      "titulo": "Segurança (RLS)",
      "intro": "Parágrafo opcional.",
      "cabecalhos": ["Role", "Tabela", "Expressão DAX"],
      "linhas": [["Vendedor", "dVendedor", "[Email] = USERPRINCIPALNAME()"]],
      "subsecoes": [
        { "titulo": "Pendências", "texto": "Parágrafo.", "nota": "Nota: validar em runtime." }
      ]
    }
  ]
}
```

## Bloco `marca`

| Campo | Tipo | Padrão | Efeito |
|---|---|---|---|
| `empresa` | string | — | Autor nas propriedades do `.docx` (se `modelo.autor` faltar) e resumo no console |
| `corPrimaria` | `#RRGGBB` | `#367DD9` | H1, cabeçalho das tabelas, borda inferior do header, título da capa |
| `corSecundaria` | `#RRGGBB` | `#3299D9` | H2, subtítulo da capa |
| `corDestaque` | `#RRGGBB` | `#FCEFDC` | linhas alternadas das tabelas |
| `fonteTitulo` | string | `Arial` | título da capa |
| `fonteCorpo` | string | `Arial` | corpo, títulos e tabelas |
| `fonteRodape` | string | `Arial` | header e footer |
| `logoPath` | string | `assets/msk-code-logo.png` da skill (MSK Code) | PNG ou JPG; relativo ao diretório do `dados.json`; se não existir, aviso no console e documento sem logo |

Regras:

- Todo campo é opcional; o que faltar usa o padrão. `"marca": {}` ou bloco ausente = identidade MSK Code (padrão da skill). Use `marca` só para override por cliente que peça a própria marca.
- Cor inválida (menos de 6 dígitos hex, nome de cor) gera aviso e mantém o padrão daquele campo.
- Cinzas de texto e bordas, tamanhos, margens e larguras **não** são parametrizáveis — garantem legibilidade com qualquer cor primária.
- Preencha `marca` só com o que o usuário informou; não invente cores nem logo do cliente.

## Onde buscar cada dado no projeto PBIP

| Campo | Origem |
|---|---|
| `modelo.*` | `<Projeto>.SemanticModel/definition/model.tmdl` e `database.tmdl` |
| `marca.*` | informado pelo usuário (nome da empresa, cores, logo); não inferir do projeto |
| `visaoGeral.linhas` | contagens derivadas dos `.tmdl`: nº de arquivos em `definition/tables/`, blocos `measure` e linhas de `relationships.tmdl` (o `definition.pbism` só tem `version` e `settings` — não traz contagens) |
| `arquitetura` / `tabelas` | `definition/tables/*.tmdl` (prefixo `f`/`d` define Fato/Dimensão) |
| `tabelas[].colunas` | blocos `column` de cada `.tmdl` (`dataType`, `summarizeBy`, `description`) |
| `tabelas[].fonteDados` | bloco `partition` / expressão M da tabela |
| `relacionamentos` | `definition/relationships.tmdl` |
| `medidas` | blocos `measure` (por convenção, na tabela `Medidas`) |
| `nomenclatura` | documento de padrões do projeto, se existir; senão, inferida dos prefixos `f`/`d`, da tabela `Medidas` e do padrão de nomes das colunas |
| `paginas` | `<Projeto>.Report/definition/pages/*/page.json` e `visuals/` |
| `paginas.visuaisCustomizados` | `publicCustomVisuals` em `definition/report.json` (o `definition.pbir` só tem `$schema`, `version` e `datasetReference`) |
