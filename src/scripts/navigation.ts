import { homeUrl, type SurfaceKind } from "@/i18n/ui";
import { initEssayExplorer } from "@/scripts/essay-explorer";
import {
  applyDocumentTitle,
  applySwappedDoc,
  ensureStylesLoaded,
  fetchDoc,
  getDocTitle,
  getLoadedDocKey,
  getSurfaceKind,
  isStaticAssetPath,
  normalizeDocKey,
} from "@/scripts/page-loader";
import { setStoredLanguage, syncLanguageHint, toggleThemeWithFade } from "@/scripts/preferences";
import { captureReadingSpot, restoreReadingSpot } from "@/scripts/reading-spot";
import { syncScrollProgress } from "@/scripts/scroll-progress";
import { ascendToCanopy, descendFromCanopy, getCurrentSpace, setSavedLowerUrl } from "@/scripts/upper-space";
import { runViewTransition, type VtMode } from "@/scripts/view-transition";
import {
  captureWritingListSnapshot,
  computeRestoredWritingScrollY,
  getLastWritingSnapshot,
  restoreWritingFilterDetails,
} from "@/scripts/writing-snapshot";

if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

const SURFACE_RANK: Record<SurfaceKind, number> = {
  writing: 0,
  essay: 0.5,
  sfqc: 1,
  rustwhy: 2,
  about: 3,
  "not-found": 3.5,
};

declare global {
  interface Window {
    __applyNotFoundLocale?: (locale: "zh" | "en") => void;
  }
}

const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let navSeq = 0;

function saveOutgoingHistoryScroll(): void {
  const prev =
    typeof window.history.state === "object" && window.history.state !== null
      ? (window.history.state as Record<string, unknown>)
      : {};
  window.history.replaceState({ ...prev, scrollY: window.scrollY, space: getCurrentSpace() }, "", window.location.href);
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
  if (anchorEl instanceof HTMLDetailsElement) {
    anchorEl.open = true;
  }
  if (!anchorEl.hasAttribute("tabindex") && !anchorEl.matches("a, button, input, select, textarea")) {
    anchorEl.setAttribute("tabindex", "-1");
  }
  anchorEl.focus({ preventScroll: true });
  anchorEl.scrollIntoView({
    behavior: reducedMotion.matches ? "auto" : "smooth",
    block: "start",
  });
  if (anchorEl.matches(".gt, aside.note, details.more")) {
    anchorEl.classList.remove("is-target-flash");
    void anchorEl.offsetWidth;
    anchorEl.classList.add("is-target-flash");
    window.setTimeout(() => {
      anchorEl.classList.remove("is-target-flash");
    }, 2500);
  }
}

function getPaperDirection(currentKind: SurfaceKind, nextKind: SurfaceKind, targetPathname: string): VtMode {
  if (currentKind === nextKind) {
    const isIndexRoot =
      targetPathname === "/" ||
      targetPathname === "/en/" ||
      targetPathname === "/ideas/" ||
      targetPathname === "/en/ideas/" ||
      targetPathname === "/south-face-of-qc/" ||
      targetPathname === "/en/south-face-of-qc/" ||
      targetPathname === "/rustwhy/" ||
      targetPathname === "/en/rustwhy/";
    return isIndexRoot ? "paper-backward" : "paper-forward";
  }
  return SURFACE_RANK[nextKind] > SURFACE_RANK[currentKind] ? "paper-forward" : "paper-backward";
}

function resolveNextDocTitle(newDoc: Document, targetSpace: "canopy" | "content"): string {
  const raw = getDocTitle(newDoc);
  if (targetSpace === "canopy" && getSurfaceKind(newDoc) === "writing" && raw.startsWith("Ideas Reifying · ")) {
    return raw.replace(/^Ideas Reifying · /, "Reifying · ");
  }
  return raw;
}

