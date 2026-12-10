// Markdown to HTML for the guide, shaped like pandoc (gfm, html5):
// TeX between $…$ or $$…$$ becomes a placeholder before parsing; tables get row parity classes.
import rehypeRaw from "rehype-raw";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import type { MathStore } from "./math";

/** Replace TeX maths with placeholders using pandoc's rules for $. */
export function extractMath(md: string, store: MathStore): string {
  let out = "";
  let i = 0;
  while (i < md.length) {
    const c = md[i];
    if (c === "\\" && md[i + 1] === "$") {
      out += "\\$";
      i += 2;
      continue;
    }
    if (c === "`") {
      let n = 0;
      while (md[i + n] === "`") n++;
      const fence = "`".repeat(n);
      const end = md.indexOf(fence, i + n);
      if (end > 0) {
        out += md.slice(i, end + n);
        i = end + n;
        continue;
      }
    }
    if (c === "$" && md[i + 1] === "$") {
      const end = md.indexOf("$$", i + 2);
      if (end > i + 2) {
        out += store.ph(md.slice(i + 2, end), true);
        i = end + 2;
        continue;
      }
    }
    if (c === "$" && md[i + 1] && !/\s/.test(md[i + 1])) {
      let j = i + 1;
      let found = -1;
      while (j < md.length) {
        if (md[j] === "\\") {
          j += 2;
          continue;
        }
        if (md[j] === "\n" && md[j + 1] === "\n") break;
        if (md[j] === "$" && !/\s/.test(md[j - 1]) && !/\d/.test(md[j + 1] ?? "")) {
          found = j;
          break;
        }
        j++;
      }
      if (found > 0) {
        out += store.ph(md.slice(i + 1, found), false);
        i = found + 1;
        continue;
      }
    }
    out += c;
    i++;
  }
  return out;
}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeStringify);

export function mdToHtml(md: string, store: MathStore): string {
  let h = String(processor.processSync(extractMath(md, store)));
  h = h.replace(/<table>([\s\S]*?)<\/table>/g, (t) => {
    let k = 0;
    return t
      .replace(/<thead>\s*<tr>/g, '<thead>\n<tr class="header">')
      .replace(/<tbody>[\s\S]*?<\/tbody>/g, (tb) =>
        tb.replace(/<tr>/g, () => `<tr class="${k++ % 2 ? "even" : "odd"}">`),
      );
  });
  return h.replace(/<ol>/g, '<ol type="1">');
}
