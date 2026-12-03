# Cores de SVG × tema do relatório × dark mode

## Fatos que definem o desenho da solução

1. **DAX não lê o theme JSON em runtime.** Não existe função que acesse `dataColors` ou qualquer
   token do tema. A única ponte runtime é o conditional formatting *Field value* de visuais nativos,
   cujo **host** resolve, além de cores CSS, os tokens `"good"`, `"bad"`, `"neutral"`, `"minColor"`,
   `"midColor"`, `"maxColor"` (minúsculos, case-sensitive). Nada disso funciona **dentro** da string
   SVG — lá só valem cores CSS literais (no kit: hex com `#`).
2. **Dark mode (Desktop, Service, mobile) nunca recolore o conteúdo do relatório** — só o chrome do
   aplicativo ("Power BI content, however, isn't affected", doc oficial mobile). Não há
   prefers-color-scheme para a imagem. Dark mode de relatório é decisão de design-time.
3. O modo de alto contraste recolore visuais nativos, mas **não** reescreve imagens data URI — SVGs
   mantêm as cores de origem (registrar em QA de acessibilidade).
4. `DaxLib.SVG.Color.Theme`/`PerformanceTheme` **não leem o tema do relatório** — são DATATABLEs de
   paletas embutidas na função ("Power BI", "Stoplight" etc.).

Nota de namespace: os tokens de formatação condicional (`good/bad/neutral/minColor/midColor/maxColor`)
não são as chaves do theme JSON (`good/neutral/bad/maximum/center/minimum/null`). Os nomes se parecem,
mas vivem em lugares diferentes; só as chaves do tema entram no arquivo `.json`.

## Padrão do kit: medidas de token (build-time, mesmo commit)

Como o elo tema↔SVG é por build, não por runtime, a paleta vive em **um lugar só** e viaja no mesmo
commit:

- **Medidas de cor** na tabela `Medidas` (D-17), `displayFolder: 91. Cores` — uma por token:

  ```tmdl
  	measure 'Cor Positiva' = "#1C8757"
  		formatString: "General"
  		displayFolder: 91. Cores
  	measure 'Cor Alerta' = "#F57C00"
  		formatString: "General"
  		displayFolder: 91. Cores
  ```

- **Catálogo de tokens do kit** (14 nomes, **compartilhado com a skill `html-dax`** — páginas HTML
  usam os mesmos nomes). Os hex do exemplo acima são ilustrativos; os canônicos vêm do design system
  do kit (`pbir/references/visual-design-system.md`) e estão abaixo com o contraste auditado sobre
  branco:

  | Token | Hex | Contraste sobre branco | Papel |
  |---|---|---|---|
  | `Cor Primária` | `#2E7D32` | 5,1:1 | cor da marca: linhas, colunas do mês atual, anel, área da sparkline |
  | `Cor Primária Escura` | `#1A3C34` | 12,4:1 | 1º lugar do ranking, segmento principal, fundo do tom escuro |
  | `Cor Positiva` | `#2E7D32` | 5,1:1 | semântica "bom" (token separado da primária para que uma marca azul não mude o verde semântico) |
  | `Cor Alerta` | `#B45309` | 5,0:1 | semântica "atenção" em texto **e** preenchimento de micro-gráfico |
  | `Cor Alerta Preenchimento` | `#F57C00` | 2,7:1 | âmbar vivo só para áreas grandes (tile, faixa) — nunca texto |
  | `Cor Negativa` | `#B42318` | 6,2:1 | semântica "ruim" |
  | `Cor Texto` | `#1A1A1A` | 17,4:1 | valores e rótulos dentro do SVG/HTML |
  | `Cor Texto Suave` | `#757575` | 4,6:1 | rótulos secundários, títulos de card, conectores (limite do AA — não clareie) |
  | `Cor Texto Sobre Destaque` | `#FFFFFF` | — | texto sobre fundo primário/escuro (glifos de ícone, badge 1º e 2º) |
  | `Cor Neutra` | `#999999` | — | contexto e referência: meses anteriores, ponto do ano anterior, eixo central |
  | `Cor Trilho` | `#E0E4E2` | — | trilho de barra/anel, faixa do bullet, linha-base, bordas |
  | `Cor Destaque Suave` | `#A5D6A7` | — | 3º lugar, segmento terciário, fundos suaves (só preenchimento) |
  | `Cor Fundo Página` | `#F4F6F5` | — | fundo da página (HTML) |
  | `Cor Fundo Card` | `#FFFFFF` | — | fundo de card e miolo do anel CSS (HTML) |

- **Regra de consumo**: medidas SVG **nunca** contêm hex literal — só `VAR __Cor = [Cor Positiva]`
  no bloco CONFIG. Lint trivial de QA: nenhum `#RRGGBB` em medida com sufixo ` SVG` fora da pasta
  `91. Cores`. (Vale igualmente para medidas ` HTML`.)
- **Variações de um token** sem criar token novo: em SVG, `fill-opacity`/`stroke-opacity` (`0.15`
  para tint de pill, `0.25` para halo, `0.35` → `0` no gradiente de área); em HTML/CSS, hex de 8
  dígitos `" & [Cor Primária] & "1A"` (alfa `1A` ≈ 10 %, `33` ≈ 20 %, `B3` ≈ 70 %) — o Chromium do
  visual aceita `#RRGGBBAA`. Cor derivada por opacidade herda a troca de paleta automaticamente.