function isDefaultCanopyUrl(url: URL, surfaceKind: SurfaceKind): boolean {
  return (
    surfaceKind === "writing" &&
    (url.pathname === "/" || url.pathname === "/en/") &&
    !url.searchParams.has("topic") &&
    !url.searchParams.has("tag") &&
    !url.searchParams.has("tags") &&
    !url.searchParams.has("sort")
  );
}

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

  // Same-page fragment anchors (e.g. TOC links and section jumps)
  if (
    targetUrl.pathname === window.location.pathname &&
    targetUrl.search === window.location.search &&
    targetUrl.hash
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
    if (getSurfaceKind(document) === "not-found" && typeof window.__applyNotFoundLocale === "function") {
      const targetLocale = link.dataset.langSwitch === "en" ? "en" : "zh";
      setStoredLanguage(targetLocale);
      void runViewTransition("fade", () => {
        if (getCurrentSpace() === "canopy") {
          window.history.replaceState(window.history.state, "", homeUrl(targetLocale));
        }
        window.__applyNotFoundLocale?.(targetLocale);
        syncLanguageHint();
      });
      return;
    }

    captureWritingListSnapshot();
    saveOutgoingHistoryScroll();
    const nextLang = link.dataset.langSwitch;
    setStoredLanguage(nextLang);

    const cleanUrl = new URL(targetUrl.href);
    const forceCanopy = cleanUrl.searchParams.get("space") === "canopy";
    cleanUrl.searchParams.delete("space");
    const stayInCanopy = getCurrentSpace() === "canopy" || forceCanopy;

    const nextLowerPathname = normalizeDocKey(cleanUrl.pathname);
    const visibleUrl = stayInCanopy
      ? nextLang === "zh"
        ? "/"
        : "/en/"
      : `${nextLowerPathname}${cleanUrl.search}${cleanUrl.hash}`;

    const prevMax = Math.max(0, root.scrollHeight - window.innerHeight);
    const prevRatio = prevMax > 0 ? window.scrollY / prevMax : 0;
    const wasAtTop = window.scrollY <= 4;
    const readingSpot = stayInCanopy ? null : captureReadingSpot();
    const seq = ++navSeq;

    void (async () => {
      try {
        const newDoc = await fetchDoc(nextLowerPathname);
        if (seq !== navSeq) return;
        await ensureStylesLoaded(newDoc);
        if (seq !== navSeq) return;

        const nextSpace = stayInCanopy ? "canopy" : "content";
        const nextTitle = resolveNextDocTitle(newDoc, nextSpace);
        applyDocumentTitle(nextTitle);

        await runViewTransition("fade", () => {
          window.history.pushState(null, "", visibleUrl);
          applySwappedDoc(
            newDoc,
            nextSpace,
            nextLowerPathname,
            () => {
              if (!stayInCanopy) {
                if (readingSpot && document.getElementById(readingSpot.id)) {
                  restoreReadingSpot(readingSpot);
                } else {
                  const nextMax = Math.max(0, root.scrollHeight - window.innerHeight);
                  window.scrollTo({ top: wasAtTop ? 0 : prevRatio * nextMax, behavior: "auto" });
                }
              } else {
                setSavedLowerUrl(`${nextLowerPathname}${cleanUrl.search}${cleanUrl.hash}`);
              }
            },
            nextTitle,
          );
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
    const targetDocKey = normalizeDocKey(targetUrl.pathname);
    if (targetDocKey === getLoadedDocKey() && targetUrl.search === window.location.search) {
      setSavedLowerUrl(`${targetDocKey}${targetUrl.search}${targetUrl.hash}`);
      descendFromCanopy(false);
      return;
    }

    const currentKind = getSurfaceKind(document);
    captureWritingListSnapshot();
    saveOutgoingHistoryScroll();
    const seq = ++navSeq;
    void (async () => {
      try {
        const newDoc = await fetchDoc(targetDocKey);
        if (seq !== navSeq) return;
        if (!newDoc.getElementById("lower-space")) {
          window.location.href = targetUrl.href;
          return;
        }
        await ensureStylesLoaded(newDoc);
        if (seq !== navSeq) return;

        const nextKind = getSurfaceKind(newDoc);
        const lastSnap = getLastWritingSnapshot();
        const returnSnap =
          currentKind !== "writing" && nextKind === "writing" && !targetUrl.search && lastSnap !== null
            ? lastSnap
            : null;
        const destSearch = returnSnap ? returnSnap.search : targetUrl.search;
        const destHash = targetUrl.hash;
        const nextUrl = `${targetDocKey}${destSearch}${destHash}`;

        const nextTitle = resolveNextDocTitle(newDoc, "content");
        applyDocumentTitle(nextTitle);
        window.history.pushState(null, "", nextUrl);
        applySwappedDoc(
          newDoc,
          "canopy",
          targetDocKey,
          () => {
            restoreWritingFilterDetails(returnSnap);
            window.scrollTo({ top: 0, behavior: "auto" });
          },
          nextTitle,
        );
        setSavedLowerUrl(nextUrl);
        let restoredY = 0;
        if (returnSnap) {
          root.dataset.snapping = "true";
          restoredY = computeRestoredWritingScrollY(targetDocKey, returnSnap);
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
    if (!targetUrl.hash) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
    }
    return;
  }

  // Open Upper Canopy smoothly from lower-space destinations (e.g. 404 directory)
  if (link.hasAttribute("data-open-canopy") && getCurrentSpace() !== "canopy") {
    event.preventDefault();
    saveOutgoingHistoryScroll();
    ascendToCanopy();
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
      const targetDocKey = normalizeDocKey(targetUrl.pathname);
      const newDoc = await fetchDoc(targetDocKey);
      if (seq !== navSeq) return;
      if (!newDoc.getElementById("lower-space")) {
        window.location.href = targetUrl.href;
        return;
      }
      await ensureStylesLoaded(newDoc);
      if (seq !== navSeq) return;

      const nextKind = getSurfaceKind(newDoc);
      const mode = getPaperDirection(currentKind, nextKind, targetDocKey);
      const lastSnap = getLastWritingSnapshot();
      const returnSnap =
        currentKind !== "writing" && nextKind === "writing" && !targetUrl.search && lastSnap !== null ? lastSnap : null;
      const destSearch = returnSnap ? returnSnap.search : targetUrl.search;

      const nextTitle = resolveNextDocTitle(newDoc, "content");
      applyDocumentTitle(nextTitle);

      await runViewTransition(mode, () => {
        window.history.pushState(null, "", `${targetDocKey}${destSearch}${targetUrl.hash}`);
        applySwappedDoc(
          newDoc,
          "content",
          targetDocKey,
          () => {
            if (returnSnap) {
              restoreWritingFilterDetails(returnSnap);
              const restoredY = computeRestoredWritingScrollY(targetDocKey, returnSnap);
              window.scrollTo({ top: restoredY, behavior: "auto" });
              window.history.replaceState({ scrollY: restoredY, space: "content" }, "", window.location.href);
            } else if (targetUrl.hash) {
              const anchor = findAnchorTarget(targetUrl.hash);
              if (anchor) anchor.scrollIntoView({ behavior: "auto", block: "start" });
              else window.scrollTo({ top: 0, behavior: "auto" });
            } else {
              window.scrollTo({ top: 0, behavior: "auto" });
              window.history.replaceState({ scrollY: 0, space: "content" }, "", window.location.href);
            }
          },
          nextTitle,
        );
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
  const destDocKey = normalizeDocKey(dest.pathname);
  const stateObj =
    typeof event.state === "object" && event.state !== null
      ? (event.state as { scrollY?: unknown; space?: unknown })
      : null;
  const savedHistoryScroll = typeof stateObj?.scrollY === "number" ? Math.max(0, stateObj.scrollY) : null;
  const savedSpace = stateObj?.space === "canopy" || stateObj?.space === "content" ? stateObj.space : null;

  if (destDocKey === getLoadedDocKey()) {
    const wantCanopy = savedSpace ? savedSpace === "canopy" : isDefaultCanopyUrl(dest, getSurfaceKind(document));
    if (wantCanopy && getCurrentSpace() !== "canopy") {
      ascendToCanopy();
    } else if (!wantCanopy && getCurrentSpace() === "canopy") {
      setSavedLowerUrl(`${destDocKey}${dest.search}${dest.hash}`);
      descendFromCanopy(savedHistoryScroll ?? false);
    }
    if (document.querySelector("[data-essay-list]")) {
      const listEl = document.querySelector<HTMLUListElement>("[data-essay-list]");
      if (listEl) delete listEl.dataset.initialized;
      initEssayExplorer();
    }
    if (dest.hash) {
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
      const newDoc = await fetchDoc(destDocKey);
      if (seq !== navSeq) return;
      await ensureStylesLoaded(newDoc);
      if (seq !== navSeq) return;

      const nextKind = getSurfaceKind(newDoc);
      const wantCanopy = savedSpace ? savedSpace === "canopy" : isDefaultCanopyUrl(dest, nextKind);
      const langChanged = (newDoc.documentElement.lang || "en") !== prevLang;
      const mode: VtMode = langChanged ? "fade" : getPaperDirection(currentKind, nextKind, destDocKey);

      const nextSpace = wantCanopy ? "canopy" : "content";
      const nextTitle = resolveNextDocTitle(newDoc, nextSpace);
      applyDocumentTitle(nextTitle);

      await runViewTransition(mode, () => {
        applySwappedDoc(
          newDoc,
          nextSpace,
          destDocKey,
          () => {
            if (!wantCanopy) {
              const lastSnap = getLastWritingSnapshot();
              if (nextKind === "writing") {
                restoreWritingFilterDetails(lastSnap);
              }
              let restoredY = 0;
              if (savedHistoryScroll !== null) {
                restoredY = savedHistoryScroll;
              } else if (nextKind === "writing" && lastSnap) {
                restoredY = computeRestoredWritingScrollY(destDocKey, lastSnap);
              }
              window.scrollTo({ top: restoredY, behavior: "auto" });
            } else {
              setSavedLowerUrl(`${destDocKey}${dest.search}${dest.hash}`);
            }
          },
          nextTitle,
        );
      });
    } catch (_err) {
      if (seq === navSeq) {
        window.location.reload();
      }
    }
  })();
});
