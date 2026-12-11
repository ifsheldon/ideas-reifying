import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import { defineConfig } from "astro/config";
import rehypeKatex from "rehype-katex";
import remarkCjkFriendly from "remark-cjk-friendly";
import remarkMath from "remark-math";
import { rehypeProseEnhancements } from "./src/lib/markdown/rehype-prose-enhancements";
import { KATEX_MACROS } from "./src/lib/math/katex-macros";

export default defineConfig({
  site: "https://reify.ing",
  trailingSlash: "always",
  integrations: [mdx()],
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
