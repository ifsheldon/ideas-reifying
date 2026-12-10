import { runViewTransition } from "@/scripts/view-transition";

const LANG_KEY = "reifying_lang";
const THEME_LOCAL_KEY = "color-scheme";
const THEME_COOKIE_KEY = "reifying_theme";

export type StoredLanguage = "zh" | "en";
export type StoredThemePreference = "light" | "dark" | "system";

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

let themeActiveController: AbortController | null = null;
let activeThemeBtn: HTMLElement | null = null;

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  const parts = (document.cookie || "").split(";");
  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part.startsWith(prefix)) continue;
    const val = part.slice(prefix.length);
    try {
      return decodeURIComponent(val);
    } catch (_err) {
      return val;
    }
  }
  return null;
}

function writeCookie(name: string, value: string): void {
  const host = window.location.hostname || "";
  const domainAttr = host === "reify.ing" || host.endsWith(".reify.ing") ? "; Domain=.reify.ing" : "";
  const secureAttr = window.location.protocol === "https:" ? "; Secure" : "";
  // Synchronous first-party document.cookie ensures immediate cross-subdomain persistence across Chromium and Safari.
  // biome-ignore lint/suspicious/noDocumentCookie: synchronous cross-subdomain cookie sync across origins
  document.cookie = `${name}=${encodeURIComponent(value)}${domainAttr}; Path=/; Max-Age=31536000; SameSite=Lax${secureAttr}`;
}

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

export function getStoredLanguage(): StoredLanguage | null {
  const cookieVal = readCookie(LANG_KEY);
  if (cookieVal === "zh" || cookieVal === "en") return cookieVal;
  try {
    const localVal = localStorage.getItem(LANG_KEY);
    if (localVal === "zh" || localVal === "en") return localVal;
  } catch (_err) {}
  return null;
}

export function setStoredLanguage(lang: string | undefined): void {
  if (lang !== "zh" && lang !== "en") return;
  try {
    writeCookie(LANG_KEY, lang);
  } catch (_err) {}
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch (_err) {}
}

export function getStoredThemePreference(): StoredThemePreference | null {
  const cookieVal = readCookie(THEME_COOKIE_KEY);
  if (cookieVal === "light" || cookieVal === "dark" || cookieVal === "system") {
    return cookieVal;
  }
  try {
    const localVal = localStorage.getItem(THEME_LOCAL_KEY);
    if (localVal === "light" || localVal === "dark") return localVal;
  } catch (_err) {}
  return null;
}

export function setStoredThemePreference(pref: StoredThemePreference): void {
  try {
    writeCookie(THEME_COOKIE_KEY, pref);
  } catch (_err) {}
  try {
    if (pref === "system") {
      localStorage.removeItem(THEME_LOCAL_KEY);
    } else {
      localStorage.setItem(THEME_LOCAL_KEY, pref);
    }
  } catch (_err) {}
}

export function syncThemeFromStorage(): void {
  const pref = getStoredThemePreference();
  const meta = getMetaColorScheme();
  if (pref === "light" || pref === "dark") {
    meta?.setAttribute("content", pref);
    try {
      localStorage.setItem(THEME_LOCAL_KEY, pref);
    } catch (_err) {}
  } else {
    meta?.setAttribute("content", "light dark");
    if (pref === "system") {
      try {
        localStorage.removeItem(THEME_LOCAL_KEY);
      } catch (_err) {}
    }
  }
}

export function syncLanguageHint(): void {
  try {
    const pageLang = document.documentElement.lang.startsWith("zh") ? "zh" : "en";
    const stored = getStoredLanguage();
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language || "en"];
    const browserLang = String(langs[0] || "en")
      .toLowerCase()
      .startsWith("zh")
      ? "zh"
      : "en";
    const preferred = stored ?? browserLang;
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
    const nextPref: StoredThemePreference = target === system ? "system" : target;
    setStoredThemePreference(nextPref);
    meta?.setAttribute("content", nextPref === "system" ? "light dark" : nextPref);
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
  if (event.key === THEME_LOCAL_KEY) {
    const val = event.newValue;
    getMetaColorScheme()?.setAttribute("content", val === "light" || val === "dark" ? val : "light dark");
  } else if (event.key === LANG_KEY) {
    syncLanguageHint();
  }
});

window.addEventListener("pageshow", () => {
  syncThemeFromStorage();
  syncLanguageHint();
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    syncThemeFromStorage();
    syncLanguageHint();
  }
});
