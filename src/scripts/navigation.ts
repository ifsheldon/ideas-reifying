import { initArticleToc } from "@/scripts/article-toc";
import { initEssayExplorer } from "@/scripts/essay-explorer";
import { syncScrollProgress } from "@/scripts/scroll-progress";
import { captureReadingSpot, initSfqcGuide, restoreReadingSpot } from "@/scripts/sfqc/layout";
import { ascendToCanopy, descendFromCanopy, getCurrentSpace, setSpaceImmediate } from "@/scripts/upper-space";
import { runViewTransition, type VtMode } from "@/scripts/view-transition";

const LANG_KEY = "reifying_lang";
const THEME_KEY = "color-scheme";
const WRITING_STATE_KEY = "reifying_writing_list_state";
const SFQC_HOST = "south-face-of-qc.reify.ing";
const MAIN_ORIGIN = "https://ideas.reify.ing";

interface WritingListSnapshot {
  pathname: string;
  search: string;
  scrollY: number;
  advOpen: boolean;
  anchorSlug: string | null;
  anchorTop: number;
}

if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

type SurfaceKind = "writing" | "essay" | "series" | "about";

const SURFACE_RANK: Record<SurfaceKind, number> = {
  writing: 0,
  essay: 0.5,
  series: 1,
  about: 2,
};

const root = document.documentElement;
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const htmlCache = new Map<string, string>();
let navSeq = 0;
let currentPathname = window.location.pathname;
let lastWritingSnapshot: WritingListSnapshot | null = readWritingSnapshot();
let writingCaptureRaf = 0;

