#!/usr/bin/env node
/**
 * Gerador do .docx de documentação do modelo semântico Power BI.
 *
 * Implementa a spec de `references/template-spec.md` (capa, sumário, headers,
 * footer, tabelas, larguras de coluna e estrutura de seções).
 *
 * Uso:
 *   npm install docx jszip      # na pasta de trabalho (scratchpad); o docx recente não traz mais o jszip
 *   node gerar-docx.js dados.json [saida.docx]
 *
 * O contrato do JSON de entrada está em `references/dados-schema.md`
 * e um exemplo completo em `references/dados-exemplo.json`.
 *
 * Identidade visual: MSK Code por padrão (azul #367DD9 / #3299D9, linhas alternadas
 * #FCEFDC, Arial, logo `assets/msk-code-logo.png`) — mesmos tokens de
 * `references/template-spec.md` (seções 2, 3 e 12). O bloco opcional `marca` do JSON
 * sobrescreve a identidade quando um cliente pedir a própria marca.
 * A estrutura do documento nunca muda com a marca.
 */

const fs = require("fs");
const path = require("path");

/**
 * Resolve um pacote a partir do script ou da pasta de trabalho. O segundo caminho
 * importa: o script mora na skill e o `npm install docx` roda no scratchpad — e o
 * npm pode hoistar a instalação para um diretório acima, então a busca precisa
 * subir a árvore (é o que `require.resolve` com `paths` faz).
 */
function carregarOpcional(pacote) {
  try {
    return require(pacote);
  } catch {
    try {
      return require(require.resolve(pacote, { paths: [process.cwd()] }));
    } catch {
      return null;
    }
  }
}

function carregar(pacote) {
  const mod = carregarOpcional(pacote);
  if (!mod) {
    console.error(`Pacote \`${pacote}\` não encontrado. Rode \`npm install docx jszip\` na pasta de trabalho antes de gerar.`);
    process.exit(1);
  }
  return mod;
}

const carregarDocx = () => carregar("docx");

const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell,
  TableOfContents, Header, Footer, PageNumber, AlignmentType, BorderStyle,
  WidthType, ShadingType, HeadingLevel, HorizontalPositionAlign, LevelFormat,
  HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType,
} = carregarDocx();

// ---------------------------------------------------------------------------
// Identidade visual — MSK Code (template-spec), sobrescrita pelo bloco `marca` do JSON
// ---------------------------------------------------------------------------

const COR = {
  primaria: "367DD9",     // H1, fundo do cabeçalho das tabelas, borda do header, título da capa
  secundaria: "3299D9",   // H2, subtítulo da capa
  destaque: "FCEFDC",     // preenchimento das linhas alternadas
  textoEscuro: "212121",  // texto corrido e células de dados (fixo)
  textoCinza: "616161",   // metadados da capa, notas, header e footer (fixo)
  branco: "FFFFFF",       // texto do cabeçalho das tabelas (fixo)
  cinzaClaro: "D9D9D9",   // bordas das células e borda superior do footer (fixo)
  ardosia: "37474F",      // caminho de arquivo (monoespaçado) (fixo)
};

const FONTE = {
  corpo: "Arial",           // corpo, títulos e tabelas (template-spec seção 3: Arial no docx-js)
  titulo: "Arial",          // apenas o título da capa
  headerFooter: "Arial",    // header e footer
  mono: "Consolas",         // caminhos de arquivo (fixo)
};

const LOGO_PADRAO = path.join(__dirname, "..", "assets", "msk-code-logo.png");
let LOGO_TIPO = "png"; // "png" ou "jpg", conforme a extensão do arquivo usado

/** Estado da marca aplicada (preenchido por aplicarMarca). */
const MARCA = { empresa: null, resumo: "identidade MSK Code" };

function corValida(valor) {
  return typeof valor === "string" && /^#?[0-9a-fA-F]{6}$/.test(valor.trim());
}

/**
 * Aplica o bloco `marca` do JSON sobre as constantes de cor e fonte.
 * Todo campo é opcional; campo ausente ou inválido mantém o padrão (com aviso).
 */
