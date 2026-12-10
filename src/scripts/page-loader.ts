import type { SurfaceKind } from "@/i18n/ui";
import { initArticleToc } from "@/scripts/article-toc";
import { initEssayExplorer } from "@/scripts/essay-explorer";
import { syncLanguageHint } from "@/scripts/preferences";
import { syncScrollProgress } from "@/scripts/scroll-progress";
import { initSfqcGuide } from "@/scripts/sfqc/layout";
import { setSpaceImmediate } from "@/scripts/upper-space";

const SFQC_HOST = "south-face-of-qc.reify.ing";
const MAIN_ORIGIN = "https://ideas.reify.ing";

const htmlCache = new Map<string, string>();
let currentPathname = window.location.pathname;

export function getLoadedPathname(): string {
  return currentPathname;
}

export function isStaticAssetPath(pathname: string): boolean {
  return !pathname.endsWith("/") && /\.[a-z0-9]+$/i.test(pathname);
}

async function fetchHtml(pathname: string): Promise<string> {
  const cached = htmlCache.get(pathname);
  if (cached) return cached;
  const response = await fetch(pathname, { headers: { Accept: "text/html" } });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${pathname}`);
  }
  const html = await response.text();
  htmlCache.set(pathname, html);
  return html;
}

export function prefetchUrl(url: URL): void {
  if (url.origin !== window.location.origin) return;
  if (isStaticAssetPath(url.pathname)) return;
  if (url.pathname === window.location.pathname) return;
  if (htmlCache.has(url.pathname)) return;
  void fetchHtml(url.pathname).catch(() => {});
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

function syncHeadMetadata(newDoc: Document): void {
  document.title = newDoc.title;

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
      currMeta.setAttribute("content", nextMeta.getAttribute("content") ?? "");
    }
  }

  const nextCanonical = newDoc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  const currCanonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (nextCanonical && currCanonical) {
    currCanonical.setAttribute("href", nextCanonical.getAttribute("href") ?? "");
  }

  for (const el of document.head.querySelectorAll('link[rel="alternate"][hreflang]')) {
    el.remove();
  }
  for (const el of newDoc.head.querySelectorAll('link[rel="alternate"][hreflang]')) {
    document.head.appendChild(el.cloneNode(true));
  }
}

export function normalizeSubdomainLinks(scope: ParentNode = document): void {
  if (window.location.hostname !== SFQC_HOST) return;
  scope.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) => {
    if (a.dataset.subdomainNormalized === "1" || a.hasAttribute("data-open-canopy")) return;
    const raw = a.getAttribute("href");
    if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:")) return;
    if (raw.startsWith("http://") || raw.startsWith("https://")) return;

    let url: URL;
    try {
      url = new URL(raw, window.location.origin);
    } catch (_err) {
      return;
    }

    const { pathname, search, hash } = url;
    if (pathname.startsWith("/south-face-of-quantum-computing/") || pathname === "/south-face-of-quantum-computing") {
      const stripped = pathname.slice("/south-face-of-quantum-computing".length) || "/";
      a.setAttribute("href", `${stripped}${search}${hash}`);
      a.dataset.subdomainNormalized = "1";
    } else if (
      pathname.startsWith("/en/south-face-of-quantum-computing/") ||
      pathname === "/en/south-face-of-quantum-computing"
    ) {
      const rest = pathname.slice("/en/south-face-of-quantum-computing".length) || "/";
      a.setAttribute("href", `/en${rest}${search}${hash}`);
      a.dataset.subdomainNormalized = "1";
    } else if (
      pathname === "/" ||
      pathname === "/en/" ||
      pathname.startsWith("/blog/") ||
      pathname.startsWith("/en/blog/") ||
      pathname.startsWith("/about/") ||
      pathname.startsWith("/en/about/") ||
      pathname.startsWith("/rust/") ||
      pathname.startsWith("/en/rust/")
    ) {
      a.setAttribute("href", `${MAIN_ORIGIN}${pathname}${search}${hash}`);
      a.dataset.subdomainNormalized = "1";
    }
  });
}

export function getSurfaceKind(doc: Document = document): SurfaceKind {
  const val = doc.documentElement.dataset.surfaceKind;
  if (val === "essay" || val === "series" || val === "about") return val;
  return "writing";
}

export function applySwappedDoc(newDoc: Document, nextSpace: "canopy" | "content", applyScroll?: () => void): void {
  const root = document.documentElement;
  syncHeadMetadata(newDoc);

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

  normalizeSubdomainLinks(document);
  currentPathname = window.location.pathname;
  initEssayExplorer();
  applyScroll?.();
  setSpaceImmediate(nextSpace);
  initArticleToc();
  initSfqcGuide();
  syncLanguageHint();
  syncScrollProgress();
}

normalizeSubdomainLinks(document);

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