function readWritingSnapshot(): WritingListSnapshot | null {
  try {
    const raw = sessionStorage.getItem(WRITING_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WritingListSnapshot>;
    if (
      typeof parsed.pathname === "string" &&
      typeof parsed.search === "string" &&
      typeof parsed.scrollY === "number" &&
      typeof parsed.advOpen === "boolean" &&
      typeof parsed.anchorTop === "number"
    ) {
      return {
        pathname: parsed.pathname,
        search: parsed.search,
        scrollY: parsed.scrollY,
        advOpen: parsed.advOpen,
        anchorSlug: typeof parsed.anchorSlug === "string" ? parsed.anchorSlug : null,
        anchorTop: parsed.anchorTop,
      };
    }
  } catch (_err) {}
  return null;
}

function captureWritingListSnapshot(): void {
  if (getSurfaceKind(document) !== "writing" || getCurrentSpace() !== "content") return;

  let anchorSlug: string | null = null;
  let anchorTop = 0;
  for (const item of document.querySelectorAll<HTMLLIElement>(".essay-item")) {
    if (item.hidden) continue;
    const rect = item.getBoundingClientRect();
    if (rect.bottom > 72) {
      const link = item.querySelector<HTMLAnchorElement>(".essay-title-link");
      if (link) {
        try {
          const linkPath = new URL(link.href, window.location.origin).pathname;
          anchorSlug = /^(?:\/en)?\/blog\/([^/]+)\/$/.exec(linkPath)?.[1] ?? null;
          anchorTop = rect.top;
        } catch (_err) {}
      }
      break;
    }
  }

  const snap: WritingListSnapshot = {
    pathname: window.location.pathname,
    search: window.location.search,
    scrollY: window.scrollY,
    advOpen: Boolean(document.querySelector<HTMLDetailsElement>("[data-advanced-filter]")?.open),
    anchorSlug,
    anchorTop,
  };
  lastWritingSnapshot = snap;
  try {
    sessionStorage.setItem(WRITING_STATE_KEY, JSON.stringify(snap));
  } catch (_err) {}
}

function saveOutgoingHistoryScroll(): void {
  const prev =
    typeof window.history.state === "object" && window.history.state !== null
      ? (window.history.state as Record<string, unknown>)
      : {};
  window.history.replaceState({ ...prev, scrollY: window.scrollY, space: getCurrentSpace() }, "", window.location.href);
}

function computeRestoredWritingScrollY(targetPathname: string, snap: WritingListSnapshot): number {
  const maxScroll = Math.max(0, root.scrollHeight - window.innerHeight);
  if (snap.pathname === targetPathname) {
    return Math.min(maxScroll, Math.max(0, snap.scrollY));
  }
  if (snap.anchorSlug) {
    const matchingLink = document.querySelector<HTMLAnchorElement>(
      `.essay-item:not([hidden]) a.essay-title-link[href$="/blog/${snap.anchorSlug}/"]`,
    );
    const item = matchingLink?.closest<HTMLElement>(".essay-item");
    if (item) {
      const top = window.scrollY + item.getBoundingClientRect().top - snap.anchorTop;
      return Math.min(maxScroll, Math.max(0, top));
    }
  }
  return Math.min(maxScroll, Math.max(0, snap.scrollY));
}

window.addEventListener(
  "scroll",
  () => {
    if (getSurfaceKind(document) !== "writing" || getCurrentSpace() !== "content") return;
    if (writingCaptureRaf) return;
    writingCaptureRaf = window.requestAnimationFrame(() => {
      writingCaptureRaf = 0;
      captureWritingListSnapshot();
    });
  },
  { passive: true },
);

window.addEventListener("reifying:explorer-change", () => {
  captureWritingListSnapshot();
});

function getMetaColorScheme(): HTMLMetaElement | null {
  return document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
}

function getRenderedScheme(): "light" | "dark" {
  const content = getMetaColorScheme()?.getAttribute("content") ?? "light dark";
  if (content === "light" || content === "dark") return content;
  return darkQuery.matches ? "dark" : "light";
}

export function syncLanguageHint(): void {
  try {
    const pageLang = root.lang.startsWith("zh") ? "zh" : "en";
    const stored = localStorage.getItem(LANG_KEY);
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language || "en"];
    const browserLang = String(langs[0] || "en")
      .toLowerCase()
      .startsWith("zh")
      ? "zh"
      : "en";
    const preferred = stored === "zh" || stored === "en" ? stored : browserLang;
    document.querySelectorAll<HTMLElement>("[data-lang-switch]").forEach((el) => {
      if (preferred !== pageLang) {
        el.dataset.langHint = "available";
      } else {
        delete el.dataset.langHint;
      }
    });
  } catch (_err) {}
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

function isStaticAssetPath(pathname: string): boolean {
  return !pathname.endsWith("/") && /\.[a-z0-9]+$/i.test(pathname);
}

function prefetchUrl(url: URL): void {
  if (url.origin !== window.location.origin) return;
  if (isStaticAssetPath(url.pathname)) return;
  if (url.pathname === window.location.pathname) return;
  if (htmlCache.has(url.pathname)) return;
  void fetchHtml(url.pathname).catch(() => {});
}

async function fetchDoc(pathname: string): Promise<Document> {
  const html = await fetchHtml(pathname);
  return new DOMParser().parseFromString(html, "text/html");
}

async function ensureStylesLoaded(newDoc: Document): Promise<void> {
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

function normalizeSubdomainLinks(scope: ParentNode = document): void {
  if (window.location.hostname !== SFQC_HOST) return;
  scope.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) => {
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
    } else if (
      pathname.startsWith("/en/south-face-of-quantum-computing/") ||
      pathname === "/en/south-face-of-quantum-computing"
    ) {
      const rest = pathname.slice("/en/south-face-of-quantum-computing".length) || "/";
      a.setAttribute("href", `/en${rest}${search}${hash}`);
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
    }
  });
}

normalizeSubdomainLinks(document);

function applySwappedDoc(newDoc: Document, nextSpace: "canopy" | "content", applyScroll?: () => void): void {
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

function findAnchorTarget(hash: string): HTMLElement | null {
  const rawId = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!rawId) return null;
  try {
    return document.getElementById(decodeURIComponent(rawId));
  } catch (_err) {
    return document.getElementById(rawId);
  }
}

