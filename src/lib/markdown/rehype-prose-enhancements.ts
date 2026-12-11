interface HastText {
  type: "text";
  value: string;
}

interface HastElement {
  type: "element";
  tagName: string;
  properties?: Record<string, unknown>;
  children: HastNode[];
}

interface MdxJsxAttribute {
  type: string;
  name?: string;
  value?: unknown;
}

interface MdxJsxFlowElement {
  type: "mdxJsxFlowElement";
  name?: string | null;
  attributes?: MdxJsxAttribute[];
  children: HastNode[];
}

interface HastRoot {
  type: "root";
  children: HastNode[];
}

type HastNode = HastRoot | HastElement | MdxJsxFlowElement | HastText | { type: string; children?: HastNode[] };

interface RehypeFile {
  data?: {
    astro?: {
      frontmatter?: Record<string, unknown>;
    };
  };
}

const HEADING_RE = /^h[1-6]$/;
const CUSTOM_ID_RE = /\s*\{#([A-Za-z0-9_-]+)\}\s*$/;

const SUBS: Record<string, string> = {
  "0": "₀",
  "1": "₁",
  "2": "₂",
  "3": "₃",
  "4": "₄",
  "5": "₅",
  "6": "₆",
  "7": "₇",
  "8": "₈",
  "9": "₉",
  "+": "₊",
  "-": "₋",
};

function isElement(node: HastNode | undefined): node is HastElement {
  return Boolean(node && node.type === "element" && "tagName" in node);
}

function isMdxJsxFlow(node: HastNode | undefined): node is MdxJsxFlowElement {
  return Boolean(node && node.type === "mdxJsxFlowElement" && "children" in node);
}

function isText(node: HastNode | undefined): node is HastText {
  return Boolean(node && node.type === "text" && "value" in node);
}

function hasClass(el: HastElement, cls: string): boolean {
  const cn = el.properties?.className;
  return Array.isArray(cn) && cn.includes(cls);
}

function isEqHighlightContainer(node: HastNode): node is HastElement | MdxJsxFlowElement {
  if (isElement(node) && node.tagName === "div") {
    return hasClass(node, "eq-highlight");
  }
  if (isMdxJsxFlow(node) && node.name === "div" && Array.isArray(node.attributes)) {
    return node.attributes.some(
      (attr) =>
        (attr.name === "class" || attr.name === "className") &&
        typeof attr.value === "string" &&
        attr.value.split(/\s+/).includes("eq-highlight"),
    );
  }
  return false;
}

function tex2uni(tex: string): string {
  return tex
    .replace(/\\ket\{([^}]*)\}/g, "|$1⟩")
    .replace(/_\{?([0-9+-]+)\}?/g, (_m, digits: string) => [...digits].map((ch) => SUBS[ch] ?? ch).join(""))
    .replace(/-/g, "−")
    .replace(/\\psi/g, "ψ")
    .replace(/\\[A-Za-z]+/g, "")
    .replace(/[{}]/g, "");
}

function findAnnotationText(node: HastNode): string | null {
  if (isElement(node) && node.tagName === "annotation") {
    const enc = node.properties?.encoding;
    if (enc === "application/x-tex") {
      return node.children
        .map((child) => (isText(child) ? child.value : ""))
        .join("")
        .trim();
    }
  }
  if ("children" in node && Array.isArray(node.children)) {
    for (const child of node.children) {
      const found = findAnnotationText(child);
      if (found !== null) return found;
    }
  }
  return null;
}

function extractHeaderLabelText(node: HastNode): string {
  if (isText(node)) return node.value;
  if (isElement(node) && hasClass(node, "katex")) {
    const tex = findAnnotationText(node);
    if (tex !== null) return tex2uni(tex);
  }
  if ("children" in node && Array.isArray(node.children)) {
    return node.children.map(extractHeaderLabelText).join("");
  }
  return "";
}

function extractCustomHeadingId(heading: HastElement): void {
  const children = heading.children;
  if (!children || children.length === 0) return;

  const last = children[children.length - 1];
  if (!isText(last)) return;

  const match = CUSTOM_ID_RE.exec(last.value);
  if (!match) return;

  const customId = match[1];
  last.value = last.value.slice(0, match.index);

  if (last.value.length === 0 && children.length > 1) {
    children.pop();
    const prev = children[children.length - 1];
    if (isText(prev)) {
      prev.value = prev.value.replace(/\s+$/, "");
    }
  }

  heading.properties = { ...(heading.properties ?? {}), id: customId };
}

