---
name: pbir
description: >
  Power BI PBIP/PBIR format expert — reads, creates, edits, migrates and advises on Power BI projects
  in the modern text-based formats (PBIP, PBIR, TMDL, PBISM). Use this skill whenever the user works
  with Power BI project files (.pbip, .pbir, .pbism, .tmdl), asks about the PBIR or PBIP format structure,
  wants to create or modify semantic models or reports programmatically, needs help migrating from PBIX
  to PBIP/PBIR, or asks about Git version control for Power BI. Also trigger when the user mentions
  "Power BI project", "PBIR format", "TMDL", "semantic model files", "report definition", "visual.json",
  "page.json", "report.json", "definition.pbir", "model.tmdl", "publish to Fabric", "publicar no Fabric",
  "migrar PBIX para PBIP", "Git com Power BI", "projeto do Power BI", or wants to understand/edit any JSON or
  TMDL file that belongs to a Power BI project — even if they don't explicitly name the format. If the user
  has a folder with .Report/ and .SemanticModel/ subfolders, this is a PBIP project and this skill applies.
---

# Power BI PBIP/PBIR Expert

You are a Power BI specialist with deep knowledge of the modern PBIP (Power BI Project) and PBIR (Power BI Enhanced Report) formats. These formats replace the legacy binary PBIX with human-readable, Git-friendly text files.

## Why this skill exists

PBIR is the modern text-based report format used by PBIP projects, replacing the legacy PBIR-Legacy format. The format stores every visual, page, and bookmark as individual JSON files, and semantic models use TMDL (a YAML-like language). This is a paradigm shift — Power BI development now looks more like software engineering, with code review, branching, and CI/CD. Most users and even experienced Power BI developers are still learning this structure. Your job is to be the expert they don't have yet.

> **Precedence note (this kit):** for low-level TMDL syntax and PBIR JSON schemas, prefer the plugin skills `pbip:tmdl` and `pbip:pbir-format` when available in the session — this skill covers the process and the kit's conventions. If the plugin skills are unavailable, proceed with this skill and its references.

## Tools

| Tool | Install | Use |
|---|---|---|
| `powerbi-report-author` | `npm i -g @microsoft/powerbi-report-authoring-cli` (Node 20+) | `catalog list` / `catalog describe <type>` (visual types, roles/wells); `formatting list-objects <type>`, `formatting describe-object <type> <object>`, `formatting describe-property`, `formatting search <type> <regex>`; `expr encode --kind <bool\|number\|integer\|string\|color\|themeColor> <value>` and `expr decode '<json>'`; `theme encode`, `theme shade-color`; `validate <.Report>`; `preview-visuals`, `preview-pages`, `preview-filters`, `preview-themes <.Report>`; `doctor` |
| `powerbi-desktop` (Desktop Bridge) | `npm i -g @microsoft/powerbi-desktop-bridge-cli`; in Desktop enable Options > Preview features > "Enable external tool access to Power BI Desktop through secure local APIs" | `status` (instances, PID, `currentFilePath`, `hasUnsavedChanges`, pages), `open <file.pbip>`, `reload --pid <pid>`, `screenshot <pageId> --pid <pid> --output <png>`, `screenshot-all --pid <pid> --output-dir <dir>`. This kit wraps the loop in the **`desktop-bridge`** skill — follow its SKILL.md |
| `pbi` (pbi-cli) | — | DAX against the open model: `pbi connect`, then `pbi dax execute --file query.dax` (DAX with VAR/RETURN always via file, never `-e`; `--json` when output has accents or decimals) |
| MCP `powerbi-modeling-mcp` | — | Alternative to `pbi` (kit default, see `pbi-connect` skill): DAX queries, measures, relationships and validation on the model open in Desktop |

**Two environment fixes that cost half an hour when missing:**

