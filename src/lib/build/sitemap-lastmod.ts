import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const DEFAULT_SITE_URL = "https://reify.ing";

interface ContentCollectionSpec {
  dir: string;
  zhPrefix: string;
  enPrefix: string;
}

const COLLECTION_SPECS: readonly ContentCollectionSpec[] = [
  { dir: "src/content/blog", zhPrefix: "/ideas/", enPrefix: "/en/ideas/" },
  { dir: "src/content/sfqc", zhPrefix: "/south-face-of-qc/", enPrefix: "/en/south-face-of-qc/" },
  { dir: "src/content/rustwhy", zhPrefix: "/rustwhy/", enPrefix: "/en/rustwhy/" },
  { dir: "src/content/flash-point", zhPrefix: "/flash-point/", enPrefix: "/en/flash-point/" },
];

function extractFrontmatterDate(source: string): string | undefined {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return undefined;
  const frontmatter = match[1];
  const updatedMatch = frontmatter.match(/^updatedDate:\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*$/m);
  if (updatedMatch) return updatedMatch[1];
  const pubMatch = frontmatter.match(/^pubDate:\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*$/m);
  return pubMatch?.[1];
}

function toIsoMidnight(isoDate: string): string {
  return `${isoDate}T00:00:00.000Z`;
}

function maxDate(a: string | undefined, b: string): string {
  return !a || b > a ? b : a;
}

/**
 * Builds a map of canonical page URLs to ISO `lastmod` timestamps from content frontmatter,
 * including derived index timestamps for the home, blog explorer, and column index pages.
 */
export function buildSitemapLastmodMap(
  rootDir: string = process.cwd(),
  siteUrl: string = DEFAULT_SITE_URL,
): Map<string, string> {
  const cleanBase = siteUrl.replace(/\/$/, "");
  const lastmodMap = new Map<string, string>();

  let latestOverallZh: string | undefined;
  let latestOverallEn: string | undefined;

  for (const spec of COLLECTION_SPECS) {
    const collectionDir = path.resolve(rootDir, spec.dir);
    if (!existsSync(collectionDir)) continue;

    let latestCollectionZh: string | undefined;
    let latestCollectionEn: string | undefined;

    for (const entry of readdirSync(collectionDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const slug = entry.name;
      const slugDir = path.join(collectionDir, slug);

      for (const locale of ["zh", "en"] as const) {
        const mdxFile = path.join(slugDir, `${locale}.mdx`);
        const mdFile = path.join(slugDir, `${locale}.md`);
        const filePath = existsSync(mdxFile) ? mdxFile : existsSync(mdFile) ? mdFile : undefined;
        if (!filePath) continue;

        const isoDate = extractFrontmatterDate(readFileSync(filePath, "utf8"));
        if (!isoDate) continue;

        const prefix = locale === "zh" ? spec.zhPrefix : spec.enPrefix;
        lastmodMap.set(`${cleanBase}${prefix}${slug}/`, toIsoMidnight(isoDate));

        if (locale === "zh") {
          latestCollectionZh = maxDate(latestCollectionZh, isoDate);
          latestOverallZh = maxDate(latestOverallZh, isoDate);
        } else {
          latestCollectionEn = maxDate(latestCollectionEn, isoDate);
          latestOverallEn = maxDate(latestOverallEn, isoDate);
        }
      }
    }

    if (latestCollectionZh) {
      lastmodMap.set(`${cleanBase}${spec.zhPrefix}`, toIsoMidnight(latestCollectionZh));
    }
    if (latestCollectionEn) {
      lastmodMap.set(`${cleanBase}${spec.enPrefix}`, toIsoMidnight(latestCollectionEn));
    }
  }

  if (latestOverallZh) {
    lastmodMap.set(`${cleanBase}/`, toIsoMidnight(latestOverallZh));
  }
  if (latestOverallEn) {
    lastmodMap.set(`${cleanBase}/en/`, toIsoMidnight(latestOverallEn));
  }

  return lastmodMap;
}
