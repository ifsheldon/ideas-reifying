# Reifying Design System

This document defines the visual, spatial, interactive, and component architecture rules for [`reify.ing`](https://reify.ing/).
For bilingual prose style, translation standards, and Markdown/MDX authoring conventions, see [`WRITING.md`](./WRITING.md).

## 1. Design Direction and Core Principles

The site follows a **Gallery White & Concrete Monumental** aesthetic modeled after architectural monographs and museum catalogues: quiet warm paper in light mode, matte basalt obsidian in dark mode, and thin structural hairlines instead of ornamental UI chrome.

- **Structure through restraint**: Rely on whitespace, alignment, subtle tonal surface steps (`--bg-surface`, `--bg-elevated`), and `1px` borders (`--hairline`, `--hairline-strong`). Avoid drop shadows, glassmorphism, decorative gradients on cards, or pill-heavy dashboards.
- **Content first, chrome quiet**: Controls stay muted (`--ink-muted`) until hovered or active, keeping long-form reading and technical diagrams at the visual center.
- **No reader-irrelevant boilerplate**: Never insert filler subtitles, "links verified on..." timestamps, editorial process notes, adaptation colophons, or redundant section headings inside a page (for example, do not place an inner "About" heading directly below "About Reifying").
- **Single-source primitives**: Prefer extending existing shared layouts, components, and CSS token layers over adding one-off styles or duplicate markup.

## 2. Brand, Naming, and URL Architecture

The site is consolidated on a single canonical origin, `https://reify.ing`, with directory-formatted output (`build.format: "directory"` in [`astro.config.mjs`](../astro.config.mjs), `trailingSlash: "ignore"` so slashless unmatched paths still render `404.html` cleanly) and permanent `308` redirects configured in [`vercel.json`](../vercel.json) from legacy subdomains (`www`, `ideas`, `blogs`, `thoughts`, `south-face-of-qc`, `rustwhy`, `ar`, `mr`, `xr`) and historical `/blog/*` paths.
Keeping every route on one origin ensures `localStorage` preferences (color scheme, locale hints, reading progress) remain synchronized across the entire site.

### Canonical Names and Navigation Mapping

All user-facing labels live in [`src/i18n/ui.ts`](../src/i18n/ui.ts) and [`src/data/series.ts`](../src/data/series.ts):

| Surface        | Chinese Route        | English Route           | Primary UI Label (zh / en)                           | Notes                                                            |
| -------------- | -------------------- | ----------------------- | ---------------------------------------------------- | ---------------------------------------------------------------- |
| Home Canopy    | `/`                  | `/en/`                  | `Reifying`                                           | Cover elevation with sculpture, tagline, links, and icon row     |
| Blog Stream    | `/ideas/`            | `/en/ideas/`            | `博客` / `Blogs`                                     | Canopy CTA uses `Ideas Reifying 博客` / `Blogs - Ideas Reifying` |
| SFQC Column    | `/south-face-of-qc/` | `/en/south-face-of-qc/` | `量子计算的南面` / `South Face of Quantum Computing` | Column index & interactive monographs                            |
| RustWhy Column | `/rustwhy/`          | `/en/rustwhy/`          | `RustWhy` / `RustWhy`                                | Keep `RustWhy` untranslated in Chinese UI and prose              |
| Flash Point    | `/flash-point/`      | `/en/flash-point/`      | `火星文` / `Flash Point`                             | Column index and links to individual articles                    |
| About          | `/about/`            | `/en/about/`            | `关于` / `About`                                     | License, acknowledgements, contact, and QR support               |

- **Header brand click target**: Clicking `Ideas Reifying` (`.brand` in [`SiteHeader.astro`](../src/components/SiteHeader.astro)) navigates to the blog stream (`/ideas/` or `/en/ideas/`), not back to the home cover canopy.
- **Document tab titles**: Every route and client-side navigation transition (`src/scripts/navigation.ts`, `src/scripts/page-loader.ts`) must keep `document.title` synchronized with the page's canonical format:
  - Home canopy: `Reifying`
  - Blog index: `Ideas Reifying | Reifying`
  - Blog essay (`EssayDetailPage.astro`): `<Essay Title> | Ideas Reifying`
  - Column index (`SeriesIndexPage.astro`): `<Column Title> | Reifying`
  - Column article (`EssayDetailPage.astro` for RustWhy and Flash Point, `SfqcGuidePage.astro` for SFQC): `<Article Title> · <Column Title> | Reifying`
  - About (`AboutPage.astro`): `<About Label> | Reifying`
  - 404 (`NotFoundPage.astro` / `src/pages/404.astro`): `404 · 找不到页面 | Reifying` / `404 · Page Not Found | Reifying` (served with `noindex, nofollow` and resolved client-side from `/en/` prefix, stored preference, or browser locale)

## 3. Color Tokens and Zero-Lag Dual Theme System

Base design tokens are defined in [`src/styles/global.css`](../src/styles/global.css):

| Token               | Light (Gallery White & Limestone) | Dark (Basalt Obsidian) | Role                                                        |
| ------------------- | --------------------------------- | ---------------------- | ----------------------------------------------------------- |
| `--bg-canvas`       | `#fdfdfc`                         | `#111110`              | Primary page, canopy, sheet, and View Transition background |
| `--bg-surface`      | `#f4f3ef`                         | `#191917`              | Figure frames, side notes, badges, and TOC active fills     |
| `--bg-elevated`     | `#f8f7f4`                         | `#1e1e1c`              | Code blocks and `.prose-diagram` containers                 |
| `--ink-primary`     | `#161615`                         | `#eceae4`              | Headings, body prose, and active controls                   |
| `--ink-secondary`   | `#575550`                         | `#a39f96`              | Lead summaries, descriptions, and blockquotes               |
| `--ink-muted`       | `#8a867e`                         | `#757169`              | Dates, tags, kickers, back links, and inactive navigation   |
| `--hairline`        | `#e8e5de`                         | `#252421`              | Section dividers and borders                                |
| `--hairline-strong` | `#c8c4ba`                         | `#3f3d38`              | Emphasis borders, scrollbar thumbs, and button strokes      |
| `--accent`          | `#1f3b52`                         | `#97bad8`              | Inline prose links, focus rings, and interactive highlights |

### Three-Way CSS Theme Resolution

Theme switching writes `<meta name="color-scheme" content="light" | "dark">` in `<head>`.
Any new theme-aware CSS token (in prose, backdrops, or SVG diagrams) must follow the three-way declaration pattern used across `global.css`, `editorial.css`, `diagrams.css`, `explorer.css`, and `sfqc-prose.css`:

1. Default light fallback on `:root` (or the component selector) plus `@media (prefers-color-scheme: dark)` for system-default visitors.
2. Explicit overrides for `:root:has(> head > meta[name="color-scheme"][content="dark"])` and `:root:has(> head > meta[name="color-scheme"][content="light"])`.
3. `@supports (color: light-dark(white, black))` using `light-dark(<light>, <dark>)` so theme toggles apply atomically in CSS with zero JavaScript repaint lag.

### Domain Semantic Tokens

- **Editorial & QEC semantics ([`editorial.css`](../src/styles/editorial.css))**: Red `--bit` (`#c41656` / `#ff6b9f`) marks bit values, bit flips, and `H_Z`; blue `--sign` (`#1b5fd0` / `#74acff`) marks signs, phase flips, and `H_X`; `--hi` (`#f9ecc2` / `#3a3219`) marks `<mark>` highlights and jump-target flashes; `--def` (`#1f4f8a` / `#8ab8ff`) marks inline `<dfn>` term definitions; `--sun` (`#b45309` / `#f5a962`) marks camp/accent badges.
- **Diagram palette ([`diagrams.css`](../src/styles/diagrams.css))**: Muted pastel fills paired with high-contrast strokes (`--dg-node`, `--dg-green`, `--dg-amber`, `--dg-blue`, `--dg-coral`, `--dg-violet`) and telemetry tones (`--dg-tl-link`, `--dg-tl-discovery`) built natively for both light and dark modes.
- **Seamless canvas rule**: Keep `html`, `body`, `.lower-space`, `.page-sheet`, `.series-backdrop-page`, and `::view-transition` set to `var(--bg-canvas)` with `overflow-x: clip` where sticky layers clip horizontally, preventing dark overscroll borders or black margins during transitions.

## 4. Typography, CJK Rendering, and Math

### Font Stack and Asset Loading

- **`--font-serif` (`Crimson Pro`)**: Variable WOFF2 roman and italic (`200..900`) paired with `font-size-adjust` in [`transitions.css`](../src/styles/transitions.css). Used exclusively for the canopy display title (`.home-serif-title`) and sticky header brand (`.brand`) so editorial serif character stays distinct from body text.
- **`--font-sans` (`OPPO Sans 4.0`)**: Self-hosted variable WOFF2 (`100..700`) sliced into frequency-tiered `unicode-range` chunks by [`scripts/build-fonts.py`](../scripts/build-fonts.py) and declared in [`oppo-sans.css`](../src/styles/oppo-sans.css). Used across all prose, UI navigation, article titles, and column titles (giving `量子计算的南面` and `RustWhy` uniform optical weight and rounded stroke geometry).
- **`--font-mono`**: System and coding monospace stack (`ui-monospace`, `SF Mono`, `JetBrains Mono`, `Fira Code`, `Menlo`, `Consolas`) with `font-variant-numeric: tabular-nums` (`.tabular`) for dates (`YYYY.MM.DD`), counts, kickers, back links, tags, equation numbers, and simulator telemetry.

### CJK Bold Anti-Blur Rule

Heavy `700` bold weights and browser-synthesized faux bolding cause dense Chinese characters to clot and blur on high-DPI displays.
Maintain these rules strictly:

- Keep `font-synthesis-weight: none` and `-webkit-font-smoothing: antialiased` on `body`.
- Cap emphasis weights (`b, strong`, `.article-title`, `.prose :is(h2, h3, h4)`, `.sfqc-title`, `.series-part-title`) at `500` to `580`, never `700` or `bold` on CJK body/headings unless specifically tested inside isolated UI elements.
- Keep index and feature titles (`.page-header-title`, `.series-feature-title`) at `font-weight: 400`, with matching font scales across columns (`RustWhy` and `量子计算的南面` must render at the same optical size).

### KaTeX Math Rendering

- In collapsible derivations, let only `.katex-display` scroll horizontally and keep vertical space for subscripts and tall symbols inside its padding.
- Markdown and MDX equations are compiled at build time via `remark-math`, `remark-cjk-friendly`, `rehype-katex`, and shared macros in [`src/lib/math/katex-macros.ts`](../src/lib/math/katex-macros.ts). Interactive Astro components use [`src/components/editorial/Math.astro`](../src/components/editorial/Math.astro).
- **Mandatory stylesheet import**: Every page view that renders math (such as [`EssayDetailPage.astro`](../src/views/EssayDetailPage.astro) and [`SfqcGuidePage.astro`](../src/views/SfqcGuidePage.astro)) must explicitly `import "katex/dist/katex.min.css";` so production static builds match Vite dev-server rendering for matrices, inline fractions, and numbered equation rows.

## 5. Spatial Model and Responsive Layout Grid

### Two-Elevation Canopy and Lower Reading Sheet

[`HomePage.astro`](../src/views/HomePage.astro) and [`canopy.css`](../src/styles/canopy.css) implement a two-elevation spatial model (`src/scripts/upper-space.ts`):

- `#upper-canopy` sits fixed above `#lower-space` at `100dvh` and pairs the sculpture with `.cover-intro`.
  On portrait screens up to `760px` wide, the sculpture takes 25% to 50% of the viewport height above the navigation.
  Landscape screens keep the sculpture beside the navigation.
- The cover groups the blog and columns under **写作专栏 / Writing** and external links under **开源项目 / Open Source Projects**.
  Keep the GitHub, theme and language controls below both groups.
  When the cover overflows, readers can scroll to the remaining links before descending to the reading sheet.
- Scrolling or clicking a lower destination transitions between spaces smoothly (`560ms cubic-bezier(0.22, 1, 0.36, 1)`) and updates routes cleanly.
- Native browser scrollbars are hidden (`scrollbar-width: none`); a zero-layout-width right-edge progress and scrub bar (`.scroll-progress`, `12px` hit strip with `3px` expanding to `5px` fill) replaces them.

### Unified Workspace Axis and Three-Zone Wide Layout

- **Standard container width**: `.shell` uses `--container-max: clamp(760px, calc(26dvw + 386px), 1020px)` with horizontal padding (`100% - 2.75rem` on desktop, `100% - 1.75rem` below `640px`).
- **Column index measure**: [`SeriesIndexPage.astro`](../src/views/SeriesIndexPage.astro) applies `.series-index-shell` (`--shell-max: calc(var(--container-max) * 1.4)`, i.e. 40% wider than standard prose) so column introductions breathe alongside their right-anchored artwork.
- The cover, navigation bar, blog and 404 directory take their column links from `FEATURED_SERIES` in [`series.ts`](../src/data/series.ts).
  The blog shows three columns side by side from 720px and stacks them on smaller screens.
- **Left sticky rail (`>= 1240px`)**: `.left-rail-stage` pulls `.toc-rail` (table of contents + back link on essays and SFQC monographs) or `.explorer-aside` (topic filters, sort toggle, and tag grid on `/ideas/`) into the left outer margin (`--rail-width: clamp(180px, ..., 260px)` with `--rail-gap`) while keeping the central prose column centered.
- **Right margin notes (`>= 1400px`)**: `aside.note` elements via [`MarginNote.astro`](../src/components/editorial/MarginNote.astro) float into the right outer margin (`260px` to `480px`) anchored to their paragraph; below `1400px`, they render inline as left-bordered `--bg-surface` cards.

## 6. Component Reuse and Content Layout Rules

- **Flash Point stories** use regular blockquotes for quoted speech and log entries.
  [StoryNote](../src/components/editorial/StoryNote.astro) sets a second voice in red ink and keeps it next to the entry it answers.
  Add `seal` for the Chinese 注 stamp, centered on the first line even when the note wraps.
  Preserve the line breaks between dated entries in the English ledger.
  The inline table of contents lists chapters only. The desktop rail also includes their subsections.
- **[Changelog entries](../src/components/editorial/ChangelogEntry.astro)** sit directly on the page without a background fill or an outer border.
  Align each entry with the heading and use whitespace to separate updates.
  Keep the version and date in a narrow column beside the changes on wide screens and move them to one row above the changes on small screens.
  Set acknowledgements in smaller, secondary text below the changes without a horizontal rule.
  Blog posts and SFQC guides use `--header-scroll-margin` to keep linked headings and notes below the sticky navigation when it wraps on mobile.
- **Header symmetry ([`SiteHeader.astro`](../src/components/SiteHeader.astro), [`chrome.css`](../src/styles/chrome.css))**: The language switch and theme toggle always share one horizontal container (`.header-controls` in the sticky header, `.cover-icons` on the canopy) with matched vertical alignment (`line-height: 1`) and balanced text/icon sizing (`1.22em` on canopy icons, `0.88rem` control row).
- **Consistent [`BackLink.astro`](../src/components/BackLink.astro) placement**: Back links belong strictly on detail pages (`EssayDetailPage.astro`, `SfqcGuidePage.astro`), rendered via `placement="rail"` at the bottom of the sticky desktop `TocRail` and `placement="mobile-header"` above the article title on viewports below `1240px`. Never add a back link on top-level navigation pages (`/ideas/`, `/south-face-of-qc/`, `/rustwhy/`, `/flash-point/`, `/about/`).
- **Text-first blog index ([`EssayExplorer.astro`](../src/components/EssayExplorer.astro))**: Essay list rows show monospace metadata (date, optional featured `★` marker, reading/language hints), title, a two-line clamped summary (`.essay-desc`), and clickable tag chips. Do not add cover image thumbnails to blog list rows.
- **Editorial cover artwork (`.article-hero`)** appears below the date in [`EssayDetailPage.astro`](../src/views/EssayDetailPage.astro) when the post sets `cover` and `showCover: true`.
  Use a cover that complements the opening and appears only once on the page.
  The [Flash Point opening](../src/content/flash-point/opening/) uses a panoramic cutaway of a spark plug igniting the mixture above a piston.
  The column index keeps its match illustration.
- **Mobile-first prose enhancements**: [`src/lib/markdown/rehype-prose-enhancements.ts`](../src/lib/markdown/rehype-prose-enhancements.ts) wraps wide tables in focusable `.prose-table-wrap` containers, adds `data-l` cell labels for stacked `.stack` tables below `600px`, and preserves equation wrappers (`.eq`, `.eqf`, `.eqno`).

## 7. Motion and View Transitions

All motion follows [`src/styles/transitions.css`](../src/styles/transitions.css), [`src/scripts/view-transition.ts`](../src/scripts/view-transition.ts), and [`src/scripts/essay-explorer.ts`](../src/scripts/essay-explorer.ts), and honors `prefers-reduced-motion: reduce`.

- **Page transitions**: Multi-page client navigation uses directional paper slides (`paper-forward`, `paper-backward`) or `fade`, holding `.site-header` (`z-index: 10`) and `.scroll-progress` (`z-index: 11`) pinned while sheets transition.
  [`page-loader.ts`](../src/scripts/page-loader.ts) copies the destination page’s metadata on each swap so the social image, language links and structured data match a direct visit.
- **Stationary footer pinning (`data-vt-pin`)**: Before starting a paper View Transition, `runViewTransition` checks whether `.site-footer` is visible and stays at the same viewport coordinates (`<= 2px` difference on top and bottom) on the destination page. If it stays put (e.g., switching between short column index pages), it is pinned rather than animated out and back in.
- **Filter and sort animation discipline (`EssayExplorer`)**:
  - **Reset to top when scrolled down**: Clicking a topic or tag filter while scrolled down in `.explorer-main` resets the stream cleanly to the top with a contained page/list transition instead of leaving the reader marooned at the bottom or running a jarring smooth-scroll.
  - **Scoped clipping**: List transitions happen inside `.explorer-main` (`overflow: clip; overflow-clip-margin: 4px`) so the `Featured Columns` block above never flashes and transitioning rows never overlap or occlude `.explorer-aside`.
  - **Per-item diffing**: When already at the top of the list, unchanged leading items (for example, top pinned essays that keep index `0` across both `Curated` and `Latest` sorts) remain static without re-animating; only items entering, leaving, or shifting position animate.

## 8. Illustrations, Column Backdrops, and Interactive Figures

### Vector Illustration Language

Inline diagrams and hero figures (`src/components/diagrams/`, `src/components/sfqc/`) use fine architectural linework (`0.85px` to `1.5px`), clean geometric shapes, subtle hatch or contour lines, and light-dark token palettes rather than cartoon outlines or unstyled clipart.
Avoid orphan decorative strokes or unnecessary accent underlines beneath SVG headings.

The QEC guide’s [opening mountain](../src/components/sfqc/qec/QecHeroMountain.astro) and [closing panorama](../src/components/sfqc/qec/QecWhatNow.astro) share the sky, gradients, hiker and theme palette.
Give each sky a distinct SVG ID prefix so its gradients resolve within the same illustration.

### Column and 404 Page Backdrops

Column indexes and the 404 page place an SVG behind `.series-backdrop-content`.

- **South Face of Quantum Computing ([`SfqcMountainBackdrop.astro`](../src/components/SfqcMountainBackdrop.astro))**: Shaded steep North Face (cool slate `--mtn-north-*`) contrasted with a sunlit gentle South Face (warm limestone `--mtn-south-*`) and a dotted switchback trail climbing to the summit.
- **RustWhy ([`RustWhyJoineryBackdrop.astro`](../src/components/RustWhyJoineryBackdrop.astro))**: Restraint isometric mortise-and-tenon architectural joinery pairing a grounded cool slate beam (`--rw-steel-*`) with an interlocking warm rust cross-beam (`--rw-rust-*`) and vertical registration lines.
- [**Flash Point**](../src/components/FlashPointBackdrop.astro) shows sparks and a flame at the tip of a freshly struck match.
  At 960px and below the match scrolls away with the title to keep the article list clear.
- **404 Not Found ([`NotFoundVoidBackdrop.astro`](../src/components/NotFoundVoidBackdrop.astro))**: Paper-relief isometric stone plinth with an empty carved courtyard recess (`--nf-stone-*`, `--nf-recess`) and an uncast dashed wireframe prism (`--nf-wire-*`) aligned via vertical registration guides above faint isometric datum axes.

The backdrops share these defaults in [`explorer.css`](../src/styles/explorer.css).

1. Anchor bottom-right (`preserveAspectRatio="xMaxYMax meet"`) inside `.series-backdrop-sticky` (`position: sticky; top: 3.75rem; height: calc(100dvh - 3.75rem)`).
2. Keep contrast subtly "paper-relief" low so foreground typography remains dominant, and add a bottom mist `<rect>` gradient (`var(--bg-canvas)` at `0 -> 1` opacity) so the art dissolves cleanly into `.site-footer`.
3. Verify framing across 16:9 widescreen, 1440px desktop, narrow desktop, and iPhone portrait viewports in both light and dark themes so key peaks or joints are never cropped off-screen.

### Interactive Simulators and Steppers

Interactive essay widgets ([`src/styles/diagrams-interactive.css`](../src/styles/diagrams-interactive.css), `src/scripts/diagrams/`) and QEC walkthroughs ([`src/styles/sfqc-figures.css`](../src/styles/sfqc-figures.css), `src/scripts/sfqc/`) share these UX rules:

- **Minimalist controls**: Keep toolbars uncluttered. Time-based animations (e.g., `VoiceLatencySimulator.astro`, `AiOsTrainingSimulator.astro`) expose at most two transport buttons (`播放 / 暂停` paired with `重播`, `Play / Pause` paired with `Replay`) plus concise status readouts. Interactive steppers expose simple `上一步` / `下一步` (`Prev` / `Next`), play/slider pairs, or directly clickable tokens (such as Pauli letters in `QecOneCheckFigure.astro`).
- **Strict causal ordering**: When a playhead sweeps across parallel tracks, highlight enclosing stages and individual data chunks only at the exact timestamp the playhead reaches each unit (e.g., Recording stage -> Audio chunk 1 -> ASR -> Audio chunk 2 -> Text buffer -> Token 1), never lighting downstream groups prematurely.
- **Responsive stage isolation**: Pin `.dg-sim-toolbar`, telemetry cells, and `.dg-sim-readout` to container width while placing only `.dg-sim-stage` in an `overflow-x: auto` container (`min-width: 520px` to `560px`) so mobile controls never overflow.
