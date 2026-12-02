# TMDL — Boas práticas de modelo (nomenclatura, medidas, relacionamentos, descrições)

> Referência da skill `tmdl`. Carregar quando a tarefa envolver nomear objetos, criar/revisar
> medidas, alterar relacionamentos ou documentar o modelo com descrições.

## 1. Nomenclatura

### 1.1 Tabelas

Padrão adotado (Dashmaker, D-18 — camelCase, ver `AGENTS.md` § Convenções):

```text
dCliente
dProduto
dCalendario
dVendedor
fVendas
fEstoque
fMetas
stgVendasTratado
Medidas
```

Regras:

- `d` para dimensões, `f` para fatos, `fx` para funções, `src`/`stg` para staging — tudo camelCase, sem acentos/espaços.
- `Medidas` é o nome fixo da tabela dedicada de medidas (D-17 — exceção deliberada ao camelCase).
- Evitar nomes genéricos como `Tabela1`, `Consulta1`, `Base`, `Planilha1`.
- Convenção anterior (`fato_Vendas`/`dim_Cliente`) substituída em 2026-07-20 — permanece só em projetos já entregues nela.

### 1.2 Colunas

Padrão do kit (ver `AGENTS.md` § Convenções — PascalCase, sem acentos e sem underscores):

```text
IdCliente
IdProduto
DataEmissao
ValorBruto
ValorLiquido
Quantidade
StatusPedido
```

Regras:

- Seguir a convenção oficial do repositório (`AGENTS.md`): PascalCase, sem acentos, sem underscores.
- Recomendado: chaves com prefixo `Id` (`IdCliente`), datas com prefixo `Data` (`DataEmissao`),
  valores monetários com prefixo `Valor` (`ValorLiquido`).
- Nomes amigáveis para o usuário final ficam no relatório/visuais, não no nome físico da coluna.
- Ocultar colunas técnicas.
- Não expor chaves substitutas sem necessidade.
- Evitar prefixos técnicos em campos que aparecem no painel de dados do usuário final.

### 1.3 Medidas

Padrão recomendado:

```text
Receita Bruta
Receita Líquida
Quantidade Vendida
Ticket Médio
Margem Bruta
Margem Bruta %
Atingimento Meta %
Variação Receita %
```

Regras:

- Medidas devem ser orientadas ao negócio, com espaço entre palavras e acentos (`Receita Líquida`).
- Evitar prefixos como `med_`, `calc_`, `m_` no nome exibido ao usuário.
- Usar display folders para organização.
- Toda medida importante deve ter descrição.
- Variáveis DAX dentro da medida usam prefixo `__` (D-18 — `VAR __Receita = ...`; ver skill `dax`).

### 1.4 Display folders sugeridos

```text
01. Vendas
02. Quantidade
03. Margem
04. Ticket Médio
05. Metas
06. Tempo
07. Rankings
08. Clientes
09. Produtos
99. Técnicas
```

## 2. Boas práticas para medidas DAX em TMDL

Ao criar medidas:

- Usar medidas base antes de medidas derivadas.
- Usar `DIVIDE()` para divisões (exceção de performance dentro de iteradores: skill `dax`).
- Usar variáveis para legibilidade.
- Evitar duplicação de lógica.
- Adicionar `formatString` coerente.
- Adicionar descrição funcional com `///` quando aplicável.
- Colocar a medida em display folder.

Medida derivada (exemplo — DAX com 2 tabs entre triple backticks, fechamento dos backticks em
linha própria, propriedades com 1 tab; `formatString` e `displayFolder` **sem aspas externas**):

````tmdl
/// Ticket médio por pedido, calculado pela divisão entre receita líquida e quantidade de pedidos.
measure 'Ticket Médio' = ```
		VAR __Pedidos = [Quantidade de Pedidos]
		RETURN
			DIVIDE ( [Receita Líquida], __Pedidos )
		```
	formatString: R$ #,0.00
	displayFolder: 04. Ticket Médio
