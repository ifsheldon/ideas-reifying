import type { Locale } from "@/i18n/ui";

export interface SeriesMeta {
  id: string;
  subdomain: string;
  title: Record<Locale, string>;
  intro: Record<Locale, readonly string[]>;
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
      "The first part, South Face of Quantum Error Correction, covers error correction. The next part turns to computation itself, read the way a computer scientist would: we start from tensors, treating states and gates as tensors and circuits as ways of combining them.",
      "The south face is not the only way up, and it does not replace the view from the north. Once you reach the summit and look back, the steep concepts on the north face stop being obstacles and become another side of the same mountain.",
    ],
  },
  firstPartTitle: {
    zh: "量子纠错的南坡：写给计算机背景学习者的量子纠错入门",
    en: "South Face of Quantum Error Correction: An introduction to QEC for CS learners",
  },
  firstPartSummary: {
    zh: "面向具备线性代数与基础量子计算背景的读者，从零构建直到 CSS 码与量子纠错码族全景地图。",
    en: "An interactive, circuit-first guide up to CSS codes and quantum error-correcting code families, featuring live interactive figures, margin side notes, and build-time KaTeX math.",
  },
};