function scrollToAnchorTarget(anchorEl: HTMLElement): void {
  if (!anchorEl.hasAttribute("tabindex") && !anchorEl.matches("a, button, input, select, textarea")) {
    anchorEl.setAttribute("tabindex", "-1");
  }
  anchorEl.focus({ preventScroll: true });
  anchorEl.scrollIntoView({
    behavior: reducedMotion.matches ? "auto" : "smooth",
    block: "start",
  });
  if (anchorEl.classList.contains("gt")) {
    anchorEl.classList.remove("is-target-flash");
    void anchorEl.offsetWidth;
    anchorEl.classList.add("is-target-flash");
    window.setTimeout(() => {
      anchorEl.classList.remove("is-target-flash");
    }, 2500);
  }
}

function getSurfaceKind(doc: Document = document): SurfaceKind {
  const val = doc.documentElement.dataset.surfaceKind;
  if (val === "essay" || val === "series" || val === "about") return val;
  return "writing";
}

function getPaperDirection(currentKind: SurfaceKind, nextKind: SurfaceKind, targetPathname: string): VtMode {
  if (currentKind === nextKind) {
    return targetPathname === "/" || targetPathname === "/en/" ? "paper-backward" : "paper-forward";
  }
  return SURFACE_RANK[nextKind] > SURFACE_RANK[currentKind] ? "paper-forward" : "paper-backward";
}

let themeActiveController: AbortController | null = null;
let activeThemeBtn: HTMLElement | null = null;

function isPointerInside(el: HTMLElement, ev: PointerEvent): boolean {
  const rect = el.getBoundingClientRect();
  return ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom;
}

function toggleThemeWithFade(triggerBtn?: HTMLElement | null): void {
  themeActiveController?.abort();
  themeActiveController = null;
  if (activeThemeBtn && activeThemeBtn !== triggerBtn) {
    delete activeThemeBtn.dataset.themeActive;
  }

  const meta = getMetaColorScheme();
  const current = getRenderedScheme();
  const target: "light" | "dark" = current === "dark" ? "light" : "dark";
  const system: "light" | "dark" = darkQuery.matches ? "dark" : "light";

  const controller = new AbortController();
  themeActiveController = controller;
  activeThemeBtn = triggerBtn ?? null;
  let movedOutsideDuringVt = false;

  if (triggerBtn) {
    triggerBtn.dataset.themeActive = "true";
    document.addEventListener(
      "pointermove",
      (ev: PointerEvent) => {
        if (!isPointerInside(triggerBtn, ev)) {
          movedOutsideDuringVt = true;
        }
      },
      { passive: true, signal: controller.signal },
    );
  }

  void runViewTransition("fade", () => {
    try {
      if (target === system) {
        localStorage.removeItem(THEME_KEY);
        meta?.setAttribute("content", "light dark");
      } else {
        localStorage.setItem(THEME_KEY, target);
        meta?.setAttribute("content", target);
      }
    } catch (_err) {
      meta?.setAttribute("content", target);
    }
  }).finally(() => {
    if (!triggerBtn || controller.signal.aborted) return;

    const clearActive = () => {
      if (controller.signal.aborted) return;
      controller.abort();
      delete triggerBtn.dataset.themeActive;
      if (activeThemeBtn === triggerBtn) activeThemeBtn = null;
    };

    if (movedOutsideDuringVt) {
      clearActive();
      return;
    }

    window.requestAnimationFrame(() => {
      if (controller.signal.aborted) return;
      document.addEventListener(
        "pointermove",
        (ev: PointerEvent) => {
          if (!isPointerInside(triggerBtn, ev)) {
            clearActive();
          }
        },
        { passive: true, signal: controller.signal },
      );
      triggerBtn.addEventListener("blur", clearActive, { signal: controller.signal });
    });
  });
}

window.addEventListener("storage", (event) => {
  if (event.key !== THEME_KEY) return;
  const val = event.newValue;
  getMetaColorScheme()?.setAttribute("content", val === "light" || val === "dark" ? val : "light dark");
});

