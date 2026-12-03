# Template Specification: Documentação Power BI

Complete visual and structural specification extracted from the reference .docx template. Every measurement, color, font size, and spacing value is exact. Follow these specs precisely when generating the document.

> **Caminho recomendado:** `scripts/gerar-docx.js` já implementa esta spec com a identidade MSK Code por padrão (seção 13). Esta spec existe para auditar a saída e para estender o gerador com novas seções sem quebrar a identidade visual. Antes de escrever geração à mão, leia a seção 14 (armadilhas verificadas).

## Table of Contents

1. [Page Setup](#1-page-setup)
2. [Color Palette](#2-color-palette)
3. [Typography](#3-typography)
4. [Cover Page (Section 1)](#4-cover-page-section-1)
5. [Content Pages (Section 2)](#5-content-pages-section-2)
6. [Headers & Footers](#6-headers--footers)
7. [Table of Contents](#7-table-of-contents)
8. [Tables](#8-tables)
9. [Notes & Blockquotes](#9-notes--blockquotes)
10. [Lists](#10-lists)
11. [Section Catalog](#11-section-catalog)
12. [Logo Asset](#12-logo-asset)
13. [Gerador orientado a dados (gerar-docx.js)](#13-gerador-orientado-a-dados-gerar-docxjs)
14. [Armadilhas verificadas em produção](#14-armadilhas-verificadas-em-produção)
15. [Validação da saída](#15-validação-da-saída)

---

## 1. Page Setup

| Property | Value | Notes |
|----------|-------|-------|
| Page Size | 12240 × 15840 DXA | US Letter (8.5" × 11") |
| Top Margin | 1100 DXA | ~0.76" |
| Bottom Margin | 1100 DXA | ~0.76" |
| Left Margin | 1200 DXA | ~0.83" |
| Right Margin | 1200 DXA | ~0.83" |
| Header Distance | 708 DXA | ~0.49" |
| Footer Distance | 708 DXA | ~0.49" |
| Gutter | 0 DXA | No gutter |
| Content Width | 9840 DXA | 12240 - 1200 - 1200 |
| Orientation | Portrait | Default |

```javascript
page: {
  size: { width: 12240, height: 15840 },
  margin: { top: 1100, right: 1200, bottom: 1100, left: 1200, header: 708, footer: 708, gutter: 0 }
}
```

---

## 2. Color Palette

> **Branding ativa neste projeto: MSK Code.** Paleta e logo substituídos a partir de `assets/msk-code-logo.png` e `assets/paleta_cores Fonte League Spartan.jpg`, fornecidos pelo usuário. Fonte de marca: League Spartan.

### Primary Colors

| Name | Hex | Usage |
|------|-----|-------|
| Primary Blue | #367DD9 | H1 headings, table header background, header border |
| Secondary Blue | #3299D9 | H2 headings, cover subtitle |
| Light Accent (Orange tint) | #FCEFDC | Table alternating row fill (light tint of #F2A516) |
| Dark Text | #212121 | Body text, table data text |
| Gray Text | #616161 | Cover meta text, notes, header/footer text |
| White | #FFFFFF | Table header text |
| Light Gray | #D9D9D9 | Footer top border |
| Accent Orange | #F2A516 | Optional highlight accent (e.g. callouts, chart accents) |
| Accent Orange (Dark) | #D97A07 | Optional highlight accent, darker variant |

### Color Application Map

```
Cover Title:        #367DD9 (bold, 28pt)
Cover Subtitle:     #3299D9 (bold, 15pt)
Cover Meta:         #616161 (italic/regular, 13pt/9pt)
H1 Headings:        #367DD9 (bold, 14pt)
H2 Headings:        #3299D9 (bold, 12pt)
Body Text:          #212121 (regular, 9pt)
Table Header BG:    #367DD9
Table Header Text:  #FFFFFF (bold, 9pt)
Table Data Text:    #212121 (regular, 9pt)
Table Alt Row BG:   #FCEFDC
Table Normal Row:   no fill (white)
Notes:              #616161 (italic, 9pt)
Header Text:        #616161 (italic, 8pt)
Footer Text:        #616161 (regular, 8pt)
Header/Footer Border: #D9D9D9
Hyperlinks:         #367DD9
```

---

## 3. Typography

### Font Family

| Element | Font | Fallback |
|---------|------|----------|
| Default (body) | Arial | System default |
| Headings H1 | Theme Major (Calibri Light) | Arial |
| All other text | Theme Minor (Calibri) | Arial |

In docx-js, use `"Arial"` for all elements for maximum compatibility.

### Font Sizes (in half-points for docx-js `sz` property)

| Element | Points | Half-points (sz) |
|---------|--------|-------------------|
| Cover Title ("DOCUMENTAÇÃO COMPLETA") | 28pt | 56 |
| Cover Subtitle ("Modelo Semântico Power BI") | 15pt | 30 |
| Cover Model Name | 13pt | 26 |
| Cover Version | 11pt (default) | 22 |
| Cover Footer Note | 9pt | 18 |
| Heading 1 | 14pt | 28 |
| Heading 2 | 12pt | 24 |
| Body / Table Data | 9pt | 18 |
| Header Text | 8pt | 16 |
| Footer Text | 8pt | 16 |
| Notes (Nota:) | 9pt | 18 |

### Default Document Font

```javascript
styles: {
  default: {
    document: {
      run: { font: "Arial", size: 22 } // 11pt default
    }
  }
}
```

---

## 4. Cover Page (Section 1)

The cover page is the first section with its own header (centered logo, larger) and no footer. Section break separates it from the content.

### Cover Layout

All content is center-aligned with vertical spacing creating visual hierarchy:

```
[Logo in header - centered, 787400 × 459077 EMU]

                    [vertical space]

          DOCUMENTAÇÃO COMPLETA              <- 28pt, bold, #367DD9, center
            spacing: after 200 DXA

         Modelo Semântico Power BI           <- 15pt, bold, #3299D9, center
            spacing: after 100 DXA

            {Model Name Here}               <- 13pt, italic, #616161, center
            spacing: after 400 DXA

      Versão X.X  |  DD de Mês de AAAA      <- 11pt, regular, #616161, center
            spacing: after 60 DXA

   Gerado automaticamente a partir dos       <- 9pt, italic, #616161, center
       arquivos PBIR/TMDL
```

### Cover Page Section Properties

```javascript
// Section 1: Cover page
{
  properties: {
    page: { size: { width: 12240, height: 15840 }, margin: { ... } },
    // Header reference: header1 (centered large logo)
  },
  children: [
    // Empty paragraphs for vertical spacing before content
    // ... cover content paragraphs ...
  ]
}
```

### Vertical Spacers (correção — capa comprimida)

A altura de um parágrafo vazio vem da **marca de parágrafo** (`run` do `Paragraph`), não de um `TextRun` de texto vazio. Usar `TextRun({ text: "", size })` como espaçador faz a capa sair ~43 pt comprimida para cima.

```javascript
// ✅ ocupa a altura de uma linha de 22 pt
new Paragraph({ spacing: { after: 200 }, alignment: AlignmentType.CENTER, run: { size: 44, font: "Arial" } })

// ❌ ocupa a altura padrão — a capa sai comprimida
new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: "", size: 44 })] })
```

Distribuição usada por `scripts/gerar-docx.js` (cada bloco de espaçadores herda o corpo do texto seguinte):

| # | Parágrafos | `spacing.after` | `size` da marca | Conteúdo |
|---|---|---|---|---|
| 1 | 6 vazios | 60 | corpo | — |
| 2 | 3 vazios | 200 | 44 | — |
| 3 | 1 | 200 | 56 | `DOCUMENTAÇÃO COMPLETA` |
| 4 | 2 vazios | 100 | 30 | — |
| 5 | 1 | 100 | 30 | `Modelo Semântico Power BI` |
| 6 | 3 vazios | 400 | 26 | — |
| 7 | 1 | 400 | 26 | `{Model Name}` |
| 8 | 2 vazios | 60 | 22 | — |
| 9 | 1 | 60 | 22 | `Versão X.X  \|  DD de Mês de AAAA` |
| 10 | 9 vazios | — | 18 | — |
| 11 | 1 | — | 18 | `Gerado automaticamente a partir dos arquivos PBIR/TMDL` |

### Cover Content docx-js Implementation

```javascript
// Title
new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 200 },
  children: [new TextRun({
    text: "DOCUMENTAÇÃO COMPLETA",
    bold: true,
    color: "367DD9",
    size: 56, // 28pt
    font: "Arial"
  })]
}),

// Subtitle
new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 100 },
  children: [new TextRun({
    text: "Modelo Semântico Power BI",
    bold: true,
    color: "3299D9",
    size: 30, // 15pt
    font: "Arial"
  })]
}),

// Model Name
new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 400 },
  children: [new TextRun({
    text: modelName, // e.g. "Dashboard Estoque"
    italics: true,
    color: "616161",
    size: 26, // 13pt
    font: "Arial"
  })]
}),

// Version & Date
new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 60 },
  children: [new TextRun({
    text: `Versão ${version}  |  ${dateStr}`,
    color: "616161",
    font: "Arial"
  })]
}),

// Auto-generated note
new Paragraph({
  alignment: AlignmentType.CENTER,
  children: [new TextRun({
    text: "Gerado automaticamente a partir dos arquivos PBIR/TMDL",
    italics: true,
    color: "616161",
    size: 18, // 9pt
    font: "Arial"
  })]
})
```

---

## 5. Content Pages (Section 2)

### Heading Styles

> **Correção (títulos azuis de 16 pt):** os títulos **precisam** ser redefinidos em `styles.default.heading1` / `heading2`. Declará-los em `paragraphStyles` com `id: "Heading1"` gera `styleId` duplicado e o Word aplica o built-in (azul padrão do Office, 16 pt) em vez de `#367DD9` / 14 pt. Se o H1 sair num azul diferente/maior que o da marca, é isso.

```javascript
styles: {
  default: {
    document: { run: { font: "Arial", size: 18, color: "212121" } },
    heading1: {
      run: { size: 28, bold: true, color: "367DD9", font: "Arial" },
      paragraph: { spacing: { before: 300, after: 200 }, outlineLevel: 0 }
    },
    heading2: {
      run: { size: 24, bold: true, color: "3299D9", font: "Arial" },
      paragraph: { spacing: { before: 240, after: 160 }, outlineLevel: 1 }
    }
  },
  paragraphStyles: [
    { id: "Normal", name: "Normal", quickFormat: true, run: { font: "Arial", size: 18, color: "212121" } },
    { id: "TOC1", name: "toc 1", basedOn: "Normal", next: "Normal", paragraph: { spacing: { after: 100 } } },
    { id: "TOC2", name: "toc 2", basedOn: "Normal", next: "Normal", paragraph: { spacing: { after: 100 }, indent: { left: 200 } } }
  ]
}
```

### Page Breaks and Numbering

- Cada seção numerada (H1) começa em **página nova** (`pageBreakBefore: true`). Só o H1 `Sumário` não tem quebra — ele abre a seção 2. Sem isso, todas as seções saem emendadas.
- H1 numerados `1.`, `2.`, `3.` … na ordem de geração; H2 numerados com o número do H1 pai (`3.1 Colunas`, `3.2 Fonte de Dados (Power Query)`).
- Seções sem dados são omitidas e a numeração se reajusta — não invente conteúdo para preencher lacunas.

### Body Text

```javascript
// Standard body paragraph
new Paragraph({
  spacing: { after: 100 },
  children: [new TextRun({
    text: "...",
    color: "212121",
    size: 18, // 9pt
    font: "Arial"
  })]
})
```

---

## 6. Headers & Footers

### Header 1 (Cover Page Only)

- Logo: centered horizontally, anchored to margin
- Logo size: 787400 × 459077 EMU (~2.17" × 1.28")
- Position: aligned center, vertical offset -284480 EMU (above paragraph)
- No text, no border

### Header 2 (Content Pages)

- Logo: left-aligned, smaller
- Logo size: 474476 × 276652 EMU (~1.31" × 0.77")
- Position: aligned left, vertical offset -136102 EMU
- Text: right-aligned, italic
- Text content: `"{Model Name}  |  Documentação do Modelo Semântico"`
- Text format: italic, 8pt (sz=16), color #616161
- Bottom border: single line, size 6, color #367DD9, space 4

```javascript
// Content page header paragraph
new Paragraph({
  border: { bottom: { style: BorderStyle.SINGLE, size: 6, space: 4, color: "367DD9" } },
  alignment: AlignmentType.RIGHT,
  children: [
    // Logo as ImageRun (anchor/inline)
    new TextRun({
      text: `${modelName}  |  Documentação do Modelo Semântico`,
      italics: true,
      color: "616161",
      size: 16, // 8pt
      font: "Arial"
    })
  ]
})
```

### Footer (Content Pages Only)

- Top border: single line, size 1, color #D9D9D9, space 4
- Text: centered
- Content: "Página {PAGE}" with auto page number field
- Text format: regular, 8pt (sz=16), color #616161

```javascript
new Paragraph({
  border: { top: { style: BorderStyle.SINGLE, size: 1, space: 4, color: "D9D9D9" } },
  alignment: AlignmentType.CENTER,
  children: [
    new TextRun({ text: "Página ", color: "616161", size: 16 }),
    new TextRun({ children: [PageNumber.CURRENT], color: "616161", size: 16 })
  ]
})
```

---

## 7. Table of Contents

- Auto-generated from Heading 1 and Heading 2 styles
- TOC 1 style: spacing after 100 DXA
- TOC 2 style: spacing after 100 DXA, indent left 200 DXA
- Tab stop: right-aligned with dot leader at position 9830 DXA
- Preceded by H1 "Sumário"

```javascript
new TableOfContents("Sumário", {
  hyperlink: true,
  headingStyleRange: "1-2"
})
```

> **Correção (sumário vazio):** ative `features: { updateFields: true }` no `Document`. Sem isso o sumário abre vazio, porque os números de página só existem depois que o Word recalcula os campos.

---

## 8. Tables

All tables in the document follow the same visual pattern. This is critical for consistency.

### Table Properties

```javascript
{
  width: { size: 9840, type: WidthType.DXA }, // Full content width
  borders: {
    top: { style: BorderStyle.SINGLE, size: 4, color: "auto" },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: "auto" },
    left: { style: BorderStyle.SINGLE, size: 4, color: "auto" },
    right: { style: BorderStyle.SINGLE, size: 4, color: "auto" },
    insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "auto" },
    insideVertical: { style: BorderStyle.SINGLE, size: 4, color: "auto" }
  },
  // Cell margins are set at table level
  // Left/Right cell margin: 10 DXA (very tight, content relies on cell-level margins)
  columnWidths: [...] // soma obrigatoriamente 9840
}
```

> **Correção (bordas pretas e grossas):** usar só as bordas de tabela (`size 4`, `auto`) deixa a grade preta e pesada. Declare também bordas **por célula**, que se sobrepõem às da tabela: `single`, `size: 1`, cor `#D9D9D9` (cinza claro da paleta) nos 4 lados. É o que `scripts/gerar-docx.js` faz.

### Header Row (First Row)

```javascript
new TableRow({
  tableHeader: true,
  children: columns.map(col =>
    new TableCell({
      width: { size: col.width, type: WidthType.DXA },
      shading: { fill: "367DD9", type: ShadingType.CLEAR },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({
        children: [new TextRun({
          text: col.header,
          bold: true,
          color: "FFFFFF",
          size: 18, // 9pt
          font: "Arial"
        })]
      })]
    })
  )
})
```

### Data Rows (Alternating)

Pattern: Row 1 (after header) = white (no fill), Row 2 = #FCEFDC, Row 3 = white, Row 4 = #FCEFDC, etc.

```javascript
new TableRow({
  children: columns.map((col, ci) =>
    new TableCell({
      width: { size: col.width, type: WidthType.DXA },
      shading: rowIndex % 2 === 1
        ? { fill: "FCEFDC", type: ShadingType.CLEAR }
        : undefined, // no shading = white
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({
        children: [new TextRun({
          text: cellValue,
          color: "212121",
          size: 18, // 9pt
          font: "Arial"
        })]
      })]
    })
  )
})
```

### Standard Table Column Widths

These are the column width patterns used across the document. Adapt proportionally based on actual number of columns, always summing to 9840 DXA.

**2-column tables** (e.g., Visão Geral):
- Property: 4000 DXA, Value: 5840 DXA

**3-column tables** (e.g., Arquitetura):
- Col 1: 2200, Col 2: 1600, Col 3: 6040

**4-column tables** (e.g., Colunas):
- Col 1: 2400, Col 2: 1200, Col 3: 1100, Col 4: 5140

**4-column tables** (e.g., Medidas DAX):
- Col 1: 1600, Col 2: 3500, Col 3: 1200, Col 4: 3540

**4-column tables** (e.g., Fontes de Dados):
- Col 1: 1600, Col 2: 2200, Col 3: 2200, Col 4: 3840

**4-column tables** (e.g., Páginas):
- Col 1: 1000, Col 2: 2000, Col 3: 1200, Col 4: 5640

**2-column tables** (e.g., Visuais Customizados):
- Col 1: 4000, Col 2: 5840

**Larguras adicionais usadas pelo gerador** (seções sem largura definida acima):
- Colunas de tabela, variante com coluna de ordenação: 2600 / 1200 / 1500 / 4540
- Relacionamentos (5 col: Origem (N), Destino (1), Cardinalidade, Filtragem, Ativo): 2600 / 2600 / 1700 / 1500 / 1440
- Padrões DAX (3 col): 2400 / 3200 / 4240
- Convenções de Nomenclatura (3 col): 2200 / 3800 / 3840

Para uma tabela sem largura padrão, distribua 9840 igualmente e jogue o resto na última coluna.

---

## 9. Notes & Blockquotes

### Note Text (e.g., "Nota: O caminho é absoluto...")

```javascript
new Paragraph({
  spacing: { after: 100 },
  children: [new TextRun({
    text: "Nota: ...",
    italics: true,
    color: "616161",
    size: 18, // 9pt
    font: "Arial"
  })]
})
```

### File Path Blockquote

File paths are shown as regular paragraphs with specific formatting. The path text uses the same italic gray style as notes.

---

## 10. Lists

Bullet lists use the following numbering configuration:

```javascript
numbering: {
  config: [{
    reference: "bullets",
    levels: [
      { level: 0, format: LevelFormat.BULLET, text: "●", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
      { level: 1, format: LevelFormat.BULLET, text: "○", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 1440, hanging: 360 } } } },
      { level: 2, format: LevelFormat.BULLET, text: "■", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 2160, hanging: 360 } } } }
    ]
  }]
}
```

---

## 11. Section Catalog

Each section has a specific heading level and content type. Below is the complete catalog:

### H1 Sections (Heading 1)

| # | Title | Content |
|---|-------|---------|
| - | Sumário | Table of Contents |
| 1 | Visão Geral do Modelo | 2-col summary table |
| 2 | Arquitetura do Modelo (Star Schema) | Intro paragraph + 3-col table |
| 3+ | Tabela {name} ({type}) | Description paragraph + H2 subsections |
| N | Relacionamentos | 5-col relationships table + H2 Observações |
| N+1 | Catálogo de Medidas DAX | Intro paragraph + 4-col measures table |
| N+2 | Padrões DAX Utilizados | Intro paragraph + 3-col patterns table |
| N+3 | Convenções de Nomenclatura | Intro paragraph + 3-col conventions table |
| N+4 | Fontes de Dados | Intro paragraph + 4-col sources table + H2 Caminho |
| N+5 | Páginas do Relatório | Intro paragraph + 4-col pages table + H2s |

### H2 Sections (Heading 2)

| Parent | Title | Content |
|--------|-------|---------|
| Table sections | Colunas | 4-col columns table |
| Table sections | Fonte de Dados (Power Query) | Description paragraph |
| Table sections | Fonte de Dados | Description paragraph |
| Relacionamentos | Observações | Bullet list |
| Fontes de Dados | Caminho do Arquivo | Path blockquote + Note |
| Páginas do Relatório | Visuais Customizados | 2-col table |
| Páginas do Relatório | Bookmarks | Description paragraph |

---

## 12. Logo Asset

The MSK Code logo is bundled at `assets/msk-code-logo.png` (transparent background, brand palette in `assets/paleta_cores Fonte League Spartan.jpg`).

| Property | Value |
|----------|-------|
| File | msk-code-logo.png |
| Format | PNG, RGBA (transparent background) |
| Dimensions | 1807 × 1054 pixels (ratio ~1.715) |
| Cover Header Size | 787400 × 459077 EMU (height recalculated to preserve aspect ratio) |
| Content Header Size | 474476 × 276652 EMU (height recalculated to preserve aspect ratio) |

To use in docx-js:

```javascript
const fs = require("fs");
const logoPath = "<skill-path>/assets/msk-code-logo.png";
const logoBuffer = fs.readFileSync(logoPath);

// Cover page header logo
new ImageRun({
  data: logoBuffer,
  transformation: { width: 787400/914400*72, height: 459077/914400*72 },
  // Or use EMU directly in floating/anchor mode
  type: "png"
})
```

Note: For headers, images need to be added as inline or anchor elements in the header XML. The docx-js Header object supports ImageRun children.

No docx-js, `transformation.width/height` são pixels a 9525 EMU/px — divida os EMU acima por 9525 para obter exatamente as mesmas dimensões. Mantenha a **largura** fixa e derive a altura da proporção do arquivo (o gerador lê a proporção do cabeçalho do PNG), para que logos de cliente com outra proporção não saiam distorcidos. Logo ausente → aviso e documento sem logo (headers só com texto e borda).

---

## 13. Gerador orientado a dados (gerar-docx.js)

Caminho **recomendado** para produzir o `.docx`: um único JSON descreve o documento e `scripts/gerar-docx.js` monta capa, sumário, headers, footer, paginação, estilos e todas as tabelas conforme esta spec. Contrato do JSON em `references/dados-schema.md`; exemplo funcional (modelo fictício `VendasExemplo`) em `references/dados-exemplo.json`.

```bash
cd <scratchpad>
npm install docx jszip     # o docx 9.x não traz mais o jszip (usa fflate); o jszip é usado na validação
node <skill>/scripts/gerar-docx.js dados.json "Documentacao_<NomeDoModelo>.docx"
# OK: Documentacao_<Nome>.docx (<KB>) — identidade MSK Code
```

**Identidade padrão do gerador = MSK Code** (os mesmos tokens das seções 2, 3 e 12): primária `#367DD9`, secundária `#3299D9`, linhas alternadas `#FCEFDC`, cinza claro `#D9D9D9`, Arial em tudo (Consolas nos caminhos de arquivo), corpo 9 pt, logo `assets/msk-code-logo.png`.

O bloco opcional `marca` do JSON sobrescreve **só a identidade**, para cliente que peça a própria marca (a estrutura nunca muda):

| Campo | Padrão (MSK Code) | Aplica em |
|---|---|---|
| `empresa` | — | Autor nas propriedades do `.docx` (se `modelo.autor` faltar) |
| `corPrimaria` | `#367DD9` | H1, cabeçalho das tabelas, borda do header, título da capa |
| `corSecundaria` | `#3299D9` | H2, subtítulo da capa |
| `corDestaque` | `#FCEFDC` | linhas alternadas das tabelas (use tom claro — o texto continua `#212121`) |
| `fonteTitulo` | `Arial` | título da capa |
| `fonteCorpo` | `Arial` | corpo, títulos, tabelas, notas |
| `fonteRodape` | `Arial` | header e footer |
| `logoPath` | `assets/msk-code-logo.png` | headers da capa e do miolo (relativo ao diretório do JSON) |

Regras: cores aceitam `#RRGGBB` ou `RRGGBB` (inválida → aviso e mantém o padrão); preencha `marca` só com o que o usuário informou — nunca invente cores ou logo do cliente; cinzas, tamanhos, margens e larguras são fixos de propósito.

Extras do gerador além da spec original: caminhos de arquivo em Consolas 8 pt `#37474F` com `indent.left: 300` (um parágrafo por linha — quebre caminhos longos); `secoesExtras` (ex.: Segurança RLS, Pendências) na mesma formatação; observações de relacionamentos como lista com marcadores (seção 10).

---

## 14. Armadilhas verificadas em produção

Cada item foi observado gerando o documento e comparando o PDF com o da referência. Já estão corrigidos em `scripts/gerar-docx.js` — **não reescreva a geração à mão** sem considerá-los.

| Sintoma | Causa | Correção |
|---|---|---|
| Títulos saem no azul padrão do Office, 16 pt | `paragraphStyles` com `id: "Heading1"` duplica o styleId built-in | definir em `styles.default.heading1` / `heading2` (seção 5) |
| Capa comprimida ~43 pt para cima | espaçadores usando `TextRun({ text: "", size })` | usar `Paragraph({ run: { size } })` (seção 4) |
| Sumário abre vazio | campo TOC nunca recalculado | `features: { updateFields: true }` (seção 7) |
| `python-docx` falha com `style = None`; validadores reclamam | nenhum estilo marcado como padrão | `w:default="1"` no estilo `Normal` (o docx 9.x já emite; o gerador injeta via pós-processamento quando falta) |
| Bordas das tabelas saem pretas e grossas | usar só as bordas de tabela (`size 4`, `auto`) | bordas **por célula**: `size 1`, `#D9D9D9` (seção 8) |
| Todas as seções emendadas numa página | falta de quebra | `pageBreakBefore: true` em todo H1 numerado (seção 5) |
| `Pacote jszip não encontrado` | docx 9.x não depende mais do jszip | `npm install docx jszip` (o gerador cai no `fflate` do docx se o jszip faltar) |

---

## 15. Validação da saída

1. O arquivo abre e tem tamanho não trivial (tipicamente > 20 KB):
   `node -e "console.log(require('fs').statSync('<arquivo>').size)"`
2. A contagem de H1 bate com o conteúdo (Sumário + uma por bloco + uma por tabela + uma por seção extra). O `word/document.xml` costuma vir em uma linha só — conte ocorrências, não linhas. Sem `unzip` (PowerShell puro), use o jszip da pasta de trabalho:

   ```bash
   node -e "require('jszip').loadAsync(require('fs').readFileSync('<arquivo>')).then(z=>z.file('word/document.xml').async('string')).then(x=>console.log((x.match(/w:val=\"Heading1\"/g)||[]).length))"
   ```

   Com `unzip`: `unzip -p <arquivo> word/document.xml | grep -o 'w:val="Heading1"' | wc -l`
3. Abrindo no Word: capa com logo MSK Code centralizado, sumário preenchido, H1 em `#367DD9` (azul padrão do Office maior = styleId duplicado, seção 14), linhas alternadas `#FCEFDC`, cada seção numerada em página nova.
4. Se `marca` foi usado: cores/logo do cliente nos pontos da tabela da seção 13.

Conferência visual objetiva — converter Word → PDF (Windows, Word instalado) e comparar com a spec ou com o documento gerado a partir de `references/dados-exemplo.json`:

```powershell
$word = New-Object -ComObject Word.Application; $word.Visible = $false; $word.DisplayAlerts = 0
$doc = $word.Documents.Open("<caminho.docx>", $false, $true)
$null = $doc.Fields.Update(); $doc.SaveAs([ref]"<caminho.pdf>", [ref]17); $doc.Close(0); $word.Quit()
```

`Fields.Update()` antes do `SaveAs` garante sumário e números de página preenchidos no PDF.