function aplicarMarca(marca) {
  if (!marca || typeof marca !== "object") return;
  const cores = { corPrimaria: "primaria", corSecundaria: "secundaria", corDestaque: "destaque" };
  const fontes = { fonteCorpo: "corpo", fonteTitulo: "titulo", fonteRodape: "headerFooter" };
  const aplicadas = [];

  for (const [campo, chave] of Object.entries(cores)) {
    if (marca[campo] === undefined) continue;
    if (corValida(marca[campo])) {
      COR[chave] = marca[campo].trim().replace(/^#/, "").toUpperCase();
      aplicadas.push(`${campo}=#${COR[chave]}`);
    } else {
      console.warn(`Aviso: marca.${campo} inválida (${JSON.stringify(marca[campo])}); mantido o padrão #${COR[chave]}.`);
    }
  }
  for (const [campo, chave] of Object.entries(fontes)) {
    if (typeof marca[campo] === "string" && marca[campo].trim()) {
      FONTE[chave] = marca[campo].trim();
      aplicadas.push(`${campo}=${FONTE[chave]}`);
    }
  }
  if (typeof marca.empresa === "string" && marca.empresa.trim()) MARCA.empresa = marca.empresa.trim();

  MARCA.resumo = aplicadas.length
    ? `marca${MARCA.empresa ? ` "${MARCA.empresa}"` : ""} (${aplicadas.join(", ")})`
    : `identidade MSK Code${MARCA.empresa ? ` para "${MARCA.empresa}"` : ""}`;
}

// Corpo em 9 pt (18) conforme template-spec MSK Code; versão da capa em 11 pt (22).
const SZ = { capaTitulo: 56, capaSubtitulo: 30, capaModelo: 26, capaVersao: 22, h1: 28, h2: 24, corpo: 18, tabela: 18, pequeno: 16 };

const PAGINA = {
  size: { width: 12240, height: 15840 },
  margin: { top: 1100, right: 1200, bottom: 1100, left: 1200, header: 708, footer: 708, gutter: 0 },
};

const LARGURA_CONTEUDO = 9840;
const EMU_POR_PX = 9525;

/** Larguras de coluna padrão por seção (somam sempre 9840 DXA). */
const LARGURAS = {
  propriedades: [4000, 5840],
  arquitetura: [2200, 1600, 6040],
  colunas: [2400, 1200, 1100, 5140],
  relacionamentos: [2600, 2600, 1700, 1500, 1440],
  medidas: [1600, 3500, 1200, 3540],
  padroesDax: [2400, 3200, 4240],
  nomenclatura: [2200, 3800, 3840],
  fontesDados: [1600, 2200, 2200, 3840],
  paginas: [1000, 2000, 1200, 5640],
  visuaisCustomizados: [4000, 5840],
};

/** Distribui 9840 DXA entre N colunas quando não há largura padrão. */
function largurasGenericas(n) {
  const base = Math.floor(LARGURA_CONTEUDO / n);
  const larguras = new Array(n).fill(base);
  larguras[n - 1] = LARGURA_CONTEUDO - base * (n - 1);
  return larguras;
}

function resolveLarguras(chave, nColunas, override) {
  if (Array.isArray(override) && override.length === nColunas) return override;
  const padrao = LARGURAS[chave];
  if (padrao && padrao.length === nColunas) return padrao;
  return largurasGenericas(nColunas);
}

// ---------------------------------------------------------------------------
// Blocos de conteúdo
// ---------------------------------------------------------------------------

const BORDA_CELULA = {
  top: { style: BorderStyle.SINGLE, size: 1, color: COR.cinzaClaro },
  bottom: { style: BorderStyle.SINGLE, size: 1, color: COR.cinzaClaro },
  left: { style: BorderStyle.SINGLE, size: 1, color: COR.cinzaClaro },
  right: { style: BorderStyle.SINGLE, size: 1, color: COR.cinzaClaro },
};

const MARGEM_CELULA = { top: 80, bottom: 80, left: 120, right: 120 };

/**
 * Espaçador vertical. A altura de um parágrafo vazio vem da **marca de
 * parágrafo** (`run`), não de um TextRun vazio — um TextRun de texto "" não
 * altera a altura da linha e a capa sai comprimida. É assim que a referência
 * distribui os blocos da capa.
 */
function paragrafoVazio({ spacing, alignment, size = SZ.corpo } = {}) {
  return new Paragraph({ spacing, alignment, run: { size, font: FONTE.corpo } });
}

function paragrafoCorpo(texto) {
  return new Paragraph({
    spacing: { after: 100 },
    children: [new TextRun({ text: texto, color: COR.textoEscuro, size: SZ.corpo, font: FONTE.corpo })],
  });
}

/** Item de lista com marcador (Observações dos relacionamentos — template-spec seção 10). */
function paragrafoMarcador(texto) {
  return new Paragraph({
    numbering: { reference: "bullets", level: 0 },
    spacing: { after: 60 },
    children: [new TextRun({ text: texto, color: COR.textoEscuro, size: SZ.corpo, font: FONTE.corpo })],
  });
}

function paragrafoNota(texto) {
  return new Paragraph({
    spacing: { after: 100 },
    children: [new TextRun({ text: texto, italics: true, color: COR.textoCinza, size: SZ.tabela, font: FONTE.corpo })],
  });
}

function paragrafoCaminho(texto) {
  return new Paragraph({
    spacing: { after: 60 },
    indent: { left: 300 },
    children: [new TextRun({ text: texto, color: COR.ardosia, size: SZ.pequeno, font: FONTE.mono })],
  });
}

/** H1. Toda seção numerada começa em página nova, como no template. */
function titulo1(texto, { quebraPagina = true } = {}) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: quebraPagina,
    children: [new TextRun({ text: texto, font: FONTE.corpo })],
  });
}

