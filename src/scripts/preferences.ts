import { runViewTransition } from "@/scripts/view-transition";

const LANG_KEY = "reifying_lang";
const THEME_KEY = "color-scheme";

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

let themeActiveController: AbortController | null = null;
let activeThemeBtn: HTMLElement | null = null;

function getMetaColorScheme(): HTMLMetaElement | null {
  return document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
}

function getRenderedScheme(): "light" | "dark" {
  const content = getMetaColorScheme()?.getAttribute("content") ?? "light dark";
  if (content === "light" || content === "dark") return content;
  return darkQuery.matches ? "dark" : "light";
}

function isPointerInside(el: HTMLElement, ev: PointerEvent): boolean {
  const rect = el.getBoundingClientRect();
  return ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom;
}

export function setStoredLanguage(lang: string | undefined): void {
  if (lang !== "zh" && lang !== "en") return;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch (_err) {}
}

export function syncLanguageHint(): void {
  try {
    const pageLang = document.documentElement.lang.startsWith("zh") ? "zh" : "en";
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

export function toggleThemeWithFade(triggerBtn?: HTMLElement | null): void {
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
