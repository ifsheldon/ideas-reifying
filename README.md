# Reifying

Personal bilingual site, research notebook, and blog (`Ideas Reifying`) built with [Astro](https://astro.build/) and [Bun](https://bun.sh/), hosted on [Vercel](https://vercel.com/).

## Development

Install dependencies with Bun and run the local dev server or production build checks:

```sh
bun install
bun run dev
bun run check
bun run lint
bun run build
```

## Domains

- Primary site: `reify.ing` (`/ideas/` for blogs, `/south-face-of-qc/` for South Face of Quantum Computing, `/rustwhy/` for RustWhy, and `/about/` for about)
- Apex alias: `www.reify.ing` redirects (`308`) to `https://reify.ing/`
- Blog aliases (`ideas.reify.ing`, `blogs.reify.ing`, `thoughts.reify.ing`): redirect (`308`) to `https://reify.ing/ideas/` (preserving essay and column subpaths)
- South Face of Quantum Computing alias: `south-face-of-qc.reify.ing` redirects (`308`) to `https://reify.ing/south-face-of-qc/`
- AR/MR/XR topic aliases (`ar`, `mr`, `xr`, `augmented-reality`, `mixed-reality`, `extended-reality` under `.reify.ing`): redirect root requests (`308`) to `https://reify.ing/ideas/?tags=ar` (and `/en/ideas/?tags=ar`)

## License

Unless explicitly specified otherwise, the written articles and essays are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