function titulo2(texto) {
  return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: texto, font: FONTE.corpo })] });
}

function celula(texto, largura, { cabecalho = false, alternada = false } = {}) {
  return new TableCell({
    width: { size: largura, type: WidthType.DXA },
    borders: BORDA_CELULA,
    margins: MARGEM_CELULA,
    shading: cabecalho
      ? { fill: COR.primaria, type: ShadingType.CLEAR, color: "auto" }
      : alternada
        ? { fill: COR.destaque, type: ShadingType.CLEAR, color: "auto" }
        : undefined,
    children: [new Paragraph({
      children: [new TextRun({
        text: String(texto ?? ""),
        bold: cabecalho,
        color: cabecalho ? COR.branco : COR.textoEscuro,
        size: SZ.tabela,
        font: FONTE.corpo,
      })],
    })],
  });
}

/**
 * Monta uma tabela no padrão do template: cabeçalho na cor primária, linhas de dados
 * alternando branco / cor de destaque (a 2ª, 4ª, 6ª… linha de dados recebe o destaque).
 */
function tabela({ cabecalhos, linhas, chaveLargura, larguras }) {
  const nColunas = cabecalhos.length;
  const w = resolveLarguras(chaveLargura, nColunas, larguras);

  const rows = [
    new TableRow({
      tableHeader: true,
      children: cabecalhos.map((h, i) => celula(h, w[i], { cabecalho: true })),
    }),
    ...linhas.map((linha, idx) =>
      new TableRow({
        children: w.map((largura, i) => celula(linha[i], largura, { alternada: idx % 2 === 1 })),
      })
    ),
  ];

  return new Table({
    width: { size: LARGURA_CONTEUDO, type: WidthType.DXA },
    columnWidths: w,
    margins: { left: 10, right: 10 },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: "auto" },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: "auto" },
      left: { style: BorderStyle.SINGLE, size: 4, color: "auto" },
      right: { style: BorderStyle.SINGLE, size: 4, color: "auto" },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "auto" },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: "auto" },
    },
    rows,
  });
}

// ---------------------------------------------------------------------------
// Logo / headers / footer
// ---------------------------------------------------------------------------

