import { type CollectionEntry, getCollection } from "astro:content";
import { type ArticleColumnId, columnPostUrl, type Locale } from "@/i18n/ui";

type ColumnEntry = CollectionEntry<ArticleColumnId>;

export interface ColumnPost {
  column: ArticleColumnId;
  slug: string;
  locales: readonly Locale[];
  entry: ColumnEntry;
}

/** A shared slug identifies translations. Independent stories have their own slugs. */
export async function getColumnPosts(column: ArticleColumnId, locale: Locale): Promise<ColumnPost[]> {
  const translations = new Map<string, Map<Locale, ColumnEntry>>();
  for (const entry of await getCollection(column)) {
    const slug = entry.id.replace(/\/(zh|en)(\.(md|mdx))?$/, "");
    let versions = translations.get(slug);
    if (!versions) {
      versions = new Map();
      translations.set(slug, versions);
    }
    versions.set(entry.data.lang, entry);
  }

  const posts: ColumnPost[] = [];
  for (const [slug, versions] of translations) {
    const entry = versions.get(locale);
    if (entry) posts.push({ column, slug, locales: [...versions.keys()], entry });
  }

  return posts.sort(
    (a, b) => a.entry.data.order - b.entry.data.order || a.entry.data.pubDate.localeCompare(b.entry.data.pubDate),
  );
}

export async function getColumnItems(column: ArticleColumnId, locale: Locale) {
  const posts = await getColumnPosts(column, locale);
  return posts.map(({ slug, entry }) => ({
    href: columnPostUrl(locale, column, slug),
    title: entry.data.title,
    summary: entry.data.description,
  }));
}

export async function getColumnPostPaths(column: ArticleColumnId, locale: Locale) {
  const posts = await getColumnPosts(column, locale);
  return posts.map((columnPost) => ({
    params: { slug: columnPost.slug },
    props: { columnPost },
  }));
}
