import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import rehypeKatex from "rehype-katex";
import remarkCjkFriendly from "remark-cjk-friendly";
import remarkMath from "remark-math";
import { buildSitemapLastmodMap } from "./src/lib/build/sitemap-lastmod";
import { wellKnownFilesIntegration } from "./src/lib/build/well-known-files";
import { rehypeProseEnhancements } from "./src/lib/markdown/rehype-prose-enhancements";
import { KATEX_MACROS } from "./src/lib/math/katex-macros";

const SITE_URL = "https://reify.ing";
const sitemapLastmodMap = buildSitemapLastmodMap(process.cwd(), SITE_URL);

export default defineConfig({
  site: SITE_URL,
  trailingSlash: "ignore",
  build: {
    format: "directory",
  },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !page.endsWith("/404") && !page.endsWith("/404/") && !page.endsWith("/404.html"),
      i18n: {
        defaultLocale: "zh",
        locales: {
          zh: "zh-CN",
          en: "en",
        },
      },
      serialize(item) {
        const lastmod = sitemapLastmodMap.get(item.url);
        if (lastmod) {
          item.lastmod = lastmod;
        }
        return item;
      },
    }),
    wellKnownFilesIntegration(),
  ],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath, remarkCjkFriendly],
      rehypePlugins: [[rehypeKatex, { macros: { ...KATEX_MACROS } }], rehypeProseEnhancements],
    }),
    shikiConfig: {
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
      defaultColor: false,
    },
  },
});