/**
 * Proporção largura/altura do logo. Lida do cabeçalho IHDR quando o arquivo é PNG
 * (o logo MSK Code é 1807 × 1054 px, ~1,715); para JPG ou PNG ilegível usa a
 * proporção do logo MSK Code. A altura no header é derivada da largura fixa, então
 * logos de cliente com outra proporção não saem distorcidos.
 */
let LOGO_PROPORCAO = 1807 / 1054;
function lerProporcaoLogo(buffer) {
  const assinaturaPng = buffer.length > 24 && buffer.readUInt32BE(0) === 0x89504e47;
  if (!assinaturaPng) return null;
  const largura = buffer.readUInt32BE(16);
  const altura = buffer.readUInt32BE(20);
  return largura > 0 && altura > 0 ? largura / altura : null;
}

function logoFlutuante(logo, { larguraEmu, alinhamento, offsetVertical }) {
  const alturaEmu = Math.round(larguraEmu / LOGO_PROPORCAO);
  return new ImageRun({
    type: LOGO_TIPO,
    data: logo,
    transformation: { width: larguraEmu / EMU_POR_PX, height: alturaEmu / EMU_POR_PX },
    floating: {
      horizontalPosition: { relative: HorizontalPositionRelativeFrom.MARGIN, align: alinhamento },
      verticalPosition: { relative: VerticalPositionRelativeFrom.PARAGRAPH, offset: offsetVertical },
      wrap: { type: TextWrappingType.NONE },
      allowOverlap: true,
      behindDocument: false,
      lockAnchor: false,
    },
  });
}

/** Header da capa: logo grande, centralizado, sem texto nem borda. Sem logo, fica vazio. */
function headerCapa(logo) {
  return new Header({
    children: [
      new Paragraph({
        children: logo ? [logoFlutuante(logo, {
          larguraEmu: 787400, // altura ~459077 EMU com o logo MSK Code
          alinhamento: HorizontalPositionAlign.CENTER, offsetVertical: -284480,
        })] : [],
      }),
      new Paragraph({}),
    ],
  });
}

/** Header do miolo: logo pequeno à esquerda (se houver), texto à direita, borda inferior na cor primária. */
function headerConteudo(logo, nomeModelo) {
  return new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, space: 4, color: COR.primaria } },
        children: [
          ...(logo ? [logoFlutuante(logo, {
            larguraEmu: 474476, // altura ~276652 EMU com o logo MSK Code
            alinhamento: HorizontalPositionAlign.LEFT, offsetVertical: -136102,
          })] : []),
          new TextRun({
            text: `${nomeModelo}  |  Documentação do Modelo Semântico`,
            italics: true, color: COR.textoCinza, size: SZ.pequeno, font: FONTE.headerFooter,
          }),
        ],
      }),
    ],
  });
}

function footerConteudo() {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        border: { top: { style: BorderStyle.SINGLE, size: 1, space: 4, color: COR.cinzaClaro } },
        children: [
          new TextRun({ text: "Página ", color: COR.textoCinza, size: SZ.pequeno, font: FONTE.headerFooter }),
          new TextRun({ children: [PageNumber.CURRENT], color: COR.textoCinza, size: SZ.pequeno, font: FONTE.headerFooter }),
        ],
      }),
    ],
  });
}

// ---------------------------------------------------------------------------
// Capa
// ---------------------------------------------------------------------------

function repetir(n, fabrica) {
  return Array.from({ length: n }, fabrica);
}

