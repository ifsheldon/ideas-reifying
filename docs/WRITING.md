# Reifying Writing, Translation, and MDX Guide

This document defines the editorial voice, bilingual translation standards, and Markdown/MDX authoring conventions for [`reify.ing`](https://reify.ing/).
Visual layout, color tokens, typography, motion, and diagram styling are covered separately in [`DESIGN.md`](./DESIGN.md).

## 1. Editorial Voice and Collection Structure

Articles and column guides are written in a clear, direct, peer-to-peer engineering voice.
Remove mannered or ornate prose, avoid academic stiffness, and omit reader-irrelevant boilerplate such as "links verified on..." timestamps, editorial process notes, adaptation colophons, or duplicate section headings.

Content collections are validated in [`src/content.config.ts`](../src/content.config.ts) across four sections:

- **Ideas Reifying (`src/content/blog/`)**: Standalone essays on AI-native systems, Rust, WASM/WASI, HCI, and scientific computing. Each essay has a focused thesis, concrete systems or interaction examples, and a two-line summary in `description`.
- **South Face of Quantum Computing (`src/content/sfqc/`)**: Problem-first computer science monographs governed by three ground rules: _Problem first_ (start from something we want to do and cannot yet do), _The circuit or computation is the meaning_ (define every concept by what it computes), and _Names come last_ (attach physics names afterward and collect them in the Glossary).
- **RustWhy (`src/content/rustwhy/`)**: Question-driven Rust language design essays following a compact cadence: brief background, a direct short answer, and sub-questions backed by counterexamples or small Rust snippets. Keep the column name `RustWhy` untranslated in both Chinese and English text.
- **火星文 / Flash Point (`src/content/flash-point/`)** keeps the epigraph and one-line introduction in [`series.ts`](../src/data/series.ts).
  The [opening article](../src/content/flash-point/opening/) uses a first-person voice and a short summary in each language.
  The Chinese version starts with the two meanings of 火星.
  The English version starts with ignition and explains the Chinese title near the end.
  Give each original story its own slug and keep only the source language in that folder.
  Two independent stories can share the same `order` in their respective language editions.
  Keep the author's afterword and credits with the story.

## 2. Bilingual Parity and Translation Principles (`zh` and `en`)

Every essay and monograph maintains paired Simplified Chinese (`zh.md` / `zh.mdx`) and English (`en.md` / `en.mdx`) sources inside its slug directory (`src/content/<collection>/<slug>/`).

- **Idiomatic meaning over literal syntax**: Translate to sound natural in the target language (**信达雅 without translationese**). Do not translate word for word or mirror source-language clause order when the target language has a cleaner native phrasing or idiom (e.g., rendering `隔靴搔痒` as `leaves you scratching an itch`), provided every technical claim stays exact.
- **Technical synchronization**: Keep mathematical notation, variable names, code blocks, interactive figure references, `<Term>` IDs, `<dfn>` targets, and `<Cite>` keys aligned between `zh` and `en`.
- **Frontmatter & SEO copy parity**: Write natural, idiomatic `title`, `description`, and `lead` fields in each language rather than stiffly porting English syntax into Chinese or vice versa.

## 3. Chinese Prose Guidelines (`zh-CN`)

Write Chinese explanations the way a knowledgeable engineer talks through a proof or system design with a colleague: plainspoken, brisk, and concrete.

### Plain Connectors and Everyday Verbs

Avoid literary, classical, or stiffly bureaucratic wording when ordinary modern Chinese is clearer.

| Avoid (Overly Literary) | Prefer (Plain & Direct)          | Notes                                                       |
| ----------------------- | -------------------------------- | ----------------------------------------------------------- |
| 因此                    | 所以                             | Reserve `因此` sparingly; default to `所以`                 |
| 无需 / 不必             | 不用                             | Use `不用` for everyday procedural steps                    |
| 仅 / 仅限于             | 只 / 只限于                      | Example: `第 14 步只点到即止的非 CSS 码`                    |
| 称之为 / 称为           | 把它叫作 / 叫作                  | Matches explanatory South Face tone                         |
| 若非如此                | 如果答案不是确定性的             | Spell out conditions plainly instead of classical shorthand |
| 只字未露 / 一如 / 触动  | 什么也没透露 / 就像……那样 / 碰到 | Keep cause-and-effect prose conversational                  |
| 均为 / 皆为             | 都是                             | Prefer spoken copula `都是` over `均为`                     |
| 独自                    | 单独                             | Example: `暂存量子比特单独处于 \|+>`                        |
| 舍弃                    | 丢掉                             | Prefer concrete verbs like `丢掉信息`                       |
| 不可行 / 可行 / 即可    | 是错的 / 是对的 / 就行           | Direct judgment matches tutorial clarity                    |

### Eliminating English Calques and Awkward Syntax

- **No embedded English wh-clauses inside quotes**: Replace calqued phrases such as `不同的“哪些量子比特被翻转”` with natural Chinese noun phrases such as `不同的翻转位置组合`.
- **No dangling sentence-final `的`**: Never mirror English `those of ...` by ending a Chinese clause with an omitted head noun (`再运行相位奇偶部分的。` or `为相位奇偶部分的，`). Supply the full noun phrase (`再跑完相位奇偶部分的全部时间步`).
- **Break chains of `被` passives**: Turn multi-step passives (`第 0 步被改写、第 3 步被读取、在被改写的前一步被读取`) into active temporal clauses (`第 0 步先改写、第 3 步才读取`).
- **Keep verb-object collocations natural**: Never copy mismatched English verbs or omit required objects. Write `做 / 运行 / 完成这个校验` instead of `问一个校验`, `对应一个从……指向……的 CNOT` instead of `发一个 CNOT`, `读取校验结果` instead of `读校验`, and `把量子比特 0 翻转回来` instead of `撤销量子比特 0`.
- **Unpack stacked `的` modifiers**: Break sentences with three or four nested pre-nominal `的` clauses into short sequential clauses so the reader does not hold a long modifier stack in working memory.
- **Use accurate technical Chinese terms**: Translate `open repetition codes` as `开链重复码` (matching `循环重复码` / chains), and translate `proper colouring` explicitly as `保持着色合法` (so readers unfamiliar with graph theory do not read `正常` as "ordinary").
- **CJK typography note**: Keep section copy free of forced bold clutter; styling caps Chinese weights below `600` to keep strokes sharp (see [`DESIGN.md`](./DESIGN.md)).

## 4. English Prose Guidelines (`en`)

English prose should feel brisk, readable, and alert rather than dry or pompous.

- **Conversational clarity is welcome**: Plain, idiomatic expressions (such as `fix errors` or `whether it gets nothing, a bit flip, a sign flip or both`) are encouraged when they keep explanations lively and easy to read. Do not flatten warm conversational prose into heavy academic legalese.
- **Subject-verb semantics**: Keep subjects matching their verbs literally (`the reading reveals` and `asking it reveals nothing` instead of `the reading learns` or `asking it learns nothing`; `which circuit runs that check` instead of `which circuit asks that check`; `the parity of that same count m` instead of `counting the same m`).
- **Repeat elided verbs across parentheticals**: When a long modifying phrase sits between parallel clauses, repeat the verb for clarity (`Physicists call this a Pauli string, after the Pauli matrices X, Y, Z, and call an error that is a single flip pattern a Pauli error`), and match copula forms properly (`each |v><v| is, and therefore so is C = P_+ - P_-`, not `does`).
- **Anchor participles to their real grammatical subject**: Avoid dangling participles (`If we colour the Steane code's full Tanner graph at once` rather than `Coloured as one graph, the Steane code...`; `Running one part after the other takes...` rather than `Run one part after the other, it takes...`).
- **Punctuate multi-part lists with semicolons**: When items in a series already contain commas or relative clauses, separate top-level items with `;` and avoid ambiguous comma pauses after lead-ins (`Start with the second question:` instead of `Start with the second, which errors...`).
- **Use standard domain phrasing**: Prefer established textbook terms (`$n$-qubit matrix` rather than invented phrases like `full-register matrix`; `squared magnitude of its amplitude` rather than `squared size of its amplitudes`).

## 5. Punctuation, Markdown, and MDX Conventions

### Sentence Structure and Punctuation

- **No em dashes**: Never use em dashes (`U+2014`, single or doubled) anywhere in articles, titles, summaries, UI copy, or documentation. Use colons, semicolons, commas, or separate sentences instead.
- **No mid-sentence patchy parentheses**: Do not wedge explanatory mini-clauses inside parentheses in the middle of a sentence; weave them cleanly into the main clause. Short clarifying forms such as `(e.g., ...)`, `(i.e., ...)`, symbol reminders, and figure/section cross-references remain acceptable.
- **One sentence per physical line**: Keep each Markdown prose sentence on a single physical line so sentence-level `git diff` reviews stay clean (only split lines for lists, tables, blockquotes, display math, or code blocks).

### Math, MDX Components, and Assets

- **Changelogs** use one [`ChangelogEntry`](../src/components/editorial/ChangelogEntry.astro) per update, newest first.
  For a versioned release, use `<ChangelogEntry version="0.3.0" date="2026-12-25">`.
  For a blog update with only a date, use `<ChangelogEntry date="2024-10-09">`.
  Write a short update as a sentence or use a Markdown list with one change per item, leaving a blank line around the list.
  Put acknowledgements in `<Fragment slot="footer">…</Fragment>` inside the entry.
- **Math syntax**: Use `$...$` for inline math and fenced `$$ ... $$` blocks on their own lines for display math (`remark-math` and `remark-cjk-friendly` handle CJK spacing around `$`). Shared LaTeX macros live in [`src/lib/math/katex-macros.ts`](../src/lib/math/katex-macros.ts).
- **Unnumbered equations in numbered guides**: In columns with `numberEquations: true`, wrap unnumbered display equations inside `<div class="neq">` (or `<p class="neq">`).
- **QEC review notes**: Use `MarginNote` with the label `回顾` or `Review` and put the links to the original passages in `<p class="review-source">`.
  Give the relevant phrase, figure or table the same unique ID in both languages.
  Use `CollapsibleNote` for longer derivations and link to its ID so that direct visits open it.
- **Interactive & editorial primitives**: Import shared editorial components from [`src/components/editorial/`](../src/components/editorial/): `<Term id="g-...">`, `<dfn>`, `<Cite bib={...} keys={[...]} />`, `<References bib={...} />`, `<MarginNote>`, `<CollapsibleNote>`, plus custom figure components.
- **Step cross-references**: Keep non-breaking spaces (`U+00A0`) inside bilingual step links (`[第\u00a07\u00a0步](#step-7)`, `[Step\u00a07](#step-7)`) so step numbers do not wrap awkwardly across lines.
- **Figure captions & simulator copy parity**: Keep dual-language figure captions, state readouts, and script strings in Astro components (`src/components/diagrams/`, `src/components/sfqc/`) and TypeScript figure scripts (`src/scripts/diagrams/`, `src/scripts/sfqc/`) under the same idiomatic rules as body prose.
- **Image placement**: Store per-article raster images under `src/content/<collection>/<slug>/images/` and delete unused raster images once an inline SVG or Astro diagram component replaces them.
- **Article covers** for blog, RustWhy and Flash Point posts use `cover` for the social preview and `showCover: true` to display the same image above the body.
  Set `coverAlt` in each language to describe the image for screen readers and social previews.
