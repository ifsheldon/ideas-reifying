export type Locale = "zh" | "en";

export type ArticleColumnId = "rustwhy" | "flash-point";
export type SeriesId = "sfqc" | ArticleColumnId;
export type NavSection = "writing" | SeriesId | "about";
export type SurfaceKind = NavSection | "essay" | "not-found";

export function homeUrl(locale: Locale): string {
  return locale === "zh" ? "/" : "/en/";
}

export function writingUrl(locale: Locale): string {
  return locale === "zh" ? "/ideas/" : "/en/ideas/";
}

export function aboutUrl(locale: Locale): string {
  return locale === "zh" ? "/about/" : "/en/about/";
}

export function sfqcUrl(locale: Locale): string {
  return locale === "zh" ? "/south-face-of-qc/" : "/en/south-face-of-qc/";
}

export function sfqcPostUrl(locale: Locale, slug: string): string {
  return locale === "zh" ? `/south-face-of-qc/${slug}/` : `/en/south-face-of-qc/${slug}/`;
}

export function rustwhyUrl(locale: Locale): string {
  return locale === "zh" ? "/rustwhy/" : "/en/rustwhy/";
}

export function flashPointUrl(locale: Locale): string {
  return locale === "zh" ? "/flash-point/" : "/en/flash-point/";
}

export function columnPostUrl(locale: Locale, column: ArticleColumnId, slug: string): string {
  const index = column === "rustwhy" ? rustwhyUrl(locale) : flashPointUrl(locale);
  return `${index}${slug}/`;
}

export function postUrl(locale: Locale, slug: string): string {
  return locale === "zh" ? `/ideas/${slug}/` : `/en/ideas/${slug}/`;
}

export function rssUrl(locale: Locale): string {
  return locale === "zh" ? "/rss.xml" : "/en/rss.xml";
}

export function formatDotDate(isoDate: string): string {
  return isoDate.replace(/-/g, ".");
}

export interface UiStrings {
  siteTitle: string;
  blogTitle: string;
  canopyWritingHeading: string;
  canopyProjectsHeading: string;
  canopyBlogsLabel: string;
  tagline: string;
  canopyLead: string;
  heroLead: string;
  navWriting: string;
  navSfqc: string;
  navRustWhy: string;
  navFlashPoint: string;
  navAbout: string;
  featuredColumnsKicker: string;
  explorerKicker: string;
  sortLabel: string;
  topicLabel: string;
  sortLatest: string;
  sortCurated: string;
  advancedFilter: string;
  matchModeLabel: string;
  matchAny: string;
  matchAll: string;
  clearFilter: string;
  activeTagPrefix: string;
  emptyState: string;
  englishOnlyLabel: string;
  onlyEnglishNotice: string;
  updatedPrefix: string;
  backToIndex: string;
  tocTitle: string;
  switchLangTitle: string;
  switchToOtherLang: string;
  aboutHeading: string;
  aboutLead: string;
  footerCopyright: string;
  rssLabel: string;
  rssTitle: string;
  notFoundDocTitle: string;
  notFoundKicker: string;
  notFoundHeading: string;
  notFoundLead: string;
  notFoundPathLabel: string;
  notFoundBlogDesc: string;
  notFoundHomeTitle: string;
}

