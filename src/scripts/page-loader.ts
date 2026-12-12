import type { SurfaceKind } from "@/i18n/ui";
import { initArticleToc } from "@/scripts/article-toc";
import { initEssayExplorer } from "@/scripts/essay-explorer";
import { initMarginNotes } from "@/scripts/margin-notes";
import { syncLanguageHint } from "@/scripts/preferences";
import { syncScrollProgress } from "@/scripts/scroll-progress";
import { initSfqcFigures } from "@/scripts/sfqc/mount";
import { setSavedLowerUrl, setSpaceImmediate } from "@/scripts/upper-space";

const htmlCache = new Map<string, string>();

export function normalizeDocKey(pathname: string): string {
  if (pathname === "/") return "/ideas/";
  if (pathname === "/en/") return "/en/ideas/";
  return pathname;
}

let currentDocKey = normalizeDocKey(window.location.pathname);

export function getLoadedDocKey(): string {
  return currentDocKey;
}

export function isStaticAssetPath(pathname: string): boolean {
  return !pathname.endsWith("/") && /\.[a-z0-9]+$/i.test(pathname);
}

async function fetchHtml(pathname: string): Promise<string> {
  const key = normalizeDocKey(pathname);
  const cached = htmlCache.get(key);
  if (cached) return cached;
  const response = await fetch(key, { headers: { Accept: "text/html" } });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${key}`);
  }
  const html = await response.text();
  htmlCache.set(key, html);
  return html;
}

export function prefetchUrl(url: URL): void {
  if (url.origin !== window.location.origin) return;
  if (isStaticAssetPath(url.pathname)) return;
  const key = normalizeDocKey(url.pathname);
  if (key === getLoadedDocKey()) return;
  if (htmlCache.has(key)) return;
  void fetchHtml(key).catch(() => {});
}

export async function fetchDoc(pathname: string): Promise<Document> {
  const html = await fetchHtml(pathname);
  return new DOMParser().parseFromString(html, "text/html");
}

export async function ensureStylesLoaded(newDoc: Document): Promise<void> {
  const existingHrefs = new Set(
    Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
      .map((link) => link.getAttribute("href"))
      .filter((href): href is string => Boolean(href)),
  );

  const pendingLinks: Promise<void>[] = [];
  for (const link of Array.from(newDoc.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))) {
    const href = link.getAttribute("href");
    if (!href || existingHrefs.has(href)) continue;
    existingHrefs.add(href);
    const clone = link.cloneNode(true) as HTMLLinkElement;
    pendingLinks.push(
      new Promise<void>((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve();
        };
        clone.addEventListener("load", finish, { once: true });
        clone.addEventListener("error", finish, { once: true });
        window.setTimeout(finish, 1500);
        document.head.appendChild(clone);
      }),
    );
  }

  const existingViteIds = new Set(
    Array.from(document.head.querySelectorAll<HTMLStyleElement>("style[data-vite-dev-id]"))
      .map((s) => s.getAttribute("data-vite-dev-id"))
      .filter((id): id is string => Boolean(id)),
  );
  const existingInlineBodies = new Set(
    Array.from(document.head.querySelectorAll<HTMLStyleElement>("style:not([data-vite-dev-id])")).map(
      (s) => s.textContent ?? "",
    ),
  );

  for (const styleEl of Array.from(newDoc.head.querySelectorAll<HTMLStyleElement>("style"))) {
    const viteId = styleEl.getAttribute("data-vite-dev-id");
    if (viteId) {
      if (existingViteIds.has(viteId)) continue;
      existingViteIds.add(viteId);
    } else {
      const text = styleEl.textContent ?? "";
      if (existingInlineBodies.has(text)) continue;
      existingInlineBodies.add(text);
    }
    document.head.appendChild(styleEl.cloneNode(true));
  }

  if (pendingLinks.length > 0) {
    await Promise.all(pendingLinks);
  }
}

export function getDocTitle(doc: Document): string {
  return doc.head.querySelector("title")?.textContent?.trim() || doc.title;
}

export function applyDocumentTitle(nextTitle: string): void {
  if (!nextTitle) return;
  let titleEl = document.head.querySelector("title");
  if (!titleEl) {
    titleEl = document.createElement("title");
    document.head.appendChild(titleEl);
  }
  if (titleEl.textContent !== nextTitle) {
    titleEl.textContent = nextTitle;
  }
  if (document.title !== nextTitle) {
    document.title = nextTitle;
  }
}

function syncHeadMetadata(newDoc: Document, titleOverride?: string): void {
  const nextTitle = titleOverride ?? getDocTitle(newDoc);
  applyDocumentTitle(nextTitle);

  const metaSelectors = [
    'meta[name="description"]',
    'meta[property="og:title"]',
    'meta[property="og:description"]',
    'meta[property="og:url"]',
  ];
  for (const sel of metaSelectors) {
    const nextMeta = newDoc.head.querySelector<HTMLMetaElement>(sel);
    const currMeta = document.head.querySelector<HTMLMetaElement>(sel);
    if (nextMeta && currMeta) {
      const value =
        sel === 'meta[property="og:title"]' && titleOverride ? nextTitle : (nextMeta.getAttribute("content") ?? "");
      currMeta.setAttribute("content", value);
    } else if (nextMeta && !currMeta) {
      document.head.appendChild(nextMeta.cloneNode(true));
    } else if (!nextMeta && currMeta) {
      currMeta.remove();
    }
  }

  const nextRobots = newDoc.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
  const currRobots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (nextRobots && currRobots) {
    currRobots.setAttribute("content", nextRobots.getAttribute("content") ?? "");
  } else if (nextRobots && !currRobots) {
    document.head.appendChild(nextRobots.cloneNode(true));
  } else if (!nextRobots && currRobots) {
    currRobots.remove();
  }

  const nextCanonical = newDoc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  const currCanonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (nextCanonical && currCanonical) {
    currCanonical.setAttribute("href", nextCanonical.getAttribute("href") ?? "");
  } else if (nextCanonical && !currCanonical) {
    document.head.appendChild(nextCanonical.cloneNode(true));
  } else if (!nextCanonical && currCanonical) {
    currCanonical.remove();
  }

  for (const el of document.head.querySelectorAll('link[rel="alternate"][hreflang]')) {
    el.remove();
  }
  for (const el of newDoc.head.querySelectorAll('link[rel="alternate"][hreflang]')) {
    document.head.appendChild(el.cloneNode(true));
  }
}

export function getSurfaceKind(doc: Document = document): SurfaceKind {
  const val = doc.documentElement.dataset.surfaceKind;
  if (val === "essay" || val === "sfqc" || val === "rustwhy" || val === "about" || val === "not-found") return val;
  return "writing";
}

export function applySwappedDoc(
  newDoc: Document,
  nextSpace: "canopy" | "content",
  fetchedPathname: string,
  applyScroll?: () => void,
  titleOverride?: string,
): void {
  const root = document.documentElement;
  syncHeadMetadata(newDoc, titleOverride);

  root.lang = newDoc.documentElement.lang || "en";
  root.dataset.surfaceKind = newDoc.documentElement.dataset.surfaceKind || "writing";

  const nextCanopy = newDoc.getElementById("upper-canopy");
  const currCanopy = document.getElementById("upper-canopy");
  if (nextCanopy && currCanopy) {
    const label = nextCanopy.getAttribute("aria-label");
    if (label) currCanopy.setAttribute("aria-label", label);

    const nextImg = nextCanopy.querySelector<HTMLImageElement>(".cover-sculpture img");
    const currImg = currCanopy.querySelector<HTMLImageElement>(".cover-sculpture img");
    if (nextImg && currImg) {
      currImg.setAttribute("alt", nextImg.getAttribute("alt") ?? "");
    }

    const nextPane = nextCanopy.querySelector(".cover-pane");
    const currPane = currCanopy.querySelector(".cover-pane");
    if (nextPane && currPane) {
      currPane.innerHTML = nextPane.innerHTML;
    }
  }

  const nextLower = newDoc.getElementById("lower-space");
  const currLower = document.getElementById("lower-space");
  if (nextLower && currLower) {
    currLower.innerHTML = nextLower.innerHTML;
  }

  const nextDocKey = normalizeDocKey(fetchedPathname);
  currentDocKey = nextDocKey;
  if (nextSpace === "canopy") {
    setSavedLowerUrl(`${nextDocKey}${window.location.search}${window.location.hash}`);
  } else {
    setSavedLowerUrl(`${window.location.pathname}${window.location.search}${window.location.hash}`);
  }
  initEssayExplorer();
  applyScroll?.();
  setSpaceImmediate(nextSpace);
  initArticleToc();
  initMarginNotes();
  initSfqcFigures();
  syncLanguageHint();
  syncScrollProgress();
}

const idlePrefetch = () => {
  document.querySelectorAll<HTMLAnchorElement>("#upper-canopy a[href]").forEach((link) => {
    try {
      prefetchUrl(new URL(link.href, window.location.origin));
    } catch (_err) {}
  });
};

const ric = (
  window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  }
).requestIdleCallback;

if (typeof ric === "function") {
  ric(idlePrefetch, { timeout: 1200 });
} else {
  window.setTimeout(idlePrefetch, 300);
}

function handleHoverPrefetch(event: Event) {
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
  try {
    prefetchUrl(new URL(link.href, window.location.origin));
  } catch (_err) {}
}

document.addEventListener("pointerenter", handleHoverPrefetch, true);
document.addEventListener("focusin", handleHoverPrefetch);