````

- Propriedades (`formatString:`, `displayFolder:`) ficam **um** nível abaixo de `measure` — nunca
  no mesmo nível da expressão (o parser passa a ler a propriedade como parte do DAX). Sem
  backticks, a expressão precisa estar um nível **mais fundo** que as propriedades.
- Aspas externas em `formatString` viram parte do valor; em format string, aspas delimitam texto
  literal e envolvem só o literal: `"R$"\ #,0.00;-"R$"\ #,0.00;"R$"\ #,0.00`.

Regra:

```text
Nunca criar medida se ela não estiver ligada a:
- Um requisito aprovado;
- Uma pergunta de negócio;
- Um visual planejado;
- Uma necessidade técnica documentada.
```

## 3. Boas práticas para relacionamentos

O agente de modelagem deve priorizar:

```text
- Modelo estrela.
- Fatos no centro.
- Dimensões nas bordas.
- Relacionamentos 1:* entre dimensão e fato.
- Filtro single-direction sempre que possível.
- Muitos-para-muitos apenas com justificativa.
- Bidirecional apenas quando necessário e documentado.
```

Checklist antes de alterar relacionamento:

```text
1. Identificar tabela fato.
2. Identificar tabela dimensão.
3. Confirmar granularidade das tabelas.
4. Confirmar unicidade da chave na dimensão.
5. Validar tipo de dados das chaves.
6. Validar direção de filtro.
7. Avaliar impacto em medidas existentes.
8. Documentar decisão.
```

Sintaxe em `relationships.tmdl` (`fromColumn` = lado muitos/fato, `toColumn` = lado um/dimensão;
`crossFilteringBehavior: oneDirection` é o padrão e pode ser omitido):

```tmdl
relationship fVendas-dCalendario
	fromColumn: fVendas.DataEmissao
	toColumn: dCalendario.Data

/// Inativo — ativar na medida com USERELATIONSHIP ( fVendas[DataEntrega], dCalendario[Data] )
relationship fVendas-dCalendario-Entrega
	isActive: false
	fromColumn: fVendas.DataEntrega
	toColumn: dCalendario.Data
```

- Colunas dos dois lados com o mesmo `dataType`; preferir chaves inteiras.
- Relacionamento inativo só existe se ao menos uma medida o ativa com `USERELATIONSHIP()`.
- Ocultar a chave estrangeira no lado muitos (`isHidden` na coluna do fato).

Toda alteração em relacionamento deve atualizar:

```text
docs/dicionario-dados/relacionamentos.md
DECISIONS.md
CHANGELOG.md (no pipeline guiado: via handoff → orquestrador grava no encerramento do gate)
```

## 4. Descrições com `///`

Use descrições para objetos importantes:

```tmdl
/// Tabela fato com pedidos faturados, devoluções e valores comerciais.
table fVendas
```

```tmdl
/// Receita bruta antes de descontos e devoluções.
measure 'Receita Bruta' = SUM ( fVendas[ValorBruto] )
	formatString: R$ #,0.00
	displayFolder: 01. Vendas
```

Regras:

- Toda medida final voltada ao usuário deve ter descrição.
- Tabelas fato e dimensão devem ter descrição.
- Colunas técnicas podem ter descrição quando houver regra relevante.
- A descrição é **sempre** `///` na linha imediatamente acima do objeto (pode ter várias linhas
  `///`). Nunca use a propriedade `description:` — o Desktop serializa como `///`.
- **Exceção:** nunca `///` antes de `role`, `tablePermission` ou `columnPermission` (SKILL.md
  § 5.2b) — racional de RLS/OLS vai no `DECISIONS.md`.
- Não existem comentários em TMDL: `//` e `/* */` soltos quebram o arquivo. Comentários só
  dentro do DAX ou do M (dentro dos backticks / do `source =`).
