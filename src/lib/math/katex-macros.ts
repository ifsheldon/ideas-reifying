/** Shared KaTeX macro definitions used across Markdown/MDX, components, and client diagrams. */
export const KATEX_MACROS: Record<string, string> = {
  "\\xor": "\\mathbin{\\mathrm{XOR}}",
  "\\T": "{\\mathrm T}",
  "\\rank": "\\operatorname{rank}",
  "\\Span": "\\operatorname{span}",
  "\\abs": "\\lvert #1\\rvert",
  "\\norm": "\\lVert #1\\rVert",
  "\\smat": "\\left(\\begin{smallmatrix}#1\\end{smallmatrix}\\right)",
  "\\ketbra": "\\lvert #1\\rangle\\langle #2\\rvert",
};