function capa({ nome, versao, data }) {
  // Cada bloco de espaçadores herda o corpo de fonte do texto que vem a seguir —
  // é a altura dessas linhas vazias que posiciona os blocos na página.
  return [
    ...repetir(6, () => paragrafoVazio({ spacing: { after: 60 } })),
    ...repetir(3, () => paragrafoVazio({ spacing: { after: 200 }, alignment: AlignmentType.CENTER, size: 44 })),
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { after: 200 },
      children: [new TextRun({ text: "DOCUMENTAÇÃO COMPLETA", bold: true, color: COR.primaria, size: SZ.capaTitulo, font: FONTE.titulo })],
    }),
    ...repetir(2, () => paragrafoVazio({ spacing: { after: 100 }, alignment: AlignmentType.CENTER, size: SZ.capaSubtitulo })),
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { after: 100 },
      children: [new TextRun({ text: "Modelo Semântico Power BI", bold: true, color: COR.secundaria, size: SZ.capaSubtitulo, font: FONTE.corpo })],
    }),
    ...repetir(3, () => paragrafoVazio({ spacing: { after: 400 }, alignment: AlignmentType.CENTER, size: SZ.capaModelo })),
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { after: 400 },
      children: [new TextRun({ text: nome, italics: true, color: COR.textoCinza, size: SZ.capaModelo, font: FONTE.corpo })],
    }),
    ...repetir(2, () => paragrafoVazio({ spacing: { after: 60 }, size: SZ.capaVersao })),
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { after: 60 },
      children: [new TextRun({ text: `Versão ${versao}  |  ${data}`, color: COR.textoCinza, size: SZ.capaVersao, font: FONTE.corpo })],
    }),
    ...repetir(9, () => paragrafoVazio({ alignment: AlignmentType.CENTER, size: SZ.tabela })),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({
        text: "Gerado automaticamente a partir dos arquivos PBIR/TMDL",
        italics: true, color: COR.textoCinza, size: SZ.tabela, font: FONTE.corpo,
      })],
    }),
  ];
}

// ---------------------------------------------------------------------------
// Miolo
// ---------------------------------------------------------------------------

