import type { Lang } from "@/lib/sfqc/i18n";
import { syncScrollProgress } from "@/scripts/scroll-progress";
import { mountSfqcFigures } from "@/scripts/sfqc/figures";
import { createSfqcHelpers, type Env } from "@/scripts/sfqc/helpers";

export interface ReadingSpot {
  id: string;
  top: number;
}

let activeCleanup: (() => void) | null = null;
let spotRestoreCleanup: (() => void) | null = null;

function topSectionIdFor(id: string): string {
  if (id === "assumed-knowledge" || id === "conventions" || id === "the-map-of-steps") return "start";
  if (id.startsWith("step-")) {
    const n = +id.slice(5);
    if (n <= 6) return "part-1";
    if (n <= 10) return "part-2";
    if (n <= 12) return "part-3";
    return "part-4";
  }
  return id;
}

export function captureReadingSpot(): ReadingSpot | null {
  if (window.scrollY <= 4) return null;
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(
      ".sfqc-guide .doc h2[id], .sfqc-guide .doc h3[id], .sfqc-guide .doc .anchor[id], .prose h2[id], .prose h3[id]",
    ),
  );
  if (candidates.length === 0) return null;

  const threshold = window.innerHeight * 0.38;
  let best: HTMLElement | null = null;
  for (const el of candidates) {
    if (el.getBoundingClientRect().top < threshold) {
      best = el;
    } else {
      break;
    }
  }
  if (!best) best = candidates[0];
  return { id: best.id, top: best.getBoundingClientRect().top };
}

export function restoreReadingSpot(spot: ReadingSpot): void {
  spotRestoreCleanup?.();
  spotRestoreCleanup = null;

  const target = document.getElementById(spot.id);
  if (!target) return;

  const align = () => {
    const el = document.getElementById(spot.id);
    if (!el) return;
    const nextTop = window.scrollY + el.getBoundingClientRect().top - spot.top;
    window.scrollTo({ top: Math.max(0, nextTop), behavior: "auto" });
  };

  align();

  const ctl = new AbortController();
  const docEl = document.querySelector<HTMLElement>(".sfqc-guide .doc");
  let ro: ResizeObserver | null = null;
  const stop = () => {
    ctl.abort();
    ro?.disconnect();
    ro = null;
    if (spotRestoreCleanup === stop) spotRestoreCleanup = null;
  };
  spotRestoreCleanup = stop;

  if (docEl) {
    let roRaf = 0;
    ro = new ResizeObserver(() => {
      if (ctl.signal.aborted || roRaf) return;
      roRaf = window.requestAnimationFrame(() => {
        roRaf = 0;
        if (!ctl.signal.aborted) align();
      });
    });
    ro.observe(docEl);
  }
  for (const ev of ["wheel", "touchstart", "pointerdown", "keydown"] as const) {
    window.addEventListener(ev, stop, { passive: true, signal: ctl.signal });
  }
  document.fonts?.ready.then(() => {
    if (!ctl.signal.aborted) {
      window.requestAnimationFrame(() => {
        if (!ctl.signal.aborted) align();
      });
    }
  });
  const timer = window.setTimeout(stop, 1200);
  ctl.signal.addEventListener("abort", () => window.clearTimeout(timer), { once: true });
}

