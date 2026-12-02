# TMDL — Edição avançada e segura

> Referência da skill `tmdl`. Carregar quando a tarefa envolver renomear/excluir objetos,
> alterar partições M, gerar scripts TMDL ou avaliar impacto em PBIR.

## 1. Atenção especial ao `unappliedChanges.json`

Antes de alterar Power Query, partições ou expressões M via TMDL, verificar se existe:

```text
.pbi/unappliedChanges.json
```

Risco:

- O Power BI Desktop pode sobrescrever consultas do modelo se houver alterações pendentes no Power Query.
- Se o agente editar TMDL fora do Desktop enquanto existir `unappliedChanges.json`, as alterações podem ser perdidas ao aplicar mudanças pendentes.

Regra:

```text
Se existir unappliedChanges.json:
1. Avisar o usuário.
2. Não modificar expressões M sem confirmação.
3. Sugerir abrir o PBIP no Power BI Desktop e aplicar ou descartar alterações pendentes.
```

## 2. Não renomear objetos sem rastrear dependências

Renomear tabela, coluna ou medida pode quebrar:

- Medidas DAX.
- Relacionamentos.
- Visuais PBIR.
- Tooltips.
- Bookmarks.
- Filtros de página.
- RLS.
- Perspectivas.
- Traduções.

Checklist obrigatório antes de renomear:

```text
1. Buscar o nome antigo no repositório inteiro:  grep -rn "NomeAntigo" .
2. Verificar arquivos TMDL (tables/, relationships.tmdl, roles/, perspectives/, cultures/, functions.tmdl).
3. Verificar arquivos PBIR:  grep -rn "NomeAntigo" <Projeto>.Report/definition
   — cada ocorrência em "Entity" (tabela), "queryRef" (Tabela.Campo) ou "nativeQueryRef"
   é um visual, filtro, bookmark ou tooltip que quebra com o rename.
4. Verificar medidas DAX (referências [Medida], Tabela[Coluna], 'Tabela').
5. Verificar relacionamentos (fromColumn/toColumn).
6. Verificar roles/RLS (tablePermission) e traduções (cultures/).
7. Documentar substituições.
```

## 3. Não excluir objetos sem análise de uso

Antes de excluir tabela, coluna, medida ou relacionamento:

```text
- Procurar referências no repositório.
- Verificar uso em DAX.
- Verificar uso no PBIR.
- Verificar uso em relações.
- Verificar uso em roles.
- Verificar se o objeto é técnico, oculto ou usado como chave.
```

Se houver dúvida, marcar como `isHidden: true` em vez de excluir, quando fizer sentido.

## 4. Power Query dentro de TMDL (partições M)

Quando TMDL contiver partições com expressão M:

```tmdl
partition fVendas = m
	mode: import
	source =
		let
			Fonte = Sql.Database ( servidorSQL, bancoDados ),
			Vendas = Fonte{[Schema = "dbo", Item = "vendas"]}[Data]
		in
			Vendas
```

Regras:

- Indentação por tab: `mode:`/`source =` um nível abaixo de `partition`; o corpo M começa um nível abaixo de `source =`.
- Não alterar M sem usar também a skill `power-query-m`.
- Verificar query folding quando fonte permitir.
- Não remover coluna usada em relacionamento, DAX ou PBIR.
- Padronizar etapas M sem quebrar dependências.
- Evitar transformar tipos no final se isso comprometer performance.
- Registrar qualquer mudança em fonte, filtro, merge, append ou tipo de dado.

## 5. Propriedades importantes a preservar

Ao editar TMDL, preservar quando existirem:

```text
lineageTag
summarizeBy
formatString
isHidden
isAvailableInMdx
sourceColumn
dataType
sortByColumn
displayFolder
/// (descrições acima do objeto)
annotations
changedProperties
```

Não remover propriedades desconhecidas. Se o agente não souber o impacto, deve preservar.

## 6. Compatibilidade com PBIR

Alterações em TMDL podem impactar diretamente o relatório PBIR.

Antes de alterar nomes, remover campos ou mudar medidas, buscar referências em:

```text
*.Report/definition/
*.Report/report.json
*.Report/pages/
*.Report/visuals/
powerbi/*.Report/definition/
```

Riscos comuns:

```text
- Visual quebrado por medida renomeada.
- Filtro quebrado por coluna removida.
- Tooltip quebrado por campo ocultado ou excluído.
- Bookmark inconsistente.
- Página usando medida antiga.
```

Regra:

```text
Se uma alteração TMDL afetar PBIR, chamar o agente pbir-report-builder ou bi-qa-validator.
```

Fora do pipeline guiado (modo avulso), ajuste os bindings dos visuais com a skill `pbir` e
revalide o relatório (skill `qa-validation`) antes de encerrar a tarefa.

## 7. Scripts TMDL

TMDL scripts (pasta `TMDLScripts/`, gerados pela TMDL View do Desktop) têm um comando no topo,
seguido de um ou mais objetos com pelo menos um nível de indentação. A semântica TMDL se aplica aos
objetos dentro do comando.

Hoje os scripts TMDL suportam **um único comando** (`alter`, `create`, `replace` e `delete` não
existem em scripts TMDL):

```text
createOrReplace
```

Regra de segurança:

- `createOrReplace` substitui o objeto **inteiro**: use apenas quando o objeto completo (colunas,
  medidas, partições, propriedades) for conhecido — o que não estiver no script deixa de existir.
- Para alterações pequenas, preferir modificar o arquivo específico no projeto PBIP em vez de gerar script amplo.

Exemplo mínimo — `createOrReplace` envolvendo um objeto `table` completo (indentação por tab;
`lineageTag` conforme a convenção do kit — preservar os existentes):

```tmdl
createOrReplace

	table Medidas

		measure 'Receita Líquida' = SUM ( fVendas[ValorLiquido] )
			formatString: R$ #,0.00

		column Medidas
			isHidden
			isNameInferred
			sourceColumn: [Medidas]

		partition Medidas = calculated
			mode: import
			source = SELECTCOLUMNS ( { 1 }, "Medidas", ''[Value] )
```