function miolo(dados) {
  const filhos = [
    titulo1("Sumário", { quebraPagina: false }),
    new TableOfContents("Sumário", { hyperlink: true, headingStyleRange: "1-2" }),
  ];
  let n = 0;
  const proximo = () => ++n;

  // 1. Visão Geral do Modelo
  if (dados.visaoGeral) {
    const s = proximo();
    filhos.push(titulo1(`${s}. Visão Geral do Modelo`));
    if (dados.visaoGeral.intro) filhos.push(paragrafoCorpo(dados.visaoGeral.intro));
    filhos.push(tabela({
      cabecalhos: dados.visaoGeral.cabecalhos || ["Propriedade", "Valor"],
      linhas: dados.visaoGeral.linhas,
      chaveLargura: "propriedades",
      larguras: dados.visaoGeral.larguras,
    }));
  }

  // 2. Arquitetura do Modelo (Star Schema)
  if (dados.arquitetura) {
    const s = proximo();
    filhos.push(titulo1(`${s}. Arquitetura do Modelo (Star Schema)`));
    if (dados.arquitetura.intro) filhos.push(paragrafoCorpo(dados.arquitetura.intro));
    filhos.push(tabela({
      cabecalhos: dados.arquitetura.cabecalhos || ["Tabela", "Tipo", "Descrição"],
      linhas: dados.arquitetura.linhas,
      chaveLargura: "arquitetura",
      larguras: dados.arquitetura.larguras,
    }));
  }

  // 3..N. Uma seção por tabela do modelo
  for (const t of dados.tabelas || []) {
    const s = proximo();
    filhos.push(titulo1(`${s}. Tabela ${t.nome} (${t.tipo})`));
    if (t.descricao) filhos.push(paragrafoCorpo(t.descricao));

    let sub = 0;
    if (t.colunas) {
      filhos.push(titulo2(`${s}.${++sub} Colunas`));
      filhos.push(tabela({
        cabecalhos: t.colunas.cabecalhos || ["Coluna", "Tipo", "Sumarizar", "Descrição"],
        linhas: t.colunas.linhas,
        chaveLargura: "colunas",
        larguras: t.colunas.larguras,
      }));
    }
    if (t.fonteDados) {
      filhos.push(titulo2(`${s}.${++sub} ${t.fonteDados.titulo || "Fonte de Dados"}`));
      if (t.fonteDados.texto) filhos.push(paragrafoCorpo(t.fonteDados.texto));
    }
  }

  // Relacionamentos
  if (dados.relacionamentos) {
    const s = proximo();
    filhos.push(titulo1(`${s}. Relacionamentos`));
    if (dados.relacionamentos.intro) filhos.push(paragrafoCorpo(dados.relacionamentos.intro));
    filhos.push(tabela({
      cabecalhos: dados.relacionamentos.cabecalhos || ["Origem (N)", "Destino (1)", "Cardinalidade", "Filtragem", "Ativo"],
      linhas: dados.relacionamentos.linhas,
      chaveLargura: "relacionamentos",
      larguras: dados.relacionamentos.larguras,
    }));
    if (dados.relacionamentos.observacoes) {
      filhos.push(titulo2(`${s}.1 Observações`));
      for (const obs of [].concat(dados.relacionamentos.observacoes)) filhos.push(paragrafoMarcador(obs));
    }
  }

  // Catálogo de Medidas DAX
  if (dados.medidas) {
    const s = proximo();
    filhos.push(titulo1(`${s}. Catálogo de Medidas DAX`));
    if (dados.medidas.intro) filhos.push(paragrafoCorpo(dados.medidas.intro));
    filhos.push(tabela({
      cabecalhos: dados.medidas.cabecalhos || ["Medida", "Expressão DAX", "Formato", "Descrição"],
      linhas: dados.medidas.linhas,
      chaveLargura: "medidas",
      larguras: dados.medidas.larguras,
    }));
  }

  // Padrões DAX Utilizados
  if (dados.padroesDax) {
    const s = proximo();
    filhos.push(titulo1(`${s}. Padrões DAX Utilizados`));
    if (dados.padroesDax.intro) filhos.push(paragrafoCorpo(dados.padroesDax.intro));
    filhos.push(tabela({
      cabecalhos: dados.padroesDax.cabecalhos || ["Padrão", "Medidas que Utilizam", "Descrição"],
      linhas: dados.padroesDax.linhas,
      chaveLargura: "padroesDax",
      larguras: dados.padroesDax.larguras,
    }));
  }

  // Convenções de Nomenclatura
  if (dados.nomenclatura) {
    const s = proximo();
    filhos.push(titulo1(`${s}. Convenções de Nomenclatura`));
    if (dados.nomenclatura.intro) filhos.push(paragrafoCorpo(dados.nomenclatura.intro));
    filhos.push(tabela({
      cabecalhos: dados.nomenclatura.cabecalhos || ["Elemento", "Convenção", "Exemplos"],
      linhas: dados.nomenclatura.linhas,
      chaveLargura: "nomenclatura",
      larguras: dados.nomenclatura.larguras,
    }));
  }

  // Fontes de Dados
  if (dados.fontesDados) {
    const s = proximo();
    filhos.push(titulo1(`${s}. Fontes de Dados`));
    if (dados.fontesDados.intro) filhos.push(paragrafoCorpo(dados.fontesDados.intro));
    filhos.push(tabela({
      cabecalhos: dados.fontesDados.cabecalhos || ["Tabela", "Fonte", "Sheet/Tabela", "Observações"],
      linhas: dados.fontesDados.linhas,
      chaveLargura: "fontesDados",
      larguras: dados.fontesDados.larguras,
    }));
    if (dados.fontesDados.caminho) {
      filhos.push(titulo2(`${s}.1 Caminho do Arquivo`));
      for (const linha of [].concat(dados.fontesDados.caminho)) filhos.push(paragrafoCaminho(linha));
      if (dados.fontesDados.nota) filhos.push(paragrafoNota(dados.fontesDados.nota));
    }
  }

  // Páginas do Relatório
  if (dados.paginas) {
    const s = proximo();
    filhos.push(titulo1(`${s}. Páginas do Relatório`));
    if (dados.paginas.intro) filhos.push(paragrafoCorpo(dados.paginas.intro));
    filhos.push(tabela({
      cabecalhos: dados.paginas.cabecalhos || ["Página", "Nome", "Visuais", "Descrição"],
      linhas: dados.paginas.linhas,
      chaveLargura: "paginas",
      larguras: dados.paginas.larguras,
    }));
    let sub = 0;
    if (dados.paginas.visuaisCustomizados) {
      filhos.push(titulo2(`${s}.${++sub} Visuais Customizados`));
      filhos.push(tabela({
        cabecalhos: dados.paginas.visuaisCustomizados.cabecalhos || ["Visual", "Tipo"],
        linhas: dados.paginas.visuaisCustomizados.linhas,
        chaveLargura: "visuaisCustomizados",
        larguras: dados.paginas.visuaisCustomizados.larguras,
      }));
    }
    if (dados.paginas.bookmarks) {
      filhos.push(titulo2(`${s}.${++sub} Bookmarks`));
      filhos.push(paragrafoCorpo(dados.paginas.bookmarks));
    }
  }

  // Seções extras opcionais, na mesma formatação
  for (const extra of dados.secoesExtras || []) {
    const s = proximo();
    filhos.push(titulo1(`${s}. ${extra.titulo}`));
    if (extra.intro) filhos.push(paragrafoCorpo(extra.intro));
    if (extra.linhas) {
      filhos.push(tabela({ cabecalhos: extra.cabecalhos, linhas: extra.linhas, larguras: extra.larguras }));
    }
    let sub = 0;
    for (const sec of extra.subsecoes || []) {
      filhos.push(titulo2(`${s}.${++sub} ${sec.titulo}`));
      if (sec.texto) filhos.push(paragrafoCorpo(sec.texto));
      if (sec.linhas) filhos.push(tabela({ cabecalhos: sec.cabecalhos, linhas: sec.linhas, larguras: sec.larguras }));
      if (sec.nota) filhos.push(paragrafoNota(sec.nota));
    }
  }

  return filhos;
}

