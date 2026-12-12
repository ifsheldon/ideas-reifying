import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import { defineConfig } from "astro/config";
import rehypeKatex from "rehype-katex";
import remarkCjkFriendly from "remark-cjk-friendly";
import remarkMath from "remark-math";
import { wellKnownFilesIntegration } from "./src/lib/build/well-known-files";
import { rehypeProseEnhancements } from "./src/lib/markdown/rehype-prose-enhancements";
import { KATEX_MACROS } from "./src/lib/math/katex-macros";

export default defineConfig({
  site: "https://reify.ing",
  trailingSlash: "always",
  integrations: [mdx(), wellKnownFilesIntegration()],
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
