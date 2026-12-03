# TMDL — referência

A fonte canônica de sintaxe, regras de segurança e boas práticas TMDL deste kit é a skill local **`tmdl`**:

```
../../tmdl/SKILL.md   (skill irmã `tmdl` deste plugin; em instalações antigas do kit: .claude/skills/tmdl/SKILL.md)
```

Leia aquele arquivo diretamente — este ponteiro existe para evitar duas cópias divergentes do mesmo conteúdo (a cópia integral que vivia aqui foi consolidada lá).

Complementos rápidos no contexto PBIR:

- Antes de escrever DAX numa medida, leia o `.tmdl` da tabela de origem para confirmar os nomes exatos das colunas (`sourceColumn:`).
- Preserve `lineageTag` de objetos existentes; em objetos novos, omita `lineageTag` (o Desktop gera no primeiro save).
- Indentação TMDL é tab-based; edite blocos mínimos, nunca reformate o arquivo inteiro.
- **TMDL não tem comentário:** um `//` solto derruba a abertura do PBIP. Descrições vão em `///` imediatamente acima do objeto. Isso vale também quando a medida foi pedida por outra skill (`svg-dax`, `html-dax`, `dax`) — o esqueleto delas mostra o bloco da medida, não as regras do arquivo.
- Para o layout de pastas canônico do projeto, use `powerbi/<NomeDoProjeto>.SemanticModel/definition/` (ver CLAUDE.md § Power BI artifact layout). Essa pasta contém `database.tmdl`, `model.tmdl`, `relationships.tmdl`, `expressions.tmdl`, `functions.tmdl` (opcional, DAX UDFs) e as pastas `tables/`, `roles/`, `perspectives/`, `cultures/`. O `.Report` irmão aponta para ela em `definition.pbir` (`byPath: ../<NomeDoProjeto>.SemanticModel`).
- `powerbi-report-author validate` valida só o `.Report`: um `.tmdl` corrompido passa com 0 erros. Depois de editar `.SemanticModel`, reabra o PBIP (passo 2b do loop da SKILL.md / skill `desktop-bridge`).
- Depois de qualquer rename no modelo, confira os bindings do relatório: `grep -rn "NomeAntigo" powerbi/<NomeDoProjeto>.Report/definition` — ocorrências em `Entity`, `queryRef` e `nativeQueryRef` são visuais/filtros que vão quebrar.
