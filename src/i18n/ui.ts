export type Locale = "zh" | "en";

export const DEFAULT_LOCALE: Locale = "zh";

export function isLocale(value: string | undefined): value is Locale {
  return value === "zh" || value === "en";
}

export function homeUrl(locale: Locale): string {
  return locale === "zh" ? "/" : "/en/";
}

export function writingUrl(locale: Locale): string {
  return locale === "zh" ? "/#writing" : "/en/#writing";
}

export function aboutUrl(locale: Locale): string {
  return locale === "zh" ? "/about/" : "/en/about/";
}

export function seriesUrl(locale: Locale): string {
  return locale === "zh" ? "/south-face-of-quantum-computing/" : "/en/south-face-of-quantum-computing/";
}

export function sfqcQecUrl(locale: Locale): string {
  return locale === "zh" ? "/south-face-of-quantum-computing/qec/" : "/en/south-face-of-quantum-computing/qec/";
}

export function postUrl(locale: Locale, slug: string): string {
  return locale === "zh" ? `/blog/${slug}/` : `/en/blog/${slug}/`;
}

export interface UiStrings {
  siteTitle: string;
  tagline: string;
  eyebrow: string;
  heroTitle: string;
  heroLead: string;
  navWriting: string;
  navSeries: string;
  navAbout: string;
  seriesKicker: string;
  seriesCta: string;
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
  pinnedLabel: string;
  englishOnlyLabel: string;
  onlyEnglishNotice: string;
  backToIndex: string;
  tocTitle: string;
  switchLangTitle: string;
  switchToOtherLang: string;
  aboutHeading: string;
  aboutLead: string;
  footerCopyright: string;
}

export const UI_COPY: Record<Locale, UiStrings> = {
  zh: {
    siteTitle: "Ideas Reifying",
    tagline: "站在科技与人文的十字路口",
    eyebrow: "IDEAS REIFYING · 思考、构造与实验",
    heroTitle: "让抽象的想法慢慢凝结、成型为现实。",
    heroLead: "关注人机交互、Rust 系统与科学计算、AI 原生系统以及量子纠错。这里既有普通随笔，也有可交互的实验与长卷。",
    navWriting: "文章",
    navSeries: "专栏",
    navAbout: "关于",
    seriesKicker: "主题专栏",
    seriesCta: "进入专栏预览",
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
    pinnedLabel: "置顶",
    englishOnlyLabel: "仅英文",
    onlyEnglishNotice: "本文仅提供英文原文",
    backToIndex: "返回全部文章",
    tocTitle: "目录",
    switchLangTitle: "切换至英文",
    switchToOtherLang: "English",
    aboutHeading: "关于 Ideas Reifying",
    aboutLead: "站在科技与人文的十字路口，记录想法如何从混沌中破壳成型。",
    footerCopyright: "内容遵循 CC BY-SA 4.0 协议",
  },
  en: {
    siteTitle: "Ideas Reifying",
    tagline: "Where abstract ideas take tangible form",
    eyebrow: "IDEAS REIFYING · ESSAYS, SYSTEMS & EXPERIMENTS",
    heroTitle: "Where abstract ideas take tangible, runnable form.",
    heroLead:
      "Writing on human-computer interaction, Rust & scientific computing, AI-native systems, and quantum error correction. Built for essays, interactive figures, and standalone monographs.",
    navWriting: "Blogs",
    navSeries: "Series",
    navAbout: "About",
    seriesKicker: "Featured Column",
    seriesCta: "Preview Column",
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
    pinnedLabel: "Pinned",
    englishOnlyLabel: "EN Only",
    onlyEnglishNotice: "This essay is currently English-only.",
    backToIndex: "Back to all blogs",
    tocTitle: "Contents",
    switchLangTitle: "Switch to Chinese",
    switchToOtherLang: "中文",
    aboutHeading: "About Ideas Reifying",
    aboutLead: "At the intersection of technology and the humanities, watching raw ideas solidify into artifacts.",
    footerCopyright: "Licensed under CC BY-SA 4.0",
  },
};
