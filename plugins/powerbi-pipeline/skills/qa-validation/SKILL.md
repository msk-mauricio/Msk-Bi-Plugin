---
name: qa-validation
description: "Skill para validação final de projetos Power BI PBIP/PBIR: requisitos, modelo, DAX, PBIR, qualidade visual e publicação. Use antes de fechar uma fase, antes de publicar, ou após alterações em Power Query, TMDL, DAX ou PBIR. Gatilhos: 'valida o relatório', 'QA final', 'checklist antes de publicar', 'confere se está tudo consistente'."
---

# Skill: QA Validation para Power BI

## Quando usar
Use antes de concluir fases, antes de publicar ou após alterações relevantes em Power Query, TMDL, DAX ou PBIR.

## Objetivo
Garantir consistência entre requisitos aprovados, modelo, medidas, visuais e documentação — e provar isso com comandos, não com impressão.

Nos exemplos abaixo, `<Nome>` é o nome do projeto PBIP (pasta `powerbi/<Nome>.Report/` e `powerbi/<Nome>.SemanticModel/`).

## Validação por rastreabilidade
Cada linha da `matriz-rastreabilidade.md` precisa fechar a cadeia completa:

```text
Dor → Pergunta de negócio → KPI → Medida DAX → Visual PBIR → Página → Critério de aceite
```

Elo vazio = pendência. Exemplo: a dor "não sabemos quem está abaixo da meta" precisa chegar a uma medida `[% Atingimento Meta]`, a um visual numa página do relatório e a um critério de aceite verificável ("o gestor identifica em até 10 s os vendedores abaixo de 90%").

## Validação mecânica (antes dos checklists)
Rode nesta ordem, a partir da raiz do projeto. Falha nos passos 1–5 interrompe o QA (achado crítico).

1. **Arquivos obrigatórios existem:** `<Nome>.pbip`; em `<Nome>.Report/`: `definition.pbir`, `definition/report.json`, `definition/pages/pages.json` e um `page.json` por página; em `<Nome>.SemanticModel/definition/`: `model.tmdl` e `database.tmdl`.
2. **Todo JSON parseia** — salve o script no scratchpad (não no repositório do projeto) e rode `node <scratchpad>/json-check.js powerbi/<Nome>.Report`:
   ```js
   const fs = require('fs'), path = require('path');
   const walk = d => fs.readdirSync(d).forEach(f => { const x = path.join(d, f); fs.statSync(x).isDirectory() ? walk(x) : x.endsWith('.json') && JSON.parse(fs.readFileSync(x, 'utf8')); });
   walk(process.argv[2]); console.log('JSON OK');
   ```
3. **`definition.pbir` aponta para o modelo esperado:** `byPath` → `../<Nome>.SemanticModel` (local); `byConnection` → o `semanticModelId` publicado (Fabric).
4. **Contagem bate com o plano:** `powerbi-report-author preview-pages powerbi/<Nome>.Report` e `powerbi-report-author preview-visuals powerbi/<Nome>.Report` devolvem exatamente as páginas e visuais de `docs/mockups/mapa-construcao.md`.
5. **Validação PBIR:** `powerbi-report-author validate powerbi/<Nome>.Report` sem `failed`. `succeededWithWarnings` é esperado quando há custom visuals; leia as warnings mesmo assim.
6. **Desktop recarrega** (skill `desktop-bridge`): `powerbi-desktop status` → PID correto. Se `hasUnsavedChanges: true`, **nunca** rode `reload` — peça ao usuário para salvar/descartar no Desktop e repita `status`. Só então `powerbi-desktop reload --pid <pid>`.
7. **Screenshots:** `powerbi-desktop screenshot-all --pid <pid> --output-dir docs/qa/screenshots-fase7` (ou `screenshot <pageId>` por página nova).
8. **Verificação visual:** controles cortados na borda, scrollbars dentro de visuais, texto truncado. Sobreposição: para cada visual em `visual.json`, `right = x + width` e `bottom = y + height`; dois visuais cujos intervalos se cruzam estão sobrepostos. Slicers nunca atrás de gráficos.

> Passos 6–8 dependem do `desktop-bridge`. Bridge indisponível **não bloqueia gate** (D-14): registre a verificação runtime/visual como pendência manual no `TODO.md` e siga com a validação offline.

## Checklist de requisitos
- Todas as dores prioritárias foram tratadas?
- Todos os KPIs aprovados foram implementados?
- Existem requisitos sem dono?
- Existem pendências do cliente em aberto?

## Checklist de Power Query
- Consultas críticas revisadas.
- Tipos de dados coerentes.
- Query folding considerado.
- Colunas desnecessárias removidas.
- Nomenclatura padronizada.

## Checklist de modelo
- Fatos e dimensões claras.
- Relacionamentos consistentes.
- Direção de filtro justificada.
- Tabela calendário adequada (marcada como tabela de datas e contínua).
- Chaves ocultas quando apropriado.
- **Auditoria BPA:** rodar a skill `auditoria-bpa` sobre o `.SemanticModel` (checagem principal do modelo — substitui `semantic-models:review-semantic-model`). Relatório em `docs/auditorias/`; achados de severidade crítica (erro) entram em "Itens críticos" do QA e no `TODO.md`.
- **Riscos a procurar:**
  - Nulos ou esparsidade em chaves (chave na fato sem correspondente na dimensão).
  - Relacionamento inativo que nenhuma medida ativa com `USERELATIONSHIP`.
  - Filtro fato→dimensão via flag na fato (quebra agregações da dimensão).
  - Colunas de texto temporal (`Nome Mês`, `Trimestre`) sem `sortByColumn`.

