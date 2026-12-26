import rss, { type RSSFeedItem } from "@astrojs/rss";
import { getColumnPosts } from "@/data/column-posts";
import { getAllEssays } from "@/data/posts";
import { ARTICLE_SERIES, SFQC_SERIES } from "@/data/series";
import { getAllSfqcPosts } from "@/data/sfqc";
import { TAGS } from "@/data/tags";
import { columnPostUrl, type Locale, postUrl, rssUrl, sfqcPostUrl, UI_COPY } from "@/i18n/ui";
import { SITE_URL } from "@/lib/seo/metadata";

interface DatedFeedEntry {
  sortDate: string;
  item: RSSFeedItem;
}

/**
 * Builds the localized RSS 2.0 XML response combining blog essays and column monographs.
 */
export async function buildLocaleRssResponse(locale: Locale, site: URL | undefined): Promise<Response> {
  const t = UI_COPY[locale];
  const baseUrl = (site?.toString() ?? SITE_URL).replace(/\/$/, "");
  const feedUrl = `${baseUrl}${rssUrl(locale)}`;

  const [essays, sfqcPosts, rustwhyPosts, flashPointPosts] = await Promise.all([
    getAllEssays(),
    getAllSfqcPosts(),
    getColumnPosts("rustwhy", locale),
    getColumnPosts("flash-point", locale),
  ]);

  const entries: DatedFeedEntry[] = [];

  for (const essay of essays) {
    if (!essay.locales.includes(locale)) continue;
    entries.push({
      sortDate: essay.pubDate,
      item: {
        title: essay.title[locale],
        description: essay.description[locale],
        pubDate: new Date(`${essay.pubDate}T00:00:00Z`),
        link: postUrl(locale, essay.slug),
        categories: essay.tags.map((tag) => TAGS[tag].label[locale]),
      },
    });
  }

  for (const post of sfqcPosts) {
    if (!post.locales.includes(locale)) continue;
    entries.push({
      sortDate: post.pubDate,
      item: {
        title: `${SFQC_SERIES.title[locale]} · ${post.title[locale]}`,
        description: post.description[locale],
        pubDate: new Date(`${post.pubDate}T00:00:00Z`),
        link: sfqcPostUrl(locale, post.slug),
        categories: [SFQC_SERIES.title[locale]],
      },
    });
  }

  for (const post of [...rustwhyPosts, ...flashPointPosts]) {
    const columnTitle = ARTICLE_SERIES[post.column].title[locale];
    const { title, description, pubDate } = post.entry.data;
    entries.push({
      sortDate: pubDate,
      item: {
        title: `${columnTitle} · ${title}`,
        description,
        pubDate: new Date(`${pubDate}T00:00:00Z`),
        link: columnPostUrl(locale, post.column, post.slug),
        categories: post.column === "rustwhy" ? [columnTitle, "Rust"] : [columnTitle],
      },
    });
  }

  entries.sort((a, b) => b.sortDate.localeCompare(a.sortDate) || (b.item.link ?? "").localeCompare(a.item.link ?? ""));

  return rss({
    title: `${t.siteTitle} · ${t.blogTitle}`,
    description: t.canopyLead,
    site: baseUrl,
    trailingSlash: true,
    xmlns: {
      atom: "http://www.w3.org/2005/Atom",
    },
    customData: `<language>${locale === "zh" ? "zh-CN" : "en-US"}</language><atom:link href="${feedUrl}" rel="self" type="application/rss+xml" />`,
    items: entries.map((entry) => entry.item),
  });
}