function addStackedTableLabels(table: HastElement): void {
  const existingClasses = Array.isArray(table.properties?.className) ? (table.properties.className as string[]) : [];
  if (!existingClasses.includes("stack")) {
    table.properties = {
      ...(table.properties ?? {}),
      className: [...existingClasses, "stack"],
    };
  }

  const thead = table.children.find((child): child is HastElement => isElement(child) && child.tagName === "thead");
  if (!thead) return;

  const headerRow = thead.children.find((child): child is HastElement => isElement(child) && child.tagName === "tr");
  if (!headerRow) return;

  const labels = headerRow.children
    .filter((child): child is HastElement => isElement(child) && (child.tagName === "th" || child.tagName === "td"))
    .map((th) => extractHeaderLabelText(th).replace(/\s+/g, " ").trim());

  const tbody = table.children.find((child): child is HastElement => isElement(child) && child.tagName === "tbody");
  if (!tbody) return;

  for (const row of tbody.children) {
    if (!isElement(row) || row.tagName !== "tr") continue;
    let col = 0;
    for (const cell of row.children) {
      if (!isElement(cell) || (cell.tagName !== "td" && cell.tagName !== "th")) continue;
      const rawSpan = Number(cell.properties?.colSpan ?? cell.properties?.colspan ?? 1);
      const span = Number.isFinite(rawSpan) && rawSpan > 0 ? rawSpan : 1;
      if (cell.tagName === "td") {
        cell.properties = { ...(cell.properties ?? {}), "data-l": labels[col] ?? "" };
      }
      col += span;
    }
  }
}

function createNumberedEquationNode(displaySpan: HastElement, eqNo: number, big: boolean): HastElement {
  return {
    type: "element",
    tagName: "div",
    properties: {
      id: `eq-${eqNo}`,
      className: big ? ["eq", "big"] : ["eq"],
    },
    children: [
      {
        type: "element",
        tagName: "div",
        properties: { className: ["eqf"] },
        children: [displaySpan],
      },
      {
        type: "element",
        tagName: "span",
        properties: { className: ["eqno"] },
        children: [{ type: "text", value: `(${eqNo})` }],
      },
    ],
  };
}

function findDisplayMathChild(container: HastElement | MdxJsxFlowElement): HastElement | null {
  for (const child of container.children) {
    if (isElement(child) && hasClass(child, "katex-display")) {
      return child;
    }
    if (isElement(child) && child.tagName === "p") {
      const span = child.children.find(
        (grand): grand is HastElement => isElement(grand) && hasClass(grand, "katex-display"),
      );
      if (span) return span;
    }
  }
  return null;
}

function applyEquationNumbering(root: HastRoot): void {
  let eqNo = 0;
  for (let i = 0; i < root.children.length; i += 1) {
    const child = root.children[i];
    if (isElement(child) && hasClass(child, "katex-display")) {
      eqNo += 1;
      root.children[i] = createNumberedEquationNode(child, eqNo, false);
      continue;
    }
    if (isEqHighlightContainer(child)) {
      const displaySpan = findDisplayMathChild(child);
      if (displaySpan) {
        eqNo += 1;
        root.children[i] = createNumberedEquationNode(displaySpan, eqNo, true);
      }
    }
  }
}

function walkChildren(parent: HastRoot | HastElement | MdxJsxFlowElement, stackedTables: boolean): void {
  const children = parent.children;
  for (let i = 0; i < children.length; i += 1) {
    const child = children[i];
    if (!isElement(child)) {
      if (isMdxJsxFlow(child) && Array.isArray(child.children)) {
        walkChildren(child, stackedTables);
      }
      continue;
    }

    if (HEADING_RE.test(child.tagName)) {
      extractCustomHeadingId(child);
    }

    if (child.tagName === "table" && !(isElement(parent) && hasClass(parent, "prose-table-wrap"))) {
      walkChildren(child, stackedTables);
      if (stackedTables) {
        addStackedTableLabels(child);
      }
      children[i] = {
        type: "element",
        tagName: "div",
        properties: {
          className: ["prose-table-wrap"],
          tabIndex: 0,
          role: "region",
          "aria-label": "Table",
        },
        children: [child],
      };
      continue;
    }

    if (Array.isArray(child.children)) {
      walkChildren(child, stackedTables);
    }
  }
}

/**
 * Extracts Zola-style `{#custom-id}` heading suffixes into `id` attributes
 * before Astro's `rehypeHeadingIds` collects headings, wraps Markdown tables
 * in an accessible horizontally scrollable region, and optionally applies
 * opt-in equation numbering (`numberEquations`) and stacked mobile tables
 * (`stackedTables`) via frontmatter.
 */
export function rehypeProseEnhancements() {
  return function transformer(tree: HastRoot, file?: RehypeFile): void {
    if (!tree || !Array.isArray(tree.children)) return;
    const frontmatter = file?.data?.astro?.frontmatter ?? {};
    const stackedTables = frontmatter.stackedTables === true;
    const numberEquations = frontmatter.numberEquations === true;

    walkChildren(tree, stackedTables);
    if (numberEquations) {
      applyEquationNumbering(tree);
    }
  };
}
