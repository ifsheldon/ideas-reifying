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

interface HastRoot {
  type: "root";
  children: HastNode[];
}

type HastNode = HastRoot | HastElement | HastText | { type: string; children?: HastNode[] };

const HEADING_RE = /^h[1-6]$/;
const CUSTOM_ID_RE = /\s*\{#([A-Za-z0-9_-]+)\}\s*$/;

function isElement(node: HastNode | undefined): node is HastElement {
  return Boolean(node && node.type === "element" && "tagName" in node);
}

function isText(node: HastNode | undefined): node is HastText {
  return Boolean(node && node.type === "text" && "value" in node);
}

function hasClass(el: HastElement, cls: string): boolean {
  const cn = el.properties?.className;
  return Array.isArray(cn) && cn.includes(cls);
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

function walkChildren(parent: HastRoot | HastElement): void {
  const children = parent.children;
  for (let i = 0; i < children.length; i += 1) {
    const child = children[i];
    if (!isElement(child)) continue;

    if (HEADING_RE.test(child.tagName)) {
      extractCustomHeadingId(child);
    }

    if (child.tagName === "table" && !(isElement(parent) && hasClass(parent, "prose-table-wrap"))) {
      walkChildren(child);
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
      walkChildren(child);
    }
  }
}

/**
 * Extracts Zola-style `{#custom-id}` heading suffixes into `id` attributes
 * before Astro's `rehypeHeadingIds` collects headings, and wraps Markdown tables
 * in an accessible horizontally scrollable region.
 */
export function rehypeProseEnhancements() {
  return function transformer(tree: HastRoot): void {
    if (tree && Array.isArray(tree.children)) {
      walkChildren(tree);
    }
  };
}
