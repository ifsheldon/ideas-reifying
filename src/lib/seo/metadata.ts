import type { Locale } from "@/i18n/ui";

export const SITE_URL = "https://reify.ing";
export const SITE_NAME = "Reifying";
export const DEFAULT_OG_IMAGE_PATH = "/og-default.jpg";
export const DEFAULT_OG_IMAGE_WIDTH = 1200;
export const DEFAULT_OG_IMAGE_HEIGHT = 630;

export const AUTHOR_PERSON = {
  "@type": "Person",
  name: "ifsheldon",
  url: `${SITE_URL}/about/`,
  sameAs: ["https://github.com/ifsheldon"],
} as const;

export type OgType = "website" | "article";

export interface OgImageMeta {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
}

export interface ArticleMeta {
  publishedTime: string;
  modifiedTime?: string;
  section?: string;
  tags?: readonly string[];
}

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export type JsonLdObject = Record<string, unknown>;

export function toAbsoluteUrl(pathOrUrl: string, siteBase: string = SITE_URL): string {
  if (/^https?:\/\//.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const cleanBase = siteBase.replace(/\/$/, "");
  const normalizedPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${cleanBase}${normalizedPath}`;
}

/**
 * Escapes `<` before serializing JSON-LD so embedded script tags cannot prematurely close `<script>`.
 */
export function serializeJsonLd(data: JsonLdObject | readonly JsonLdObject[]): string {
  const payload = Array.isArray(data) ? { "@context": "https://schema.org", "@graph": data } : data;
  return JSON.stringify(payload).replace(/</g, "\\u003c");
}

function schemaLanguage(locale: Locale): string {
  return locale === "zh" ? "zh-CN" : "en";
}

export function buildBreadcrumbJsonLd(items: readonly BreadcrumbItem[]): JsonLdObject {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildWebsiteJsonLd(locale: Locale, description: string): JsonLdObject {
  const sitePageUrl = locale === "zh" ? `${SITE_URL}/` : `${SITE_URL}/en/`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: SITE_NAME,
        alternateName: "Ideas Reifying",
        url: sitePageUrl,
        description,
        inLanguage: schemaLanguage(locale),
        publisher: { "@id": `${SITE_URL}/about/#person` },
      },
      {
        ...AUTHOR_PERSON,
        "@id": `${SITE_URL}/about/#person`,
      },
    ],
  };
}

export function buildProfilePageJsonLd(
  locale: Locale,
  url: string,
  description: string,
  breadcrumbs: readonly BreadcrumbItem[],
): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": `${url}#profile`,
        url,
        name: SITE_NAME,
        description,
        inLanguage: schemaLanguage(locale),
        mainEntity: {
          ...AUTHOR_PERSON,
          "@id": `${SITE_URL}/about/#person`,
        },
      },
      buildBreadcrumbJsonLd(breadcrumbs),
    ],
  };
}

export function buildCollectionPageJsonLd(opts: {
  locale: Locale;
  url: string;
  name: string;
  description: string;
  breadcrumbs: readonly BreadcrumbItem[];
}): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${opts.url}#collection`,
        url: opts.url,
        name: opts.name,
        description: opts.description,
        inLanguage: schemaLanguage(opts.locale),
        isPartOf: { "@id": `${SITE_URL}/#website` },
        author: { "@id": `${SITE_URL}/about/#person` },
      },
      buildBreadcrumbJsonLd(opts.breadcrumbs),
    ],
  };
}

export function buildArticleJsonLd(opts: {
  schemaType: "BlogPosting" | "TechArticle";
  locale: Locale;
  url: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  imageUrl: string;
  keywords?: readonly string[];
  articleSection?: string;
  breadcrumbs: readonly BreadcrumbItem[];
}): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": opts.schemaType,
        "@id": `${opts.url}#article`,
        headline: opts.headline,
        description: opts.description,
        datePublished: opts.datePublished,
        dateModified: opts.dateModified ?? opts.datePublished,
        inLanguage: schemaLanguage(opts.locale),
        image: opts.imageUrl,
        url: opts.url,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": opts.url,
        },
        isPartOf: { "@id": `${SITE_URL}/#website` },
        author: AUTHOR_PERSON,
        publisher: AUTHOR_PERSON,
        ...(opts.articleSection ? { articleSection: opts.articleSection } : {}),
        ...(opts.keywords && opts.keywords.length > 0 ? { keywords: opts.keywords } : {}),
      },
      buildBreadcrumbJsonLd(opts.breadcrumbs),
    ],
  };
}
