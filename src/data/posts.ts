import { type CollectionEntry, getCollection } from "astro:content";
import type { ImageMetadata } from "astro";
import { getGroupsForTags, type TagId, type TopicGroupId } from "@/data/tags";
import type { Locale } from "@/i18n/ui";

export interface EssayEntry {
  slug: string;
  pubDate: string;
  updatedDate?: string;
  order: number;
  pinned?: boolean;
  locales: readonly Locale[];
  tags: readonly TagId[];
  topicGroups: readonly Exclude<TopicGroupId, "all">[];
  cover?: ImageMetadata;
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  entries: Partial<Record<Locale, CollectionEntry<"blog">>>;
}

interface EssayBucket {
  slug: string;
  entries: Partial<Record<Locale, CollectionEntry<"blog">>>;
}

export async function getAllEssays(): Promise<EssayEntry[]> {
  const collectionEntries = await getCollection("blog");
  const buckets = new Map<string, EssayBucket>();

  for (const entry of collectionEntries) {
    const slug = entry.id.replace(/\/(zh|en)(\.(md|mdx))?$/, "");
    let bucket = buckets.get(slug);
    if (!bucket) {
      bucket = { slug, entries: {} };
      buckets.set(slug, bucket);
    }
    bucket.entries[entry.data.lang] = entry;
  }

  const essays: EssayEntry[] = [];
  for (const bucket of buckets.values()) {
    const locales: Locale[] = [];
    if (bucket.entries.zh) locales.push("zh");
    if (bucket.entries.en) locales.push("en");

    const primary = bucket.entries.zh ?? bucket.entries.en;
    if (!primary) continue;

    const zhEntry = bucket.entries.zh ?? primary;
    const enEntry = bucket.entries.en ?? primary;

    essays.push({
      slug: bucket.slug,
      pubDate: primary.data.pubDate,
      updatedDate: primary.data.updatedDate ?? enEntry.data.updatedDate,
      order: primary.data.order,
      pinned: primary.data.pinned || enEntry.data.pinned,
      locales,
      tags: primary.data.tags,
      topicGroups: getGroupsForTags(primary.data.tags),
      cover: primary.data.cover ?? enEntry.data.cover,
      title: {
        zh: zhEntry.data.title,
        en: enEntry.data.title,
      },
      description: {
        zh: zhEntry.data.description,
        en: enEntry.data.description,
      },
      entries: bucket.entries,
    });
  }

  return sortByCurated(essays);
}

export async function getEssayBySlug(slug: string): Promise<EssayEntry | undefined> {
  const all = await getAllEssays();
  return all.find((entry) => entry.slug === slug);
}

export function sortByLatest(list: readonly EssayEntry[]): EssayEntry[] {
  return [...list].sort((a, b) => {
    const dateDiff = b.pubDate.localeCompare(a.pubDate);
    if (dateDiff !== 0) return dateDiff;
    return b.order - a.order;
  });
}

export function sortByCurated(list: readonly EssayEntry[]): EssayEntry[] {
  return [...list].sort((a, b) => {
    const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
    if (pinDiff !== 0) return pinDiff;
    const orderDiff = b.order - a.order;
    if (orderDiff !== 0) return orderDiff;
    return b.pubDate.localeCompare(a.pubDate);
  });
}
