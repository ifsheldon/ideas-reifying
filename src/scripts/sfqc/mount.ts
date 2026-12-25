import type { Locale } from "@/i18n/ui";
import { relayoutMarginNotes } from "@/scripts/margin-notes";
import { syncScrollProgress } from "@/scripts/scroll-progress";
import { mountSfqcFigures } from "@/scripts/sfqc/figures";
import { createSfqcHelpers, type Env } from "@/scripts/sfqc/helpers";

const SFQC_MOUNT_SELECTOR =
  "#fig-parity, #fig-rep, #fig-disc, #fig-basis, #fig-two, #fig-overlap, #fig-css, #fig-product, .enc, .htest, .xform, #fig-onecheck, #fig-cssck, #fig-morph, #fig-sched, #fig-merge, figure.decoder";

let activeCleanup: (() => void) | null = null;

function resolveLocale(scopeRoot: HTMLElement): Locale {
  const guide = scopeRoot.querySelector<HTMLElement>(".sfqc-guide[data-sfqc-lang]");
  if (guide?.dataset.sfqcLang === "zh" || guide?.dataset.sfqcLang === "en") {
    return guide.dataset.sfqcLang;
  }
  const viz = scopeRoot.querySelector<HTMLElement>("[data-locale]");
  if (viz?.dataset.locale === "zh" || viz?.dataset.locale === "en") {
    return viz.dataset.locale;
  }
  return document.documentElement.lang.startsWith("zh") ? "zh" : "en";
}

/**
 * Lazily loads KaTeX and mounts any SFQC interactive circuit, matrix, or code
 * figures present inside `<main class="page-main">` (for both SFQC monographs
 * and standalone essays reusing SFQC components).
 */
export function initSfqcFigures(): void {
  activeCleanup?.();
  activeCleanup = null;

  const main = document.querySelector<HTMLElement>("main.page-main");
  if (!main?.querySelector(SFQC_MOUNT_SELECTOR)) return;

  const scopeRoot = main.querySelector<HTMLElement>(".sfqc-guide .doc, .prose") ?? main;
  const lang = resolveLocale(main);
  const ctl = new AbortController();
  const env: Env = { signal: ctl.signal, observers: [], rafs: [] };

  const revealLinkedNote = () => {
    // On initial load, the URL is available before the browser applies :target.
    const note = document.getElementById(window.location.hash.slice(1));
    if (note instanceof HTMLDetailsElement && note.matches(".more") && scopeRoot.contains(note)) {
      note.open = true;
    }
  };
  revealLinkedNote();
  window.addEventListener("hashchange", revealLinkedNote, { signal: ctl.signal });

  activeCleanup = () => {
    ctl.abort();
    for (const o of env.observers) o.disconnect();
    for (const r of env.rafs) window.cancelAnimationFrame(r);
    env.rafs.length = 0;
  };

  void import("katex").then((mod) => {
    if (ctl.signal.aborted) return;
    const helpers = createSfqcHelpers(lang, scopeRoot, mod.default, env);
    mountSfqcFigures(helpers);
    relayoutMarginNotes();
    syncScrollProgress();
  });
}