export function initSfqcGuide(): void {
  activeCleanup?.();
  activeCleanup = null;

  const root = document.querySelector<HTMLElement>(".sfqc-guide");
  const doc = root?.querySelector<HTMLElement>(".doc");
  if (!root || !doc) return;

  const lang: Lang = root.dataset.sfqcLang === "zh" ? "zh" : "en";
  const ctl = new AbortController();
  const env: Env = { signal: ctl.signal, observers: [], rafs: [] };

  const cleanup = () => {
    ctl.abort();
    for (const o of env.observers) o.disconnect();
    for (const r of env.rafs) window.cancelAnimationFrame(r);
    env.rafs.length = 0;
  };
  activeCleanup = cleanup;

  const observe = <O extends { disconnect(): void }>(o: O) => {
    env.observers.push(o);
    return o;
  };

  // ---------- 1. Left-margin scroll-spy TOC + narrow top section highlight ----------
  const sideNav = root.querySelector<HTMLElement>("[data-toc-rail]");
  const sideList = sideNav?.querySelector<HTMLElement>("[data-toc-list]") ?? null;
  const topNav = root.querySelector<HTMLElement>("nav.sfqc-top-toc");
  const sideLinks = sideNav ? Array.from(sideNav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) : [];
  const topLinks = topNav ? Array.from(topNav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) : [];
  const headings = sideLinks.map((a) => {
    const href = a.getAttribute("href");
    return href ? document.getElementById(href.slice(1)) : null;
  });

  let currentIdx = -1;
  const updateToc = () => {
    const threshold = window.innerHeight * 0.32;
    let nextIdx = -1;
    headings.forEach((el, i) => {
      if (el && el.getBoundingClientRect().top < threshold) nextIdx = i;
    });
    if (nextIdx === -1 && headings.length > 0) {
      nextIdx = 0;
    }
    if (nextIdx === currentIdx && nextIdx !== -1) return;
    currentIdx = nextIdx;

    sideLinks.forEach((a, i) => {
      if (i === nextIdx) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });

    const activeId = nextIdx >= 0 ? (sideLinks[nextIdx].getAttribute("href")?.slice(1) ?? "") : "";
    const topTarget = activeId ? topSectionIdFor(activeId) : "";
    for (const a of topLinks) {
      const id = a.getAttribute("href")?.slice(1) ?? "";
      if (id && id === topTarget) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    }

    if (sideNav?.offsetParent && sideList && sideList.scrollHeight > sideList.clientHeight && nextIdx >= 0) {
      const activeLink = sideLinks[nextIdx];
      if (
        activeLink.offsetTop < sideList.scrollTop + 40 ||
        activeLink.offsetTop + activeLink.offsetHeight > sideList.scrollTop + sideList.clientHeight - 80
      ) {
        sideList.scrollTop = activeLink.offsetTop - sideList.clientHeight / 2;
      }
    }
  };

  let tocRaf = 0;
  const scheduleToc = () => {
    if (tocRaf) return;
    tocRaf = window.requestAnimationFrame(() => {
      tocRaf = 0;
      if (!ctl.signal.aborted) updateToc();
    });
    env.rafs.push(tocRaf);
  };
  window.addEventListener("scroll", scheduleToc, { passive: true, signal: ctl.signal });
  window.addEventListener("resize", updateToc, { signal: ctl.signal });
  updateToc();

  // ---------- 2. Right-margin side notes (>= 1400px) ----------
  const notes = Array.from(doc.querySelectorAll<HTMLElement>(":scope > aside.note"));
  const mqMargins = window.matchMedia("(min-width: 1400px)");
  const placeNotes = () => {
    const isOn = mqMargins.matches && notes.length > 0;
    doc.classList.toggle("margins", isOn);
    if (!isOn) {
      for (const nt of notes) {
        if (nt.style.top) nt.style.top = "";
      }
      if (doc.style.minHeight) doc.style.minHeight = "";
      return;
    }
    let prevBottom = -1e9;
    for (const nt of notes) {
      let anchor = nt.previousElementSibling as HTMLElement | null;
      while (anchor?.matches("aside.note")) {
        anchor = anchor.previousElementSibling as HTMLElement | null;
      }
      const top = Math.max(anchor ? anchor.offsetTop : 0, prevBottom + 16);
      const topStr = `${top}px`;
      if (nt.style.top !== topStr) nt.style.top = topStr;
      prevBottom = top + nt.offsetHeight;
    }
    const minHStr = `${Math.ceil(prevBottom)}px`;
    if (doc.style.minHeight !== minHStr) doc.style.minHeight = minHStr;
  };

  let placeRaf = 0;
  const schedulePlace = () => {
    if (placeRaf) return;
    placeRaf = window.requestAnimationFrame(() => {
      placeRaf = 0;
      if (!ctl.signal.aborted) placeNotes();
    });
    env.rafs.push(placeRaf);
  };
  mqMargins.addEventListener("change", placeNotes, { signal: ctl.signal });
  observe(new ResizeObserver(schedulePlace)).observe(doc);
  document.fonts?.ready.then(() => {
    if (!ctl.signal.aborted) schedulePlace();
  });
  window.addEventListener("load", schedulePlace, { signal: ctl.signal });
  placeNotes();

  // ---------- 3. Interactive figures & live KaTeX ----------
  void import("katex").then((mod) => {
    if (ctl.signal.aborted) return;
    const helpers = createSfqcHelpers(lang, doc, mod.default, env);
    mountSfqcFigures(helpers);
    placeNotes();
    updateToc();
    syncScrollProgress();
  });
}
