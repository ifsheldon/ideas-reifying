import type { Locale } from "@/i18n/ui";

export interface SeriesPartItem {
  href: string;
  title: string;
  summary: string;
}

export interface SeriesMeta {
  id: "sfqc" | "rustwhy";
  navKey: "sfqc" | "rustwhy";
  surfaceKind: "sfqc" | "rustwhy";
  zhPath: string;
  enPath: string;
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  cardSummary: Record<Locale, string>;
  intro: Record<Locale, readonly string[]>;
}

export const SFQC_SERIES: SeriesMeta = {
  id: "sfqc",
  navKey: "sfqc",
  surfaceKind: "sfqc",
  zhPath: "/south-face-of-qc/",
  enPath: "/en/south-face-of-qc/",
  title: {
    zh: "量子计算的南面",
    en: "South Face of Quantum Computing",
  },
  description: {
    zh: "这个系列从比特、程序和线性代数出发，先提出计算问题，再让形式体系作为答案出现，带领计算机学习者从南坡攀登量子计算。",
    en: "An interactive guide to quantum computing for computer science learners, starting from computational questions before introducing physical formalism.",
  },
  cardSummary: {
    zh: "从比特、程序和线性代数出发，先提出计算上的问题，再让形式体系作为答案出现，为计算机背景的学习者换一条南坡的路走近量子计算。",
    en: "Starting from bits, programs, and linear algebra, posing computational questions first and letting the physical formalism arrive as their answer: a gentler route up quantum computing for CS learners.",
  },
  intro: {
    zh: [
      "登山的人常说，一座山的北坡往往险峻：背阴、积冰，裂缝藏在雪下。南坡向阳，路缓一些，更适合第一次上山的人。",
      '量子计算的教学，大多走的是北坡。我们习惯从物理出发，先讲量子力学的公设、Hilbert 空间和测量；或者从理论出发，先搭起一整套形式体系，再回头看它能做什么。这些概念自有其美，物理学家也正是这样走上来的。可对于从计算机科学过来的学习者，每一个没有说明"为什么需要它"的概念，都是一道藏在雪下的裂缝：公式看得懂，却不知道自己为什么站在这里，下一步该往哪里走。',
      "这个系列想换一条路，从南坡上山。我们从计算机学习者已经熟悉的东西出发，比如比特、程序和线性代数：先提出一个计算上的问题，再让形式体系作为答案出现，物理名词留到后面，当作路标上的名字。路会走得慢一些，但每一步都踩在实地上。",
      "当然，南坡不是唯一的路，也替代不了北坡的风景。等走到山顶再回头看，北坡上那些陡峭的概念，就不再是障碍，而是同一座山的另一面。",
    ],
    en: [
      "Climbers will tell you that the north face of a mountain is often the hard one: shaded, icy, with crevasses hidden under the snow. The south face gets the sun, its slopes are gentler, and it is the usual way up for a first climb.",
      "Most teaching of quantum computing takes the north face. It starts from physics, with the postulates of quantum mechanics, Hilbert spaces and measurement, or from theory, building a full formalism first and only later showing what it is for. These concepts have their own beauty, and physicists reached the summit this way. But for a learner coming from computer science, every concept introduced before its purpose is a hidden crevasse: the equations make sense, yet it is unclear why you are standing here or where the next step goes.",
      "This series takes the other route, up the south face. We start from what computer science learners already know, such as bits, programs and linear algebra. Each step first poses a computational question and then lets the formalism arrive as its answer; physics names come later, as labels on the signposts. The pace is slower, but every step stands on solid ground.",
      "The south face is of course not the only way up, and it does not replace the view from the north. Once you reach the summit and look back, the steep concepts on the north face stop being obstacles and become another side of the same mountain.",
    ],
  },
};

export const SFQC_FIRST_PART: Record<"title" | "summary", Record<Locale, string>> = {
  title: {
    zh: "量子纠错的南坡：写给计算机背景学习者的量子纠错入门",
    en: "South Face of Quantum Error Correction: An introduction to QEC for CS learners",
  },
  summary: {
    zh: "本指南是一条通往 CSS 码及其各大码族的登山路线，写给懂线性代数和量子计算基础、却没学过物理和经典编码理论的读者。每一步都从一个问题出发，公式、术语和物理概念都只作为答案出场；每个术语也都用它所做的计算来定义。",
    en: "This guide is a route up to CSS codes, and the code families built from them, for learners who know linear algebra and basic quantum computing but no physics or classical coding theory. Every step starts from a problem. Each formula, term or piece of physics enters only as the answer to that problem, and every term is defined by what it computes.",
  },
};

export const RUSTWHY_SERIES: SeriesMeta = {
  id: "rustwhy",
  navKey: "rustwhy",
  surfaceKind: "rustwhy",
  zhPath: "/rustwhy/",
  enPath: "/en/rustwhy/",
  title: {
    zh: "RustWhy",
    en: "RustWhy",
  },
  description: {
    zh: '这里整理了一些 Rust 独特的特性，并且尝试解释为什么需要这些特性。这里不回答 "Why Rust?" 而是希望汇集一些对 Rust 的思考。',
    en: 'This column examines distinctive features and design choices in Rust and explores why the language is shaped the way it is. Rather than answering "Why Rust?", it gathers reflections on the reasoning behind Rust itself.',
  },
  cardSummary: {
    zh: '围绕关联类型、无继承、无重载与无缺省参数等设计取舍，追问 Rust 特性背后的"为什么"。',
    en: "Exploring why Rust made key design choices around associated types, no class inheritance, no ad-hoc overloading, and no default parameters.",
  },
  intro: {
    zh: [
      '这里整理了一些 Rust 独特的特性，并且尝试解释为什么需要这些特性。这里不回答 "Why Rust?" 而是希望汇集一些对 Rust 的思考。',
    ],
    en: [
      'This column examines distinctive features and design choices in Rust and explores why the language is shaped the way it is. Rather than answering "Why Rust?", it gathers reflections on the reasoning behind Rust itself.',
    ],
  },
};