// ---------------------------------------------------------------------------
// Documento
// ---------------------------------------------------------------------------

function construirDocumento(dados, logo) {
  const modelo = dados.modelo || {};
  const nome = modelo.nome || "Modelo Semântico";

  return new Document({
    creator: modelo.autor || MARCA.empresa || "Documentação do modelo semântico",
    title: `Documentação Completa — ${nome}`,
    description: "Documentação do modelo semântico Power BI",
    features: { updateFields: true }, // faz o Word recalcular o Sumário ao abrir
    numbering: {
      config: [{
        reference: "bullets",
        levels: [
          { level: 0, format: LevelFormat.BULLET, text: "\u25CF", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
          { level: 1, format: LevelFormat.BULLET, text: "\u25CB", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 1440, hanging: 360 } } } },
          { level: 2, format: LevelFormat.BULLET, text: "\u25A0", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 2160, hanging: 360 } } } },
        ],
      }],
    },
    styles: {
      // Os títulos precisam ser redefinidos em `default` (e não em paragraphStyles):
      // declarar id "Heading1" ali geraria um styleId duplicado e o Word aplicaria
      // o built-in azul de 16 pt em vez da cor primária da marca.
      default: {
        document: { run: { font: FONTE.corpo, size: SZ.corpo, color: COR.textoEscuro } },
        heading1: {
          run: { size: SZ.h1, bold: true, color: COR.primaria, font: FONTE.corpo },
          paragraph: { spacing: { before: 300, after: 200 }, outlineLevel: 0 },
        },
        heading2: {
          run: { size: SZ.h2, bold: true, color: COR.secundaria, font: FONTE.corpo },
          paragraph: { spacing: { before: 240, after: 160 }, outlineLevel: 1 },
        },
      },
      paragraphStyles: [
        { id: "Normal", name: "Normal", quickFormat: true, run: { font: FONTE.corpo, size: SZ.corpo, color: COR.textoEscuro } },
        { id: "TOC1", name: "toc 1", basedOn: "Normal", next: "Normal", paragraph: { spacing: { after: 100 } } },
        { id: "TOC2", name: "toc 2", basedOn: "Normal", next: "Normal", paragraph: { spacing: { after: 100 }, indent: { left: 200 } } },
      ],
    },
    sections: [
      {
        properties: { page: PAGINA },
        headers: { default: headerCapa(logo) },
        children: capa({ nome, versao: modelo.versao || "1.0", data: modelo.data || "" }),
      },
      {
        properties: { page: PAGINA },
        headers: { default: headerConteudo(logo, nome) },
        footers: { default: footerConteudo() },
        children: miolo(dados),
      },
    ],
  });
}