## Checklist DAX
- Medidas derivam de requisitos aprovados.
- Medidas base reaproveitadas.
- Formatos corretos (`formatString`).
- Display folders definidos.
- Descrições incluídas em KPIs principais.
- **Cada medida nova executada sem erro em runtime**, com valor plausível e totais conferidos com a fonte. Um arquivo `consulta.dax` por lote:
  ```dax
  EVALUATE { [Receita Líquida], [% Atingimento Meta] }
  ```
  Execute via MCP `powerbi-modeling-mcp` (somente leitura/runtime — D-14/D-15, ver `desktop-bridge`) ou, se instalado, `pbi connect` + `pbi dax execute --file consulta.dax`. DAX multilinha nunca via `-e`.
- `EVALUATE INFO.MEASURES()` sem nenhuma linha com `ErrorMessage` preenchido.
- Sem acesso runtime (Desktop fechado/bridge indisponível): registrar como pendência manual no `TODO.md` — não bloqueia o gate.

## Checklist PBIR/DataViz
- Páginas têm objetivo claro.
- Visuais usam medidas corretas.
- Títulos são claros (comunicam o insight).
- Filtros são coerentes.
- Não há poluição visual excessiva.
- Layout aderente ao mockup aprovado no Gate 5: páginas e visuais do PBIR batem com `docs/mockups/mapa-construcao.md` (tipo nativo, medidas, x/y/w/h) e com `docs/mockups/index.html` (tema, hierarquia). Divergência sem justificativa no handoff da Fase 6 é achado.
- **Diff de bindings PBIR × TMDL:** compare `Entity`, `queryRef`, `nativeQueryRef` e `Source`/`Entity` dos filtros (listados por `powerbi-report-author preview-visuals` e `preview-filters`) com os nomes reais no TMDL. Previne o sintoma clássico: visuais vazios, sem mensagem de erro, após publicar ou renomear uma tabela (`Vendas` → `fVendas`).
- **Bookmarks órfãos:** `grep -rn targetVisualNames powerbi/<Nome>.Report/definition/bookmarks` — cada id citado precisa existir em `pages/*/visuals/`.
- **Visuais deprecados:** `map`/`filledMap` → `azureMap`; `card`, `multiRowCard`, `table`, `matrix` clássicos → `cardVisual`, `tableEx`, `pivotTable`.
- **Acessibilidade:** contraste WCAG AA (4,5:1) em todo par texto/fundo; alt text em todo gráfico; `tabOrder` definido.
- Slicers de alta cardinalidade (ex.: nome de cliente) com busca habilitada.
- Meses em ordem alfabética no eixo = falta `sortByColumn` na tabela calendário.

## Checklist de publicação
- Atualização testada (refresh no Desktop via `desktop-bridge` ou no serviço).
- Credenciais e parâmetros revisados; gateway (se on-premises) e agenda de refresh configurados.
- RLS revisado, se existir — testado com "Ver como" em cada papel.
- Performance aceitável.
- Documentação final criada.
- Pendências conhecidas registradas.
- **Publicação no Fabric (quando via API/`updateDefinition`):**
  - `definition.pbir` com `byConnection` apontando para o `semanticModelId` correto — não o id do cache `.pbi/` nem o de um publish anterior.
  - Todas as partes enviadas: `updateDefinition` substitui a definição inteira; parte omitida é parte apagada.
  - Paths do payload com `/`, nunca `\` (no Windows, `path.join` gera `\`).
  - Tema em `StaticResources/RegisteredResources/` com o mesmo nome registrado em `report.json` (`themeCollection.customTheme`).
  - Operação LRO acompanhada até `Succeeded`; nunca repetir o POST de criação após `202`.
  - Modelo e relatório no mesmo workspace; `displayName` único no workspace.
  - Renderização pós-publish não tem verificação programática: abra a URL do relatório e confira página a página.

## Saída obrigatória

Gravar em `docs/qa/qa-final.md` (template: `docs/templates/qa-final-template.md`) e pendências em `docs/qa/pendencias.md`:

```md
# QA Final

## Resultado geral
Aprovado / Aprovado com ressalvas / Reprovado

## Validação mecânica
| Passo | Comando | Resultado |
|---|---|---|

## Auditoria BPA
(link para docs/auditorias/<arquivo>.md + contagem por severidade)

## Itens críticos
(bloqueiam a publicação)

## Itens importantes
(corrigir antes da próxima entrega)

## Melhorias futuras

## Pendências do cliente

## Checklist de publicação
```

`pendencias.md`: uma linha por item com **ID, descrição, checklist de origem, responsável, prazo**.

**Critério de resultado:** item crítico aberto = **Reprovado**; só itens importantes abertos = **Aprovado com ressalvas**; nenhum aberto = **Aprovado**.
