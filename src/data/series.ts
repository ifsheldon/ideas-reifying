import type { Locale } from "@/i18n/ui";

export interface SeriesMeta {
  id: string;
  subdomain: string;
  title: Record<Locale, string>;
  subtitle: Record<Locale, string>;
  firstPartMeta: Record<Locale, string>;
  firstPartTitle: Record<Locale, string>;
  firstPartSummary: Record<Locale, string>;
}

export const FEATURED_SERIES: SeriesMeta = {
  id: "sfqc",
  subdomain: "south-face-of-qc.reify.ing",
  title: {
    zh: "量子计算的南面",
    en: "South Face of Quantum Computing",
  },
  subtitle: {
    zh: "从计算机科学视角攀登量子计算的南坡：先见问题，再建电路与计算直觉。",
    en: "Climbing the gentler south face of quantum computing from a computer science perspective: problems first, circuits and computation before physics shorthand.",
  },
  firstPartMeta: {
    zh: "篇章一 · 交互式长文 · 4 部分 15 步",
    en: "PART I · INTERACTIVE MONOGRAPH · 4 PARTS, 15 STEPS",
  },
  firstPartTitle: {
    zh: "量子纠错的南坡：写给计算机背景学习者的量子纠错入门",
    en: "South Face of Quantum Error Correction: An introduction to QEC for CS learners",
  },
  firstPartSummary: {
    zh: "面向具备线性代数与基础量子计算背景的读者，从零构建直到 CSS 码与量子纠错码族全景地图，包含 9 组实时交互实验图解、双栏旁注与构建期公式排版。",
    en: "An interactive, circuit-first guide up to CSS codes and quantum error-correcting code families, featuring live interactive figures, margin side notes, and build-time KaTeX math.",
  },
};
