# Ideas Reifying

Personal bilingual blog and research notebook built with [Astro](https://astro.build/) and [Bun](https://bun.sh/), hosted on [Vercel](https://vercel.com/).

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

- Main site: `ideas.reify.ing`
- Matrix well-known endpoints and apex redirect: `reify.ing` and `www.reify.ing`
- South Face of Quantum Computing series: `south-face-of-qc.reify.ing`
- AR/MR/XR topic aliases (`ar`, `mr`, `xr`, `augmented-reality`, `mixed-reality`, `extended-reality` under `.reify.ing`): redirect root requests to `https://ideas.reify.ing/?tags=ar#writing` (and `/en/?tags=ar#writing`)
- Blog list aliases (`blogs.reify.ing`, `thoughts.reify.ing`): redirect root requests to `https://ideas.reify.ing/#writing` (and `/en/#writing`)

## License

Unless explicitly specified otherwise, the written articles and essays are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
