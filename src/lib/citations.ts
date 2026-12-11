import { Cite, plugins } from "@citation-js/core";
import "@citation-js/plugin-bibtex";
import "@citation-js/plugin-csl";
import { decodeHTML } from "entities";

export interface BibEntry {
  num: number;
  key: string;
  html: string;
  plain: string;
}

export interface Bibliography {
  readonly order: readonly string[];
  readonly entries: Readonly<Record<string, BibEntry>>;
}

const rawFormatCache = new Map<string, Record<string, string>>();
const REGISTERED_STYLE = "reifying-ieee";

function formatRawEntries(bibRaw: string, cslRaw: string): Record<string, string> {
  const cacheKey = `${bibRaw}\0${cslRaw}`;
  const cached = rawFormatCache.get(cacheKey);
  if (cached) return cached;

  const styles = plugins.config.get("@csl").styles;
  if (!styles.has(REGISTERED_STYLE)) {
    styles.add(REGISTERED_STYLE, cslRaw);
  }

  const html = new Cite(bibRaw).format("bibliography", {
    format: "html",
    template: REGISTERED_STYLE,
    lang: "en-US",
  }) as string;

  // arXiv ids of entries that also have a DOI are added as "Preprint: arXiv:..." (IEEE style drops eprints)
  const eprints: Record<string, string> = {};
  for (const match of bibRaw.matchAll(/@\w+\{([^,\s]+),([\s\S]*?)\n\}/g)) {
    const eprintMatch = match[2].match(/\beprint\s*=\s*\{([^}]+)\}/);
    if (eprintMatch) {
      eprints[match[1]] = eprintMatch[1].trim();
    }
  }

  const formatted: Record<string, string> = {};
  for (const match of html.matchAll(
    /<div data-csl-entry-id="([^"]+)" class="csl-entry">[\s\S]*?<div class="csl-right-inline">([\s\S]*?)<\/div>/g,
  )) {
    const key = match[1];
    let entryHtml = match[2].trim();
    entryHtml = entryHtml.replace(/doi: (10\.\S+?)\.$/, (_m, doi: string) => {
      return `doi: <a href="https://doi.org/${doi}">${doi}</a>.`;
    });
    entryHtml = entryHtml.replace(/Available: (https?:\/\/\S+)$/, (_m, url: string) => {
      return `Available: <a href="${url}">${url}</a>`;
    });
    if (eprints[key] && entryHtml.includes("doi: ")) {
      entryHtml += ` Preprint: <a href="https://arxiv.org/abs/${eprints[key]}">arXiv:${eprints[key]}</a>.`;
    }
    entryHtml = entryHtml.replace(/<a href="([^"]+)">([^<]{1,31})<\/a>/g, '<a class="nw" href="$1">$2</a>');
    formatted[key] = entryHtml;
  }

  rawFormatCache.set(cacheKey, formatted);
  return formatted;
}

/**
 * Formats a BibTeX source using a CSL template into numbered bibliography entries
 * following the exact citation order supplied for an article.
 */
export function createBibliography(bibRaw: string, cslRaw: string, order: readonly string[]): Bibliography {
  const rawEntries = formatRawEntries(bibRaw, cslRaw);
  const entries: Record<string, BibEntry> = {};

  order.forEach((key, idx) => {
    const html = rawEntries[key];
    if (!html) {
      throw new Error(`Unknown bibliography citation key: ${key}`);
    }
    const plain = decodeHTML(html.replace(/<[^>]+>/g, ""));
    entries[key] = {
      num: idx + 1,
      key,
      html,
      plain,
    };
  });

  return {
    order: [...order],
    entries,
  };
}
