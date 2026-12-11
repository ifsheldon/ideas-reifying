// Reference list: content/guide/refs.bib formatted in IEEE style by Citation.js with ieee.csl
// (the Zotero / CSL project's style). Feng, 2026-12-12: the .bib replaces the hand-written refs.json.
import { Cite, plugins } from "@citation-js/core";
import "@citation-js/plugin-bibtex";
import "@citation-js/plugin-csl";

/** citation key -> IEEE-style HTML for one entry, with DOIs, URLs and arXiv preprints as links */
export function formatRefs(bib: string, csl: string): Record<string, string> {
  const styles = plugins.config.get("@csl").styles;
  if (!styles.has("ieee-guide")) styles.add("ieee-guide", csl);
  const html = new Cite(bib).format("bibliography", {
    format: "html",
    template: "ieee-guide",
    lang: "en-US",
  }) as string;
  // arXiv ids of entries that also have a DOI are added as "Preprint: arXiv:…" (IEEE style drops eprints)
  const eprint: Record<string, string> = {};
  for (const m of bib.matchAll(/@\w+\{([^,\s]+),([\s\S]*?)\n\}/g)) {
    const e = m[2].match(/\beprint\s*=\s*\{([^}]+)\}/);
    if (e) eprint[m[1]] = e[1];
  }
  const out: Record<string, string> = {};
  for (const m of html.matchAll(
    /<div data-csl-entry-id="([^"]+)" class="csl-entry">[\s\S]*?<div class="csl-right-inline">([\s\S]*?)<\/div>/g,
  )) {
    let s = m[2].trim();
    s = s.replace(/doi: (10\.\S+?)\.$/, (_m, d: string) => `doi: <a href="https://doi.org/${d}">${d}</a>.`);
    s = s.replace(/Available: (https?:\/\/\S+)$/, (_m, u: string) => `Available: <a href="${u}">${u}</a>`);
    if (eprint[m[1]] && s.includes("doi: "))
      s += ` Preprint: <a href="https://arxiv.org/abs/${eprint[m[1]]}">arXiv:${eprint[m[1]]}</a>.`;
    out[m[1]] = s;
  }
  return out;
}