- Os mesmos hex alimentam o theme JSON (`StaticResources/RegisteredResources/`): `dataColors`,
  `good`/`bad`/`neutral` — fonte canônica de tokens do kit:
  `.claude/skills/pbir/references/visual-design-system.md`. Alteração de cor = editar tokens →
  atualizar tema + medidas → **mesmo commit** + CHANGELOG.
- Em projetos com muitos tokens/derivações, alternativa: UDF própria
  (`<Projeto>.Color.Token("positiva")` com DATATABLE) — objeto TMDL versionável (requer UDF GA,
  compat level 1702+). Derivações (hover/clareado): no tema usa-se `ThemeDataColor.Percent`; em DAX,
  a lib `EvaluationContext.Colour` (`HEX.AdjustLuminance`, `HEX.TextColour`) reproduz o mesmo efeito.
- Para CF de visuais nativos com semântica bom/ruim, preferir medida que retorna os **nomes**
  `"good"`/`"bad"`/`"neutral"` — troca de tema propaga sem tocar no modelo. (Não vale dentro de SVG.)

## Paleta-fonte dos tokens (segura para daltonismo)

- Categórica: Okabe-Ito — `#E69F00 #56B4E9 #009E73 #F0E442 #0072B2 #D55E00 #CC79A7` (distinguível
  nas três formas de daltonismo). Limite de 7-8 matizes por relatório; acima disso, agrupe. Dentro de
  um micro-gráfico (barra empilhada, funil) a ordem por tamanho com quatro tons da mesma família
  (`Cor Primária Escura` → `Cor Primária` → `Cor Destaque Suave` → `Cor Neutra`) é mais legível que
  sete matizes.
- Sequencial (intensidade): **um token + `fill-opacity`** (tile de calor: `0,10`–`0,75` sobre
  `Cor Primária` mantém texto escuro ≥ 4,5:1 em toda a escala) ou uma família (Blues, Viridis) do
  claro ao escuro quando a escala tem legenda própria.
- Divergente (desvio em torno de zero/meta): `Cor Negativa` ↔ `Cor Positiva` com eixo em `Cor Neutra`
  (variação divergente) ou RdBu/BrBG com o neutro no centro.
- Semântica bom/alerta/ruim: verde `#2E7D32`, âmbar `#B45309`, vermelho `#B42318`. Como **texto**
  sobre branco, os três passam de 4,5:1; `#F57C00` (2,7:1) e `#558B2F` (3,9:1) só servem como
  preenchimento, nunca como texto.

## Canal redundante e contraste (WCAG)

- **Cor nunca é o único canal.** Pill, ícone, semáforo, seta e badge levam glifo, seta, ângulo ou
  texto além da cor; quem não distingue verde de vermelho ainda lê o status.
- Texto dentro do SVG precisa de ≥ 4,5:1 contra o fundo **da célula**, que é o do tema — inclusive o
  fundo alternado (`backColorSecondary`) das tabelas com banding. Teste contra os dois.
- Fórmula WCAG: converta cada canal sRGB para linear (`c/12.92` se ≤ 0,03928, senão
  `((c+0,055)/1,055)^2,4`), `L = 0,2126R + 0,7152G + 0,0722B`, contraste = `(L1+0,05)/(L2+0,05)`.

## Fundo transparente é regra (com uma exceção nomeada)

Não desenhar `<rect>` de fundo no SVG: o alpha é preservado e o fundo da célula/cartão/página continua
sendo do tema — trocar o tema não "descasca" o SVG. Um fundo hardcoded é o que mais destoa em
migração de tema. **Exceção**: o tile de calor (espécime 15 de `catalogo-svg.md`), em que o fundo
**é** o dado — ali o rect é o gráfico, com cantos arredondados e opacidade por token, e a decisão
fica registrada na descrição `///` da medida.

Se o projeto tiver variante escura: segundo conjunto de tokens (tema escuro dedicado) **ou** toggle
in-report com tabela desconectada `dModo` + `SELECTEDVALUE` + `SWITCH` nas medidas de cor — nesse
caso os SVGs acompanham automaticamente (a medida recalcula), enquanto propriedades estáticas do tema
não mudam. Texto `#666`/`#333` hardcoded fica ilegível no escuro — mais um motivo para tokens. Tokens
sugeridos para o conjunto escuro: fundo `#0F1F1B`, card `#16302A`, texto `#F3F5F4`, texto suave
`#B8C2BE`, trilho `#2A4038`, primária `#81C784`, positiva `#81C784`, alerta `#FFB74D`, negativa
`#EF9A9A` (os três semânticos claros passam de 4,5:1 sobre `#16302A`).

## Limitação residual (honesta)

Trocar apenas o theme JSON depois de publicado **não** atualiza as cores dentro dos SVGs (elas moram
no modelo/reportExtensions). O acoplamento é por build — tokens, tema e medidas no mesmo commit é o
que mantém a paridade.
