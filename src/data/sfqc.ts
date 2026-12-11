import { type CollectionEntry, getCollection } from "astro:content";
import type { Locale } from "@/i18n/ui";

export interface SfqcEntry {
  slug: string;
  pubDate: string;
  updatedDate?: string;
  order: number;
  locales: readonly Locale[];
  title: Record<Locale, string>;
  subtitle: Record<Locale, string | undefined>;
  description: Record<Locale, string>;
  entries: Partial<Record<Locale, CollectionEntry<"sfqc">>>;
}

interface SfqcBucket {
  slug: string;
  entries: Partial<Record<Locale, CollectionEntry<"sfqc">>>;
}

/**
 * Loads all South Face of Quantum Computing articles grouped by slug and ordered ascending.
 */
export async function getAllSfqcPosts(): Promise<SfqcEntry[]> {
  const collectionEntries = await getCollection("sfqc");
  const buckets = new Map<string, SfqcBucket>();

  for (const entry of collectionEntries) {
    const slug = entry.id.replace(/\/(zh|en)(\.(md|mdx))?$/, "");
    let bucket = buckets.get(slug);
    if (!bucket) {
      bucket = { slug, entries: {} };
      buckets.set(slug, bucket);
    }
    bucket.entries[entry.data.lang] = entry;
  }

  const posts: SfqcEntry[] = [];
  for (const bucket of buckets.values()) {
    const locales: Locale[] = [];
    if (bucket.entries.zh) locales.push("zh");
    if (bucket.entries.en) locales.push("en");

    const primary = bucket.entries.zh ?? bucket.entries.en;
    if (!primary) continue;

    const zhEntry = bucket.entries.zh ?? primary;
    const enEntry = bucket.entries.en ?? primary;

    posts.push({
      slug: bucket.slug,
      pubDate: primary.data.pubDate,
      updatedDate: primary.data.updatedDate ?? enEntry.data.updatedDate,
      order: primary.data.order,
      locales,
      title: {
        zh: zhEntry.data.subtitle ? `${zhEntry.data.title}：${zhEntry.data.subtitle}` : zhEntry.data.title,
        en: enEntry.data.subtitle ? `${enEntry.data.title}: ${enEntry.data.subtitle}` : enEntry.data.title,
      },
      subtitle: {
        zh: zhEntry.data.subtitle,
        en: enEntry.data.subtitle,
      },
      description: {
        zh: zhEntry.data.description,
        en: enEntry.data.description,
      },
      entries: bucket.entries,
    });
  }

  return posts.sort((a, b) => a.order - b.order || a.pubDate.localeCompare(b.pubDate));
}
