# AGENTS.md

Instructions and repository map for AI coding agents working in `reify.ing`.

## Project Overview

This repository builds **Reifying** (`https://reify.ing/`), a bilingual (`zh-CN` at `/`, `en` under `/en/`) static site combining the **Ideas Reifying** blog (`/ideas/`), interactive monographs in **South Face of Quantum Computing** (`/south-face-of-qc/`), **RustWhy** (`/rustwhy/`), and the science fiction column **火星文 / Flash Point** (`/flash-point/`).

- **Framework & runtime**: Astro (`^7.5`), MDX (`@astrojs/mdx`), strict TypeScript (`astro/tsconfigs/strict`, `@/*` -> `src/*`), managed with **Bun**.
- **Math & citations**: Build-time KaTeX (`remark-math`, `remark-cjk-friendly`, `rehype-katex`) and BibTeX/IEEE CSL citations (`@citation-js/*`).
- **Formatting & linting**: Biome (`2` spaces, `lineWidth: 120`), checking `.ts`, `.astro`, `.css`, `.json`, and `.md`.
- **Hosting & routing**: Static output in `dist/` deployed to Vercel (`build.format: "directory"`, canonical trailing-slash URLs, `trailingSlash: "ignore"` so slashless unmatched URLs render the custom `404` page in dev/preview), with permanent `308` subdomain redirects in [`vercel.json`](./vercel.json).

## Required Reading Before Editing

Do not guess visual conventions or editorial voice; read the matching guide first:

- **[`docs/DESIGN.md`](./docs/DESIGN.md)**: Mandatory before editing UI components, layouts, CSS tokens, themes, SVG diagrams, column backdrops, or page transitions. Defines the _Gallery White & Basalt Obsidian_ palette, three-way `light-dark()` theme pattern, CJK bold anti-blur cap (`<= 580`), two-elevation canopy layout, `1.4x` column index shell, footer pinning, filter diff animations, and two-button interactive simulator controls.
- **[`docs/WRITING.md`](./docs/WRITING.md)**: Mandatory before authoring, editing, or translating essays, column monographs, UI copy, or figure captions. Defines bilingual parity, plain conversational-technical Chinese vs translationese or stiff literary phrasing, brisk idiomatic English, zero-em-dash punctuation, one-sentence-per-line Markdown, and MDX conventions.
- **[`README.md`](./README.md)**: Route overview, `OPPO Sans 4.0` font subsetting command, `.well-known` build hook, and split licensing (`Apache-2.0` in [`LICENSE`](./LICENSE) for code, `CC BY-SA 4.0` in [`LICENSE-CONTENT`](./LICENSE-CONTENT) for written content and original media).

## Commands and Verification

Always use `bun` for JS/TS tasks and `uv` for Python scripts:

```sh
bun run dev        # Start local Astro dev server
bun run lint       # Run Biome checks across ts, astro, css, json, and md
bun run format     # Format repository files with Biome
bun run check      # Sync Content Layer and run Astro + TypeScript diagnostics
bun run build      # Build full static output, sitemap, and RSS into dist/
```

To rebuild `OPPO Sans 4.0` WOFF2 `unicode-range` slices after major CJK vocabulary updates:

```sh
OPPO_SANS_DIR=/path/to/OPPO_Sans_4.0 uv run --with fonttools,brotli python scripts/build-fonts.py
```

- Run targeted checks during iteration, then run `bun run lint && bun run check && bun run build` before any commit.
- Note on `.mdx` files: `biome.json` sets `ignoreUnknown: true`, so `.mdx` is skipped by `bun run lint` (running `bunx biome check` directly on an `.mdx` file exits 1). Validate `.mdx` changes with `bun run check` and `bun run build`.

## Repository Map

- `src/content/{blog,flash-point,rustwhy,sfqc}/<slug>/{zh,en}.{md,mdx}`: Content collections defined in [`src/content.config.ts`](./src/content.config.ts), with per-post raster media inside `images/` subdirectories and BibTeX sources in `refs.bib` / `refs.ts`.
  Translations share a slug. Independent Flash Point stories each have a distinct slug and a single source language.
- `src/data/`: Collection loaders (`posts.ts`, `column-posts.ts`, `sfqc.ts`), tag registry (`tags.ts`), and column metadata (`series.ts`).
- `src/i18n/ui.ts`: Canonical route builders and localized `UI_COPY`.
- `src/layouts/BaseLayout.astro` & `src/views/`: Shared page templates (`HomePage`, `SeriesIndexPage`, `EssayDetailPage`, `SfqcGuidePage`, `AboutPage`, `NotFoundPage`) mounted by thin route files under `src/pages/` and `src/pages/en/` (plus `src/pages/404.astro`).
- `src/components/`: Reusable shell primitives (`SiteHeader`, `SiteFooter`, `PageHeader`, `BackLink`, `TocRail`, `UpperCanopy`), column backdrops, `editorial/` MDX components, `diagrams/` essay figures, and `sfqc/` interactive monograph figures.
- `src/scripts/` & `src/styles/`: Modular client controllers (canopy transitions, page loader, View Transitions, TOC active tracking, filter diffing, simulators) and CSS token/component sheets.
- `src/lib/`: Schema.org JSON-LD & RSS builders (`seo/`), remark/rehype prose enhancements, KaTeX macros (`math/`), citation formatter (`citations.ts`), and build integrations (`build/`).

## Key Invariants and Pitfalls

- **Keep bilingual surfaces synchronized**: Update paired `zh` and `en` content, `UI_COPY`, figure captions, SEO metadata, and docs together. Never translate `RustWhy` into Chinese.
- **Sync client navigation with SSR `<head>`**: `src/scripts/navigation.ts` and `src/scripts/page-loader.ts` handle client-side page swaps; changes to `document.title` formatting or head metadata must be mirrored in both SSR (`BaseLayout.astro` + `src/views/`) and client swap scripts.
- **Import KaTeX CSS explicitly on math views**: Any view rendering math (such as `EssayDetailPage.astro` and `SfqcGuidePage.astro`) must `import "katex/dist/katex.min.css";` so static production builds match Vite dev styling.
- **Use three-way CSS theme selectors**: New light/dark CSS tokens must declare `@media (prefers-color-scheme: dark)`, `:root:has(> head > meta[name="color-scheme"][content="dark" | "light"])`, and `@supports (color: light-dark(white, black))` to avoid theme flash or JS lag.
- **Dev server Content Layer cache**: Frontmatter structures such as `toc` and `topSections` are cached in `.astro/data-store.json`. If frontmatter updates appear in `dist/` after `bun run build` but not in an already-running `astro dev` process, restart the dev server.
- **Git & deployment discipline**: Never create branches, commits, or pushes unless explicitly asked; group requested commits cleanly and never touch external Vercel projects outside the workspace target.
