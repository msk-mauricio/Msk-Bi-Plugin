# Regras de Maintenance

9 regras focadas em manutenibilidade de longo prazo do modelo — remoção de objetos órfãos, integridade referencial, descrições, tabelas isoladas, perspectivas vazias.

## Sumário

1. [Limpeza de objetos órfãos](#1-limpeza-de-objetos-órfãos)
2. [Integridade referencial](#2-integridade-referencial)
3. [Recursos vazios ou não-usados](#3-recursos-vazios-ou-não-usados)
4. [Tabelas isoladas](#4-tabelas-isoladas)
5. [Documentação do modelo](#5-documentação-do-modelo)

---

## 1. Limpeza de objetos órfãos

### 🟡 `UNNECESSARY_COLUMNS` — Remova colunas desnecessárias
**Escopo:** Colunas

**Problema:** Colunas ocultas que não são referenciadas em nenhum lugar (nenhuma medida, relacionamento, hierarquia, Sort By, RLS, OLS) são peso morto. Consomem memória, atrasam refresh e confundem quem mantém o modelo.

**Critério da regra:** coluna oculta + ReferencedBy vazio + não está em relacionamento, Sort By, hierarquia, RLS ou OLS.

**Correção:** Delete. A regra tem fix automático (`Delete()`).

**Cuidado:** a regra considera RLS e OLS. Mas não detecta referências em páginas de relatório (visuais) ou em modelos externos. Se a coluna aparece em visuais mas não está em medidas, pode dar falso positivo — valide antes de deletar em massa.

---

### 🟡 `UNNECESSARY_MEASURES` — Remova medidas desnecessárias
**Escopo:** Medidas

**Problema:** Medidas ocultas que não são referenciadas por outras medidas são candidatas a remoção. Se estão ocultas E ninguém usa, pra que existem?

**Critério:** Medida oculta + ReferencedBy = 0.

**Correção:** Delete. Mesma ressalva — se a medida é usada diretamente em visuais mas não em outras medidas, pode ser falso positivo.

**Boa prática:** antes de deletar em massa, exporte a lista de candidatas e valide com a equipe de negócio.

---

### 🔵 `REMOVE_DATA_SOURCES_NOT_REFERENCED_BY_ANY_PARTITIONS` — Remova data sources não usados
**Escopo:** Data sources (provider e structured)

**Problema:** Data sources configurados mas que nenhuma partição usa são dívida técnica — podem ter credenciais expostas, causar erros de gateway sem motivo, confundir quem vai fazer deploy.

**Correção:** Delete os data sources órfãos. A regra tem fix automático.

---

### 🔵 `REMOVE_ROLES_WITH_NO_MEMBERS` — Remova roles sem membros
**Escopo:** Model roles (RLS)

**Problema:** Role sem membro não aplica RLS a ninguém — está lá só por inércia.

**Correção:** 
- Se a role é placeholder e membros serão atribuídos no Power BI Service, documente isso (ou confirme que o fluxo é esse)
- Se é leftover de uma configuração antiga, delete

---

## 2. Integridade referencial

### 🟡 `FIX_REFERENTIAL_INTEGRITY_VIOLATIONS` — Corrija violações de integridade referencial
**Escopo:** Relacionamentos

**Problema:** Quando a fato tem valores que não existem na dim (ex.: ProdutoID 999 na fato, mas Produto 999 não existe em d_Produto), o Power BI cria um membro "(Em Branco)" automaticamente em slicers e visuais. Isso polui a experiência do usuário.

**Requer Vertipaq Analyzer** rodado (Vertipaq_RIViolationInvalidRows > 0).

**Correção (por ordem de preferência):**
1. **Na fonte:** adicione registros faltantes na dim, ou garanta no ETL que toda FK da fato existe na dim
2. **ETL defensivo:** use "Unknown Member" pattern — se a FK não tem correspondência, substitua pra um ID específico (ex.: -1) que representa "Desconhecido" e adicione esse registro na dim
3. **Filtro no modelo:** se a tabela tem referências inválidas conhecidas e irrecuperáveis, filtre no Power Query

**Referência:** [Vertipaq Analyzer: Relationships & RI (Enterprise DNA)](https://blog.enterprisedna.co/vertipaq-analyzer-tutorial-relationships-referential-integrity/)

---

## 3. Recursos vazios ou não-usados

### 🔵 `PERSPECTIVES_WITH_NO_OBJECTS` — Perspectivas sem objetos
**Escopo:** Perspectivas

**Problema:** Perspectiva vazia é inútil — serve pra filtrar a visão do modelo, mas sem nenhum objeto dentro, ela mostra nada.

**Correção:** Delete a perspectiva. Fix automático disponível.

**Contexto:** Perspectivas são usadas em modelos Tabular complexos para dar "visões" diferentes do mesmo modelo a diferentes grupos de usuários (ex.: Financeiro vê só tabelas financeiras). Em Power BI Desktop elas podem ser definidas mas não aparecem na UI — são mais usadas via XMLA/Tabular Editor.

---

### 🟡 `CALCULATION_GROUPS_WITH_NO_CALCULATION_ITEMS` — Calculation Groups sem items
**Escopo:** Calculation Groups

**Problema:** Calculation Group sem calculation items é só um placeholder. Não tem função no modelo e confunde o Field List.

**Correção:** Adicione os calculation items ou delete o calculation group.

**Contexto de uso:** Calculation Groups são usadas para criar "time intelligence seletor" (YTD, MTD, QTD, PY, PYTD aplicados a qualquer medida) ou alternância de moedas/unidades. Se você criou um mas não adicionou items, provavelmente esqueceu de finalizar.

---

## 4. Tabelas isoladas

### 🔵 `ENSURE_TABLES_HAVE_RELATIONSHIPS` — Garanta que tabelas tenham relacionamentos
**Escopo:** Tabelas

**Problema:** Tabela sem nenhum relacionamento está desconectada do resto do modelo. Pode ser intencional (ex.: tabela de parâmetros, tabela de configuração) mas mais frequentemente é erro de modelagem.

**Correção:**
- Se é dimensão: crie o relacionamento com a fato
- Se é fato isolada: ela precisa se ligar à calendário e dimensões
- Se é legitimamente desconectada (parâmetro, disconnected slicer): adicione uma descrição dizendo isso e esconda do Report View se for só para parâmetro interno

---

## 5. Documentação do modelo

### 🔵 `OBJECTS_WITH_NO_DESCRIPTION` — Objetos visíveis sem descrição
**Escopo:** Tabelas, medidas, colunas, calculation groups

**Problema:** Objetos visíveis para o usuário final (em slicers, tooltips no Power BI Desktop, etc.) sem descrição deixam o usuário no escuro sobre o que cada item significa.

**Correção:** Preencha descrições em tudo que for visível. Dicas:
- Medidas: incluir a fórmula de negócio em linguagem simples + unidade (ex.: "Soma da receita bruta em R$, não inclui impostos")
- Colunas: incluir origem do dado (ex.: "Código do cliente, FK com d_Cliente[ClienteID]")
- Tabelas: incluir granularidade e finalidade (ex.: "Fato de vendas, 1 linha por item de pedido")

**Dica avançada:** o Tabular Editor + Best Practice Analyzer tem script pra gerar descrições em batch via AI. Também dá pra criar um Data Dictionary automatizado a partir das descrições.

**Referência:** [Data Dictionary in Power BI (Elegant BI)](https://www.elegantbi.com/post/datadictionary)

---

## Fluxo recomendado de manutenção

Ao rodar auditoria focada em Maintenance, siga essa ordem:

1. **Identificar órfãos** → lista de colunas/medidas candidatas a remoção (com validação humana antes de deletar)
2. **Checar integridade referencial** → se modelo tem violações, priorizar ETL
3. **Remover o que é seguro** → data sources órfãos, roles vazias, perspectivas vazias
4. **Documentar o que fica** → preencher descrições nos objetos visíveis
5. **Validar tabelas isoladas** → confirmar se é design ou erro

Essa é uma auditoria que se repete trimestralmente ou semestralmente — não é "one-shot". Modelos em evolução acumulam dívida de manutenção rapidamente.