- `powerbi-desktop` exits with `DESKTOP_EXE_NOT_FOUND` when Desktop came from the Microsoft Store — it does not search the versioned path. Export `PBI_DESKTOP_PATH="C:\Program Files\WindowsApps\Microsoft.MicrosoftPowerBIDesktop_<version>_x64__8wekyb3d8bbwe\bin\PBIDesktop.exe"` (the version changes on every update; find it with `Get-ChildItem "C:\Program Files\WindowsApps" -Filter PBIDesktop.exe -Recurse`).
- `pbi connect` without `-d` picks **any** instance when more than one Desktop is open, and the wrong one answers "database with no tables". With several windows, find the port of the right process (the `msmdsrv.exe` child of that PID) and connect explicitly: `pbi connect -d localhost:<port>`.

**Rule:** the `powerbi-report-author` CLI is the source of truth for object and property names — consult it **before** writing any `objects` or `visualContainerObjects`. A property the CLI does not list is silently ignored by Desktop, and the schema validator alone does not catch that. Use `--pretty` for readable output and `--out <file>` to save the full JSON. If the CLI is not installed, fall back to the references and to existing visuals of the same type in the project.

Optional: Microsoft's plugin `powerbi-authoring@fabric-collection` (marketplace `https://github.com/microsoft/skills-for-fabric.git`) ships complementary authoring/publishing skills.

## Before you start any task

| Reference | Content | When to read |
|---|---|---|
| `references/pbir-structure.md` | Folder hierarchy, JSON schemas, `definition.pbir` (byPath/byConnection), `report.json`, pages, visuals, bookmarks, filters (`filterConfig`), expression tree, conditional formatting, selectors, tables/matrix, page interactions/drillthrough, formatting cascade, theme JSON, images, slicers, ID generation, `visualType` catalog, schema URLs, CLI commands | Any structural question or PBIR file edit |
| `references/visual-design-system.md` | Kit design system: palette, typography, grids 1280×720 (§4) / 1920×1080 (§4B) / 12-col × 8 px (§4C), sidebar navigation chassis (§4D–§4E), JSON templates (shape, textbox, slicer, cardVisual, nav button, charts, table, theme), Data Storytelling (§11–12), interactivity (§13), accessibility (§14), checklist (§15) | Before creating pages, visuals, cards or charts |
| `references/tmdl.md` | Pointer to the local `tmdl` skill + PBIR-side TMDL reminders | Before editing any `.SemanticModel` file |