// ---------------------------------------------------------------------------
// Pós-processamento
// ---------------------------------------------------------------------------

/**
 * Marca o estilo Normal como padrão do documento (`w:default="1"`), como no
 * template de referência. O docx-js não expõe essa flag; sem ela o pacote fica
 * sem estilo de parágrafo padrão — o Word cai no docDefaults, mas validadores
 * e leitores OOXML (python-docx, por exemplo) falham ao resolver o estilo.
 */
async function marcarNormalComoPadrao(buffer) {
  const alvo = '<w:style w:type="paragraph" w:styleId="Normal">';
  const novo = '<w:style w:type="paragraph" w:default="1" w:styleId="Normal">';

  // Versões recentes do `docx` não dependem mais do jszip (usam fflate). Tenta jszip;
  // se não houver, usa o fflate que vem com o docx; sem nenhum, segue sem o ajuste.
  const JSZip = carregarOpcional("jszip");
  if (!JSZip) {
    const fflate = carregarOpcional("fflate");
    if (!fflate) {
      console.warn("Aviso: jszip/fflate ausentes; estilo Normal não marcado como padrão (rode `npm install docx jszip`).");
      return buffer;
    }
    const arquivos = fflate.unzipSync(new Uint8Array(buffer));
    if (!arquivos["word/styles.xml"]) return buffer;
    const xmlF = fflate.strFromU8(arquivos["word/styles.xml"]);
    if (!xmlF.includes(alvo)) return buffer;
    arquivos["word/styles.xml"] = fflate.strToU8(xmlF.replace(alvo, novo));
    return Buffer.from(fflate.zipSync(arquivos, { level: 6 }));
  }

  const zip = await JSZip.loadAsync(buffer);
  const arquivo = zip.file("word/styles.xml");
  if (!arquivo) return buffer;

  const xml = await arquivo.async("string");
  if (!xml.includes(alvo)) return buffer;

  zip.file("word/styles.xml", xml.replace(alvo, novo));
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

async function main() {
  const [entrada, saidaArg] = process.argv.slice(2);
  if (!entrada) {
    console.error("Uso: node gerar-docx.js <dados.json> [saida.docx]");
    process.exit(1);
  }

  const dados = JSON.parse(fs.readFileSync(entrada, "utf8"));
  aplicarMarca(dados.marca);

  // Logo: `marca.logoPath` (relativo ao diretório do JSON), `logo` na raiz (formato antigo)
  // ou o padrão da skill (MSK Code). Logo ausente gera aviso e documento sem logo — não interrompe.
  const dirEntrada = path.dirname(path.resolve(entrada));
  const logoInformado = dados.marca?.logoPath || dados.logo;
  const logoPath = logoInformado ? path.resolve(dirEntrada, logoInformado) : LOGO_PADRAO;
  let logo = null;
  if (fs.existsSync(logoPath)) {
    logo = fs.readFileSync(logoPath);
    LOGO_TIPO = /\.jpe?g$/i.test(logoPath) ? "jpg" : "png";
    LOGO_PROPORCAO = lerProporcaoLogo(logo) || LOGO_PROPORCAO;
  } else {
    console.warn(`Aviso: logo não encontrado em ${logoPath}; o documento será gerado sem logo.`);
  }

  const nomeArquivo = (dados.modelo?.nome || "Modelo").replace(/[^\wÀ-ÿ]+/g, "");
  const saida = saidaArg || `Documentacao_${nomeArquivo}.docx`;

  const buffer = await marcarNormalComoPadrao(await Packer.toBuffer(construirDocumento(dados, logo)));
  fs.writeFileSync(saida, buffer);

  const kb = (fs.statSync(saida).size / 1024).toFixed(1);
  console.log(`OK: ${saida} (${kb} KB) — ${MARCA.resumo}${logo ? "" : ", sem logo"}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