export const UI_COPY: Record<Locale, UiStrings> = {
  zh: {
    siteTitle: "Reifying",
    blogTitle: "Ideas Reifying",
    canopyWritingHeading: "写作专栏",
    canopyProjectsHeading: "开源项目",
    canopyBlogsLabel: "Ideas Reifying 博客",
    tagline: "站在科技与人文的十字路口",
    canopyLead:
      "Reifying 个人站点：收录 Ideas Reifying 博客、《量子计算的南面》交互长卷、RustWhy 语言设计随笔和《火星文》科幻小说。",
    heroLead: "关注人机交互、Rust 系统与科学计算、AI 原生系统以及量子纠错。这里既有普通随笔，也有可交互的实验与长卷。",
    navWriting: "博客",
    navSfqc: "量子计算的南面",
    navRustWhy: "RustWhy",
    navFlashPoint: "火星文",
    navAbout: "关于",
    featuredColumnsKicker: "主题专栏",
    explorerKicker: "全部文章与随笔",
    sortLabel: "排序",
    topicLabel: "主题",
    sortLatest: "按最新",
    sortCurated: "按精选",
    advancedFilter: "高级筛选",
    matchModeLabel: "匹配",
    matchAny: "任一标签",
    matchAll: "全部标签",
    clearFilter: "清除筛选",
    activeTagPrefix: "已选标签：",
    emptyState: "该条件下暂无文章。",
    englishOnlyLabel: "仅英文",
    onlyEnglishNotice: "本文仅提供英文原文",
    updatedPrefix: "更新于",
    backToIndex: "返回全部博客",
    tocTitle: "目录",
    switchLangTitle: "切换至英文",
    switchToOtherLang: "English",
    aboutHeading: "关于 Reifying",
    aboutLead: "站在科技与人文的十字路口，记录想法如何从混沌中破壳成型。",
    footerCopyright: "内容遵循 CC BY-SA 4.0 协议",
    rssLabel: "RSS",
    rssTitle: "Reifying 中文订阅源 (RSS)",
    notFoundDocTitle: "404 · 找不到页面 | Reifying",
    notFoundKicker: "404 · 未找到页面",
    notFoundHeading: "找不到这个页面",
    notFoundLead: "这个地址可能已经移动、拼写有误，或者这里的想法还没有落笔成型。你可以从下面的入口继续浏览。",
    notFoundPathLabel: "当前路径：",
    notFoundBlogDesc: "关于人机交互、Rust 系统与科学计算、AI 原生系统与量子纠错的文章与随笔。",
    notFoundHomeTitle: "首页封面",
  },
  en: {
    siteTitle: "Reifying",
    blogTitle: "Ideas Reifying",
    canopyWritingHeading: "Writing",
    canopyProjectsHeading: "Open Source Projects",
    canopyBlogsLabel: "Blogs - Ideas Reifying",
    tagline: "Where abstract ideas take tangible form",
    canopyLead:
      "Personal site of Reifying, featuring the Ideas Reifying blog, the South Face of Quantum Computing guide, RustWhy essays, and science fiction in Flash Point.",
    heroLead:
      "Writing on human-computer interaction, Rust & scientific computing, AI-native systems, and quantum error correction. Built for essays, interactive figures, and standalone monographs.",
    navWriting: "Blogs",
    navSfqc: "South Face of Quantum Computing",
    navRustWhy: "RustWhy",
    navFlashPoint: "Flash Point",
    navAbout: "About",
    featuredColumnsKicker: "Featured Columns",
    explorerKicker: "Blogs",
    sortLabel: "Sort",
    topicLabel: "Topics",
    sortLatest: "Latest",
    sortCurated: "Curated",
    advancedFilter: "Advanced filter",
    matchModeLabel: "Match",
    matchAny: "Any",
    matchAll: "All",
    clearFilter: "Clear filter",
    activeTagPrefix: "Tags:",
    emptyState: "No blogs match the current filter.",
    englishOnlyLabel: "EN Only",
    onlyEnglishNotice: "This essay is currently English-only.",
    updatedPrefix: "Updated",
    backToIndex: "Back to all blogs",
    tocTitle: "Contents",
    switchLangTitle: "Switch to Chinese",
    switchToOtherLang: "中文",
    aboutHeading: "About Reifying",
    aboutLead: "At the intersection of technology and the humanities, watching raw ideas solidify into artifacts.",
    footerCopyright: "Licensed under CC BY-SA 4.0",
    rssLabel: "RSS",
    rssTitle: "Reifying English RSS Feed",
    notFoundDocTitle: "404 · Page Not Found | Reifying",
    notFoundKicker: "404 · NOT FOUND",
    notFoundHeading: "Page not found",
    notFoundLead:
      "This address may have moved, contain a typo, or point to an idea that has not taken form yet. Continue from one of the sections below.",
    notFoundPathLabel: "Requested path: ",
    notFoundBlogDesc:
      "Essays on human-computer interaction, Rust and scientific computing, AI-native systems, and quantum error correction.",
    notFoundHomeTitle: "Home Cover",
  },
};