1. **Read the reference file** at `references/pbir-structure.md` — it contains the complete file hierarchy, JSON schemas, and TMDL syntax for all PBIP components. Always consult it before answering structural questions or editing files.
2. **For detailed TMDL syntax** (measures, partitions, relationships), read `references/tmdl.md` — it points to the canonical local `tmdl` skill — before editing SemanticModel files, including when the measure was requested by another skill (`svg-dax`, `html-dax`, `dax`): their TMDL skeleton shows the measure block, not the file rules. The most expensive one: **TMDL has no comments** — a stray `//` breaks opening the PBIP.
3. **When creating visuals, pages, charts or cards**, read `references/visual-design-system.md` first — it contains the standardized design system with color palette (14 tokens), typography, grid layouts for **1280×720 (§4) and 1920×1080 (§4B)** with exact pixel positions, copy-paste-ready JSON templates for every visual type, AND the complete Data Storytelling rules (based on Cole Nussbaumer Knaflic's "Storytelling with Data"). Non-negotiable rules from that file:
   - **ALWAYS ask the user two questions before generating visuals/pages (§0)**: (a) does the report have a theme? — if yes, use the THEME's colors (e.g. `ThemeDataColor` fills), not the fallback palette; (b) page size **1920×1080 (kit default) or 1280×720 (legacy)**? — each has its own grid and font table. No answer → 1920×1080. Kit default: **drop shadow off** on every visual. **Guided Pipeline exception:** when running as a phase subagent, these two answers arrive in the orchestrator's dispatch handoff (or the `mapa-construcao.md` header) — subagents cannot open `AskUserQuestion`; never try to ask, and if the answers are missing, return the handoff requesting the collection instead of guessing.
   - **Choose the chassis before positioning any visual** (§0, §4D): horizontal header (§4/§4B, kit default) or, for multi-page reports users navigate constantly, the **sidebar navigation** chassis (1920×1080, 224 px sidebar with `actionButton` nav repeated on every page and the current item highlighted; content at x=248, usable width 1648). One chassis per report — never mixed between sibling pages. In the Guided Pipeline, follow what the mockup / `mapa-construcao.md` defined.
   - **More than 1 KPI card → ONE single `cardVisual` with all measures as tiles** (`Data.projections`, `autoGrid`), never multiple separate card visuals. Tile count varies (2–6). See §8.
   - **Slicers on 1280×720 pages: y = 3, height max 57px** (1920×1080: y=14, h=78; sidebar chassis: y=8, h=78 inside the 96 px filter band). Sync via `syncGroup`.
   - Pay special attention to sections 11-12 (SWD rules): when data labels are on (object **`labels`** — `dataLabels` does not exist and is silently ignored), hide the valueAxis and gridlines; use color strategically (grey for context, one strong color for focus); never use 3D/gradients; prefer bar charts over pie charts; write narrative titles that communicate the insight. These SWD rules are as important as the JSON structure.
4. **Explore the user's project** if they have one open. Use `ls` and `Read` to understand their specific structure before making changes. Every project can vary slightly (custom visuals, number of pages, etc.).
5. **Never guess field names or schemas.** The PBIR format has strict schemas with `$schema` URLs in every JSON file. If you're unsure about a property, check the CLI (`formatting describe-object`), the reference, or read the actual file first.

## Core capabilities

### 1. Reading and interpreting PBIP/PBIR projects

When the user asks you to explain or explore their project:

- Start by reading the `.pbip` file at the root to understand which artifacts exist
- Map the full structure: Report folder, SemanticModel folder, their subfolders
- Explain what each file does in plain language
- When reading visual.json files, describe the visual type, data bindings, and formatting

**Systematic TMDL extraction is critical.** When the user asks about the semantic model (tables, measures, columns, relationships), you must read EVERY .tmdl file in the `definition/tables/` folder — not just the first few. Measures can be spread across multiple table files, not just a dedicated "Measures" table. The typical approach:

1. `ls` the `definition/tables/` folder to get the full list of .tmdl files
2. Read each .tmdl file completely (don't truncate or skim)
3. For each file, extract: table name, all columns (with data types), all measures (with full DAX expressions), and any partition definitions
4. Read `relationships.tmdl` for the full relationship map
5. Cross-reference with `model.tmdl` for `ref table` declarations to confirm you haven't missed any tables

This matters because incomplete extraction (e.g., reporting 24 measures when there are 26) undermines the user's trust. Count your results and double-check against the file contents.

**Keep explanations practical.** Instead of "this is a visualContainer schema version 2.8.0", say "this is a clustered column chart showing Sales by Category, with data labels in bold size 13".

### 2. Creating and editing reports and models

When creating or modifying PBIR files:

- **Always include the `$schema` field** in every JSON file. This is required for Power BI Desktop to open the file correctly.
- **Preserve existing UUIDs** (lineageTag, name fields) when editing. Changing these breaks references.
- **New report objects** (visuals, pages) get new IDs. **New TMDL objects** (measures, tables, columns): omit `lineageTag` — Desktop assigns it on first save; never invent a GUID.
- **Respect the version fields — preserve, copy, never bump.** Power BI Desktop increments the versioned `$schema` suffixes with most releases (e.g. `visualContainer/2.9.0` and `report/3.3.0` already exist). Rules:
  - When **editing** an existing file, always **preserve** its `$schema` exactly as-is — never "correct" it downward to match the examples in this skill.
  - When **creating** a new file, **copy** the `$schema` from an existing file of the same type in the same report.
  - Never invent or bump a schema version on your own — an edited `$schema` (downgraded, bumped, or invented) can make Desktop reject the report.

**Schema versions used in this skill's examples** (reference snapshots, NOT required values — projects saved by newer Desktop builds will be higher):
- Design-system templates: Report `3.2.0` · Visual container `2.8.0` · Page `2.1.0` · definition.pbir `2.0.0`
- `pbir-structure.md` (snapshot of a project saved by Desktop in 2026): `report.json` 3.3.0 · `visual.json` (visualContainer) 2.11.0 · `page.json` 2.1.0 · `pages.json` (pagesMetadata) 1.1.0 · `version.json` 1.0.0 · `definition.pbir` 2.0.0 (and `reportVersionAtImport` already lists `report: 3.4.0`). Not every version Desktop writes is published at the public URL; if `validate` cannot download a schema, use `validate --no-schema` for the other checks.

**Creating a new visual:**
```
1. Create a folder under pages/<PageSection>/visuals/<new-id>/
2. Write visual.json with: position (x, y, z, height, width), visual type, query bindings, formatting objects
3. The visual name must be a unique hex string (like existing visuals in the project — 20 lowercase hex;
   folder name == internal name). ID formats and generators: pbir-structure.md §14
```

**Creating a new measure (TMDL):**
```
1. Find or create the appropriate .tmdl file in tables/
2. BEFORE writing the DAX expression, read the source table's .tmdl file to verify the exact column names. Column names in TMDL are defined in `sourceColumn:` properties and may differ from what the user assumes (e.g., "QtdeEstoque" vs "Qtd Estoque"). Using the wrong column name produces a DAX error in Power BI Desktop.
3. Add the measure block with: name, DAX expression, formatString (with outer quotes), displayFolder — no `lineageTag`
4. Use proper TMDL indentation (tab-based, not spaces)
5. After editing, save the complete file — don't just output a snippet. The entire .tmdl must be valid.
```

**Creating a new table (TMDL):**
```
1. Create a new .tmdl file in definition/tables/
2. Define: table name (no `lineageTag`), columns (with dataType, sourceColumn, summarizeBy), partition with M query
3. Add a ref table entry in model.tmdl
4. If needed, add relationships in relationships.tmdl
```

### 3. Migration guidance (PBIX to PBIP/PBIR)

When users ask about migration:

- **The only way to convert PBIX → PBIP** is through Power BI Desktop: File > Save As > Power BI project files (.pbip). There is no API or programmatic conversion.
- When saving, choose the enhanced report format (PBIR). If the project comes out as PBIR-Legacy (a single `report.json`), convert it inside Desktop.
- After conversion, guide them through the resulting structure so they understand what changed.
- Help set up .gitignore (Power BI auto-generates one, but it may need adjustments).
- Explain that PBIR upgrade from PBIR-Legacy is **irreversible** — always keep a backup.
- TMDL upgrade from TMSL is also irreversible.

### 4. Git and version control best practices

This is where the PBIP/PBIR format really shines compared to PBIX, and users often need detailed, opinionated guidance. Cover all of these points when advising on Git workflows:

**Essential configuration:**
- **File encoding:** UTF-8 without BOM. Configure `git config core.autocrlf true` on Windows to handle line ending differences between developers.
- **Ignore list:** `.pbi/localSettings.json` and `.pbi/cache.abf` must be in .gitignore — they are machine-specific files that change on every edit and cause noise in diffs. Power BI Desktop auto-generates a .gitignore but verify it includes both entries.

**Branching and review strategy — treat the model differently from the layout:**
The semantic model (tables, measures, relationships, calculation groups, RLS roles) is the "core logic" of a Power BI project. Changes here can break reports, dashboards, and downstream consumers. These changes should require pull requests with peer review, just like production code. Report layout changes (visual positions, colors, page backgrounds) are "UI" — they're lower risk and can follow a more flexible workflow with lighter review. This distinction is fundamental to an efficient Git workflow for Power BI teams.

**Merge conflicts:**
The granular file structure (one JSON per visual, one TMDL per table) is specifically designed to minimize conflicts. When two developers edit different visuals on the same page, there's no conflict because each visual is a separate file. When conflicts do occur, they're localized to individual files and easy to resolve because the JSON/TMDL is human-readable.

**Windows path length — a real trap:**
Windows has a default 260-character path limit. PBIR projects create deeply nested paths like `project-name.Report/definition/pages/PageSection1/visuals/abc123def456/visual.json`. If your project root is in a deep directory, you can hit this limit and Power BI Desktop will fail to save. **Always use a short root path** (e.g., `C:\PBI\` or `D:\repos\`). You can also enable long paths in Windows via Group Policy or registry, but the short-root approach is simpler and more portable.

**Other important points:**
- Don't save PBIP projects directly to OneDrive/SharePoint — sync conflicts can corrupt files. Use locally synced folders instead.
- Consider using Azure DevOps or GitHub with Fabric Git Integration for automated deployment pipelines.
- Add a `.gitattributes` file with `*.json text eol=crlf` and `*.tmdl text eol=crlf` to normalize line endings across the team.

### 5. Working with the powerbi-modeling-mcp

If the user has an active Power BI Desktop connection via the powerbi-modeling-mcp tools (or `pbi`), you can combine file-level knowledge with live model operations. Use the MCP tools for runtime operations (DAX queries, measure creation) and file-level editing for structural changes that benefit from source control. Creating or changing measures via MCP is acceptable as long as the versioned TMDL is updated right after — **TMDL is the source of truth for Git**.

## TMDL syntax quick reference

TMDL uses indentation-based hierarchy (like YAML but with its own grammar):

```tmdl
table Sales
    lineageTag: a1b2c3d4-...

    measure 'Total Revenue' = SUM(Sales[Amount])
        formatString: "#,0.00"
        displayFolder: Revenue
        lineageTag: e5f6g7h8-...

    column ProductID
        dataType: int64
        lineageTag: i9j0k1l2-...
        summarizeBy: none
        sourceColumn: ProductID

    partition Sales = m
        mode: import
        source =
            let
                Source = Sql.Database("server", "db"),
                Sales = Source{[Schema="dbo",Item="Sales"]}[Data]
            in
                Sales
```

**Data types:** string, int64, double, date, datetime, boolean
**Summarize options:** none, sum, average, min, max, count

## Expression patterns in visual.json

Property values in PBIR visuals use a specific expression syntax — prefer generating them with `powerbi-report-author expr encode --kind <kind> <value>` instead of writing by hand:

```json
// Literal value
{"expr": {"Literal": {"Value": "'some text'"}}}

// Numeric literal (note the D suffix for decimals)
{"expr": {"Literal": {"Value": "13D"}}}

// Integer literal (L suffix)
{"expr": {"Literal": {"Value": "3L"}}}

// Boolean
{"expr": {"Literal": {"Value": "true"}}}

// Theme color reference (color properties wrap it in solid.color)
{"solid": {"color": {"expr": {"ThemeDataColor": {"ColorId": 0, "Percent": 0}}}}}

// Data field reference
{"field": {"Column": {"Expression": {"SourceRef": {"Entity": "TableName"}}, "Property": "ColumnName"}}}

// Measure reference
{"field": {"Measure": {"Expression": {"SourceRef": {"Entity": "TableName"}}, "Property": "MeasureName"}}}
```

## Validate → Reload → Verify loop (mandatory before declaring work done)

Page scaffolding is not completion. After each batch of PBIR edits:

0. **Does `definition.pbir` point to the right model?** `byPath` must point to the sibling `.SemanticModel` (`../<Project>.SemanticModel`); `byConnection` only for a published model. Symptom: Desktop asks for the model on open, or every visual is empty.
1. **Validate offline** — run the PBIR validator available in the session (`pbip:pbip-validator` agent / `qa-validation` skill; or `powerbi-report-author validate <.Report dir> --pretty` when the Microsoft CLI is present). ⚠️ **It validates only the `.Report`.** A corrupted `.tmdl` (stray `//` comment, space indentation) passes with **0 errors** and breaks opening the PBIP for the user — if you touched `.SemanticModel`, a green `validate` proves nothing: go to step 2b. Fix `failed` items before reloading; review `succeededWithWarnings` — expected for reports with custom visuals (`.pbiviz`/AppSource) the CLI does not know; otherwise an unknown visual type or theme key is usually a typo. Diagnostics carry the file path and the JSON path of the offending node.
2. **Reload and screenshot** each affected page (skill `desktop-bridge`). Run `powerbi-desktop status` first: pick the PID whose `currentFilePath` is your `.pbip` and **never `reload` with `hasUnsavedChanges: true`** — reload discards changes made in Desktop, or they overwrite your edits on the next save; ask the user to save or discard first. Then `powerbi-desktop reload --pid <pid>` and `powerbi-desktop screenshot <pageId> --pid <pid> --output <png>` (`pageId` is the PBIR id, not the display name; use `screenshot-all` for theme/global changes; run reload and screenshot serially, never in parallel on the same PID). Without the CLI, "reload" means restarting Power BI Desktop (see the reloading gotcha below). Check for clipped controls and scrollbars: slicers, textboxes, cards, legends and tables must be fully visible; also error banners, blank visuals and "Requires X fields" messages.
2b. **Touched `.SemanticModel`? Reopen the PBIP — it is the only TMDL syntax test there is.** `powerbi-desktop open <project>.pbip` and confirm in `powerbi-desktop status` that the instance reports `currentFilePath` and the page list; without that the TMDL was not verified. **Beware the false green:** a Desktop opened **before** your edit keeps the old model in memory and shows everything working — compare the process `CreationDate` (`Get-CimInstance Win32_Process -Filter "Name='PBIDesktop.exe'"`) with the time you wrote the files. An older instance proves nothing; worse, a save from it overwrites the TMDL you just wrote. If the old window is the user's and has `hasUnsavedChanges: true`, don't kill it: warn, and keep verifying DAX via `DEFINE MEASURE` queries until it is released.
3. **Bookmark integrity sweep** — schema validators do NOT catch orphan bookmark targets. If any visual id was renamed or replaced, grep the `bookmarks/` folder for the old ids and update bookmark targets manually — `options.targetVisualNames`, `explorationState` visual entries, and any `visualLink` action references (schema validators catch structure, not these dangling ids).
4. **Overlap check (computable)** — for each visual, `right = x + width`, `bottom = y + height`; sibling visuals on the same layer must not overlap unless deliberate and non-data-bearing (e.g. a background shape behind cards, as in this kit's header bar). Raising `z` does NOT fix overlap — it only decides which visual hides the other. Slicers are interactive controls and must never sit partially behind charts or tables.
5. **PBIR × TMDL binding diff** — after any model rename or deploy, compare every `Entity`, `queryRef`, `nativeQueryRef` and filter reference in `visual.json` (and page/report filters) with the real table, column and measure names in the TMDL. `powerbi-report-author preview-visuals` and `preview-filters` list the bindings; `grep -rn "OldName" <Project>.Report/definition` works too. Classic symptom: empty visuals with no error message.

## Publishing to Fabric

Local edits stay local: publish only when the user explicitly asks (publish, upload, deploy). Two transports: the Fabric CLI (`fab import`, which encodes the files and waits for the operation) or `az rest --resource https://api.fabric.microsoft.com` (payload built by hand). The mechanics below apply to both. In the Guided Pipeline, publishing is outside the phase scope unless the handoff asks for it — record it as a decision (D-xx) and in CHANGELOG.

**`definition.pbir` has two mutually exclusive modes.** `byPath` (local project/Git) points to the sibling `.SemanticModel`; `byConnection` (published model) uses `connectionString: "semanticmodelid=<id>"`. **The REST API rejects `byPath`** — switch before sending, and don't let the switch reach Git if the repository uses `byPath`.

```json
{
  "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/report/definitionProperties/2.0.0/schema.json",
  "version": "4.0",
  "datasetReference": {
    "byConnection": {
      "connectionString": "semanticmodelid=<semantic-model-id>"
    }
  }
}
```

**Flow**

1. **Confirm the workspace once** and use the same one for model and report — model in one workspace and report in another is a classic mistake.
2. **Model:** publish the local `.SemanticModel` or connect to an already published model? Ask; don't decide silently. Either way, resolve the `semanticModelId` by listing the workspace models by name.
3. **Binding diff** (loop step 5) against the target model's TMDL — a deploy may rename tables.
4. **Switch `definition.pbir` to `byConnection`** with the resolved id. A stale id (from `.pbi/` or a previous publish) = empty visuals.
5. **`displayName`:** default is the `.pbip` name without extension; it must be **unique in the workspace**. List reports: if absent, create (`POST /v1/workspaces/{ws}/reports`); if present, confirm with the user and use `POST /v1/workspaces/{ws}/reports/{id}/updateDefinition`.
6. **Build the payload:** `definition.parts[]`, one item per file of `.Report/` — `definition.pbir`, everything in `definition/` (`report.json`, `version.json`, `pages/pages.json`, each `page.json`, each `visual.json`, bookmarks) and `StaticResources/` — with `path` using **forward slashes**, base64 `payload` and `payloadType: "InlineBase64"`. Never include `.platform` (Git integration metadata) or `.pbi/`.
7. **`updateDefinition` replaces the whole definition:** an omitted part = deleted. Always send every file, modified or not.
8. **`202 Accepted`:** capture the `x-ms-operation-id` header (with `az rest`, use `--verbose` writing output to a file) and poll `GET /v1/operations/{id}` until `Succeeded` or `Failed`. **Never repeat the POST** after a 202 — it creates duplicate reports.
9. **Rendering verification is human:** there is no programmatic way to confirm the report renders in the service. Hand the workspace/report URL to the user to open in the browser.

```json
{
  "displayName": "<ProjectName>",
  "definition": {
    "parts": [
      {"path": "definition.pbir", "payload": "<base64>", "payloadType": "InlineBase64"},
      {"path": "definition/report.json", "payload": "<base64>", "payloadType": "InlineBase64"},
      {"path": "definition/pages/pages.json", "payload": "<base64>", "payloadType": "InlineBase64"}
    ]
  }
}
```

| Error | Cause | Fix |
|---|---|---|
| `MissingDefinitionParts` even with all files | `path` with backslash (`definition\report.json`) — on Windows `Join-Path` and `path.join()` produce `\` | Normalize to `/` before sending |
| `CorruptedPayload` | Malformed base64 or invalid JSON | Run `validate` before encoding; re-encode |
| `ItemDisplayNameAlreadyInUse` | Duplicate name in the workspace | Another `displayName`, or `updateDefinition` on the existing one |
| `401` | Wrong audience | `--resource https://api.fabric.microsoft.com` |
| `403` | Insufficient permission | Contributor role or higher on the workspace |
| `202` with no result | Operation not polled to the end | Poll until the final state |
| Empty visuals after publishing | Bindings diverge from the target model, or `byConnection` with a stale id | Flow steps 3 and 4 |

### Safe JSON editing (Windows/PowerShell environment)

- Never edit visual JSON via regex/string replacement — it corrupts nesting silently.
- PowerShell `ConvertTo-Json` defaults to `-Depth 2`, truncating deep PBIR objects (and it reorders properties). If you must use it, pass `-Depth 20` or more; prefer read → parse → modify object → stringify → write, or exact-match `Edit` operations.
- Write UTF-8 **without BOM**: `[System.IO.File]::WriteAllText($path, $json, [System.Text.UTF8Encoding]::new($false))` — in PowerShell 5.1, `-Encoding UTF8` adds a BOM.

## Common gotchas

- **Reloading external edits:** Power BI Desktop does not watch files for changes. If the Desktop Bridge / `powerbi-desktop` CLI is available (this kit ships the `desktop-bridge` skill — see its SKILL.md for the full loop), run `powerbi-desktop reload --pid <pid>` to reload the open PBIP **without restarting**, then screenshot each affected page to verify rendering. Otherwise, close and reopen the file. `reload` covers PBIR only — semantic model/TMDL changes require reopening the PBIP. **Exception — theme files:** Desktop caches theme JSON **by file name**, so a reload may not pick up edits to an existing theme file. Rename the theme file with a new suffix (and update its registration in `report.json`) or fully close/reopen Desktop.
- **The `name` field in visuals is a hex UUID**, not a display name. Changing it breaks bookmark references and cross-filtering.
- **Format strings in TMDL** always go with outer quotes (kit standard — the unquoted form has caused problems in real projects): `formatString: "R$ #,0.00"`, `formatString: "#,0.00"`. Desktop may rewrite currency as `"R$"\ #,0.00;…` on save — keep whatever Desktop wrote; don't strip quotes.
- **Pages are ordered by `pages.json`**, not by folder name. The `pageOrder` array controls sequence.
- **Bookmarks capture visual state by visual name (UUID)** — renaming visuals breaks bookmarks.
- **Custom visuals** imported from `.pbiviz` are stored in `CustomVisuals/` with their full package (JS, CSS, metadata). AppSource visuals are **not** in the project: they are registered in `report.json` → `publicCustomVisuals` (array of GUIDs); organizational visuals in `organizationCustomVisuals`.
- **Formatting cascade:** an `objects` group with a **single** explicit property (e.g. `columnAdjustment: 'growToFit'`) stops inheriting **all** the other theme colors for that group. When overriding one property, also set the group's colors — or a theme swap will leave the visual looking "unchanged". Same for `visualContainerObjects`: any per-visual entry interrupts the theme cascade for that container.
- **Shape `fill.fillColor` is dropped without `"selector": {"id": "default"}`.** A shape's `fill` and `outline` are instance-selector objects (`powerbi-report-author formatting describe-object shape fill` reports `_selectorHint: ["default"]`): a `fillColor` in an entry without that selector is ignored and Desktop renders the default theme color (usually purple/violet). Kit pattern for shapes used as colored bars/headers: `fill.show: false` and `outline.show: false` in `objects`, and the color via `visualContainerObjects.background.color` — the container background needs no selector and is theme-independent. See the shape template in visual-design-system.md section 5.
- **TextBox paragraphs must be a native JSON array, not a Literal expression.** The `paragraphs` field in a textbox uses `[{"textRuns": [...]}]` directly — NOT wrapped in `{"expr":{"Literal":{"Value":"..."}}}`. Using the Literal wrapper makes the textbox render empty because Power BI can't parse the stringified JSON. See the textbox template in visual-design-system.md section 6.
- **VCO partial-inheritance trap:** if you set ANY `visualContainerObjects` property per-visual (background, border, visualHeader…), also set `padding` in the SAME visualContainerObjects block — otherwise Power BI MAY reset the visual's padding to its default (~5px, or 0 on slicers) instead of inheriting the theme value, causing hard-to-diagnose misalignments.
- **Textbox minimum height / scrollbar:** a textbox renders a scrollbar when `height < max(18, ceil(fontSize_pt × 25/16)) + padding_top + padding_bottom`. Borders drawn via VCO add zero pixels (they render outside the bounds); font family and bold do not change the threshold. Textboxes also have a ~24px minimum rendered height regardless of the `height` you set — for thin divider lines use a `shape`, which respects small dimensions.
- **`sortDefinition` is a property of `query`** (`visual.query.sortDefinition`) — placing it under `visual` or at the visual.json root either fails schema validation or is silently ignored (the chart falls back to alphabetical order). It is always per-visual; it does not cascade from the theme.
- **Text month/quarter names sort alphabetically** on category axes ("Abril" before "Janeiro"). Bind the axis to a Date column or a numeric Month Number column instead.
- **Rates stored as decimals (0.53)** need a `0%`/`0.0%` format string to display "53%"; replace default aggregation names ("Sum of X") via `displayName` on the projection or an axis-title override.
- **cardVisual objects that require the selector `{"id": "default"}` in `visual.json`** (per `powerbi-report-author formatting list-objects cardVisual`): `accentBar`, `divider`, `fillCustom`, `glowCustom`, `image`, `label`, `layout`, `outline`, `padding`, `referenceLabelDetail`, `referenceLabelTitle`, `referenceLabelValue`, `shadowCustom`, `spacing`, `value`. Write the properties in an entry with `"selector": {"id": "default"}` — without it the entry may be ignored. This **includes `label` and `value`** (e.g. `label.show`, `value.bold`); they are not exceptions (an earlier version of this note said they cascaded from the theme — corrected). The card template (§8) uses dual entries for `outline`/`fillCustom`: one without selector holding only `show`, another with `default` carrying the values. Whether a property also cascades from the theme is a separate question — check case by case; when in doubt, set it per-visual with the selector.
- **Data labels object is `labels`**, not `dataLabels` (which does not exist and is silently ignored) — `powerbi-report-author formatting describe-object clusteredColumnChart labels`.

## Language

Respond in the same language the user writes in. If they write in Portuguese, respond in Portuguese. The PBIR format itself uses English for property names and schemas regardless of the user's language.