// Prefetch canopy targets once idle and other internal links on hover/focus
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

// Delegated click handler for theme toggle, language switch, canopy links, and lower-space pages
document.addEventListener("click", (event) => {
  if (event.defaultPrevented) return;
  const target = event.target as Element | null;
  if (!target) return;

  if (target.closest(".explorer-stage") && getSurfaceKind(document) === "writing" && getCurrentSpace() === "content") {
    window.requestAnimationFrame(() => {
      captureWritingListSnapshot();
    });
  }

  const themeBtn = target.closest<HTMLElement>("[data-theme-toggle]");
  if (themeBtn) {
    event.preventDefault();
    toggleThemeWithFade(themeBtn);
    return;
  }

  const link = target.closest<HTMLAnchorElement>("a[href]");
  if (!link) return;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.target === "_blank" || link.hasAttribute("download")) return;
  if (link.hasAttribute("data-open-canopy")) return;

  const rawHref = link.getAttribute("href") ?? "";
  if (!rawHref || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) return;

  let targetUrl: URL;
  try {
    targetUrl = new URL(link.href, window.location.origin);
  } catch (_err) {
    return;
  }

  if (targetUrl.origin !== window.location.origin) return;
  if (isStaticAssetPath(targetUrl.pathname)) return;

  // Same-page fragment anchors (e.g. TOC links and section jumps), except #writing scroll-to-top
  if (
    targetUrl.pathname === window.location.pathname &&
    targetUrl.search === window.location.search &&
    targetUrl.hash &&
    targetUrl.hash !== "#writing"
  ) {
    const anchorEl = findAnchorTarget(targetUrl.hash);
    if (anchorEl) {
      event.preventDefault();
      if (window.location.hash !== targetUrl.hash) {
        saveOutgoingHistoryScroll();
        window.history.pushState(null, "", `${window.location.pathname}${window.location.search}${targetUrl.hash}`);
      }
      scrollToAnchorTarget(anchorEl);
    }
    return;
  }

  // Case A: Language switch with smooth fade and preserved scroll progress / space
  if (link.hasAttribute("data-lang-switch")) {
    event.preventDefault();
    captureWritingListSnapshot();
    saveOutgoingHistoryScroll();
    const nextLang = link.dataset.langSwitch;
    if (nextLang === "zh" || nextLang === "en") {
      try {
        localStorage.setItem(LANG_KEY, nextLang);
      } catch (_err) {}
    }

    const cleanUrl = new URL(targetUrl.href);
    const forceCanopy = cleanUrl.searchParams.get("space") === "canopy";
    cleanUrl.searchParams.delete("space");
    const stayInCanopy = getCurrentSpace() === "canopy" || forceCanopy;

    if (!stayInCanopy && (cleanUrl.pathname === "/" || cleanUrl.pathname === "/en/") && !cleanUrl.hash) {
      cleanUrl.hash = "#writing";
    }

    const prevMax = Math.max(0, root.scrollHeight - window.innerHeight);
    const prevRatio = prevMax > 0 ? window.scrollY / prevMax : 0;
    const wasAtTop = window.scrollY <= 4;
    const readingSpot = stayInCanopy ? null : captureReadingSpot();
    const seq = ++navSeq;

    void (async () => {
      try {
        const newDoc = await fetchDoc(cleanUrl.pathname);
        if (seq !== navSeq) return;
        await ensureStylesLoaded(newDoc);
        if (seq !== navSeq) return;

        await runViewTransition("fade", () => {
          window.history.pushState(null, "", `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
          applySwappedDoc(newDoc, stayInCanopy ? "canopy" : "content", () => {
            if (!stayInCanopy) {
              if (readingSpot && document.getElementById(readingSpot.id)) {
                restoreReadingSpot(readingSpot);
              } else {
                const nextMax = Math.max(0, root.scrollHeight - window.innerHeight);
                window.scrollTo({ top: wasAtTop ? 0 : prevRatio * nextMax, behavior: "auto" });
              }
            }
          });
        });
      } catch (_err) {
        if (seq === navSeq) {
          window.location.href = targetUrl.href;
        }
      }
    })();
    return;
  }

  // Case B: Navigation from Upper Canopy (glide down directly to destination page)
  if (link.hasAttribute("data-canopy-nav") || getCurrentSpace() === "canopy") {
    event.preventDefault();
    if (targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search) {
      descendFromCanopy(false);
      return;
    }

    const currentKind = getSurfaceKind(document);
    captureWritingListSnapshot();
    saveOutgoingHistoryScroll();
    const seq = ++navSeq;
    void (async () => {
      try {
        const newDoc = await fetchDoc(targetUrl.pathname);
        if (seq !== navSeq) return;
        if (!newDoc.getElementById("lower-space")) {
          window.location.href = targetUrl.href;
          return;
        }
        await ensureStylesLoaded(newDoc);
        if (seq !== navSeq) return;

        const nextKind = getSurfaceKind(newDoc);
        const wantWritingRestore =
          currentKind !== "writing" && nextKind === "writing" && !targetUrl.search && lastWritingSnapshot !== null;
        const returnSnap = wantWritingRestore ? lastWritingSnapshot : null;
        const destSearch = returnSnap ? returnSnap.search : targetUrl.search;
        const destHash = targetUrl.hash || (returnSnap ? "#writing" : "");

        window.history.pushState(null, "", `${targetUrl.pathname}${destSearch}${destHash}`);
        applySwappedDoc(newDoc, "canopy", () => {
          if (returnSnap?.advOpen) {
            const detailsEl = document.querySelector<HTMLDetailsElement>("[data-advanced-filter]");
            if (detailsEl) detailsEl.open = true;
          }
          window.scrollTo({ top: 0, behavior: "auto" });
        });
        let restoredY = 0;
        if (returnSnap) {
          root.dataset.snapping = "true";
          restoredY = computeRestoredWritingScrollY(targetUrl.pathname, returnSnap);
        }
        syncScrollProgress();
        descendFromCanopy(returnSnap ? restoredY : true);
      } catch (_err) {
        if (seq === navSeq) {
          window.location.href = targetUrl.href;
        }
      }
    })();
    return;
  }

  // Same-URL click inside Lower Space
  if (targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search) {
    if (targetUrl.hash === "#writing") {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    return;
  }

  // Case C: Lower Space page navigation with directional paper-sheet sliding
  event.preventDefault();
  const currentKind = getSurfaceKind(document);
  captureWritingListSnapshot();
  saveOutgoingHistoryScroll();
  const seq = ++navSeq;

  void (async () => {
    try {
      const newDoc = await fetchDoc(targetUrl.pathname);
      if (seq !== navSeq) return;
      if (!newDoc.getElementById("lower-space")) {
        window.location.href = targetUrl.href;
        return;
      }
      await ensureStylesLoaded(newDoc);
      if (seq !== navSeq) return;

      const nextKind = getSurfaceKind(newDoc);
      const mode = getPaperDirection(currentKind, nextKind, targetUrl.pathname);
      const returnSnap =
        currentKind !== "writing" && nextKind === "writing" && !targetUrl.search && lastWritingSnapshot !== null
          ? lastWritingSnapshot
          : null;
      const destSearch = returnSnap ? returnSnap.search : targetUrl.search;

      await runViewTransition(mode, () => {
        window.history.pushState(null, "", `${targetUrl.pathname}${destSearch}${targetUrl.hash}`);
        applySwappedDoc(newDoc, "content", () => {
          if (returnSnap) {
            if (returnSnap.advOpen) {
              const detailsEl = document.querySelector<HTMLDetailsElement>("[data-advanced-filter]");
              if (detailsEl) detailsEl.open = true;
            }
            const restoredY = computeRestoredWritingScrollY(targetUrl.pathname, returnSnap);
            window.scrollTo({ top: restoredY, behavior: "auto" });
            window.history.replaceState({ scrollY: restoredY, space: "content" }, "", window.location.href);
          } else if (targetUrl.hash && targetUrl.hash !== "#writing") {
            const anchor = findAnchorTarget(targetUrl.hash);
            if (anchor) anchor.scrollIntoView({ behavior: "auto", block: "start" });
            else window.scrollTo({ top: 0, behavior: "auto" });
          } else {
            window.scrollTo({ top: 0, behavior: "auto" });
            window.history.replaceState({ scrollY: 0, space: "content" }, "", window.location.href);
          }
        });
      });

      if (seq === navSeq) {
        const main = document.querySelector<HTMLElement>(".page-main");
        if (main && (document.activeElement === document.body || !document.activeElement)) {
          main.focus({ preventScroll: true });
        }
      }
    } catch (_err) {
      if (seq === navSeq) {
        window.location.href = targetUrl.href;
      }
    }
  })();
});

// History back/forward sync
window.addEventListener("popstate", (event: PopStateEvent) => {
  const dest = new URL(window.location.href);
  const wantCanopy =
    (dest.pathname === "/" || dest.pathname === "/en/") &&
    dest.hash !== "#writing" &&
    !dest.searchParams.has("topic") &&
    !dest.searchParams.has("tag") &&
    !dest.searchParams.has("tags") &&
    !dest.searchParams.has("sort");

  const stateObj =
    typeof event.state === "object" && event.state !== null
      ? (event.state as { scrollY?: unknown; space?: unknown })
      : null;
  const savedHistoryScroll = typeof stateObj?.scrollY === "number" ? Math.max(0, stateObj.scrollY) : null;

  if (dest.pathname === currentPathname) {
    if (wantCanopy && getCurrentSpace() !== "canopy") {
      ascendToCanopy();
    } else if (!wantCanopy && getCurrentSpace() === "canopy") {
      descendFromCanopy(savedHistoryScroll ?? false);
    }
    if (document.querySelector("[data-essay-list]")) {
      const listEl = document.querySelector<HTMLUListElement>("[data-essay-list]");
      if (listEl) delete listEl.dataset.initialized;
      initEssayExplorer();
    }
    if (dest.hash && dest.hash !== "#writing") {
      const anchorEl = findAnchorTarget(dest.hash);
      if (anchorEl) scrollToAnchorTarget(anchorEl);
    } else if (savedHistoryScroll !== null && !wantCanopy) {
      window.scrollTo({ top: savedHistoryScroll, behavior: "auto" });
      syncScrollProgress();
    } else if (!dest.hash && getCurrentSpace() === "content") {
      window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
    }
    return;
  }

  const prevLang = root.lang;
  const currentKind = getSurfaceKind(document);
  const seq = ++navSeq;

  void (async () => {
    try {
      const newDoc = await fetchDoc(dest.pathname);
      if (seq !== navSeq) return;
      await ensureStylesLoaded(newDoc);
      if (seq !== navSeq) return;

      const nextKind = getSurfaceKind(newDoc);
      const langChanged = (newDoc.documentElement.lang || "en") !== prevLang;
      const mode: VtMode = langChanged ? "fade" : getPaperDirection(currentKind, nextKind, dest.pathname);

      await runViewTransition(mode, () => {
        applySwappedDoc(newDoc, wantCanopy ? "canopy" : "content", () => {
          if (!wantCanopy) {
            if (nextKind === "writing" && lastWritingSnapshot?.advOpen) {
              const detailsEl = document.querySelector<HTMLDetailsElement>("[data-advanced-filter]");
              if (detailsEl) detailsEl.open = true;
            }
            let restoredY = 0;
            if (savedHistoryScroll !== null) {
              restoredY = savedHistoryScroll;
            } else if (nextKind === "writing" && lastWritingSnapshot) {
              restoredY = computeRestoredWritingScrollY(dest.pathname, lastWritingSnapshot);
            }
            window.scrollTo({ top: restoredY, behavior: "auto" });
          }
        });
      });
    } catch (_err) {
      if (seq === navSeq) {
        window.location.reload();
      }
    }
  })();
});
