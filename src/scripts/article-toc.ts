export interface TocScrollSpyOptions {
  signal?: AbortSignal;
  enableBottomSnap?: boolean;
  onActiveIdChange?: (activeId: string) => void;
}

export interface TocScrollSpyHandle {
  update: () => void;
  cleanup: () => void;
}

/**
 * Binds scroll-spy highlighting (`aria-current="location"`) and auto-centering
 * onto any `.toc-rail` element with `[data-toc-list]` anchors.
 */
export function bindTocScrollSpy(rail: HTMLElement | null, options: TocScrollSpyOptions = {}): TocScrollSpyHandle {
  const list = rail?.querySelector<HTMLElement>("[data-toc-list]") ?? null;
  const links = list ? Array.from(list.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) : [];
  if (!rail || !list || links.length === 0) {
    return { update: () => {}, cleanup: () => {} };
  }

  const ctl = new AbortController();
  const externalSignal = options.signal;
  const abortHandler = () => ctl.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      return { update: () => {}, cleanup: () => {} };
    }
    externalSignal.addEventListener("abort", abortHandler, { once: true });
  }

  const headings = links.map((a) => {
    const raw = a.getAttribute("href")?.slice(1) ?? "";
    try {
      return document.getElementById(decodeURIComponent(raw));
    } catch (_err) {
      return document.getElementById(raw);
    }
  });

  let currentIdx = -1;
  const update = () => {
    const threshold = window.innerHeight * 0.32;
    let nextIdx = -1;
    headings.forEach((el, i) => {
      if (el && el.getBoundingClientRect().top <= threshold) {
        nextIdx = i;
      }
    });

    if (options.enableBottomSnap && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 6) {
      for (let i = headings.length - 1; i >= Math.max(0, nextIdx); i -= 1) {
        const el = headings[i];
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.8) {
          nextIdx = i;
          break;
        }
      }
    }

    if (nextIdx === -1 && headings.length > 0) {
      nextIdx = 0;
    }
    if (nextIdx === currentIdx && nextIdx !== -1) return;
    currentIdx = nextIdx;

    links.forEach((a, i) => {
      if (i === nextIdx) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });

    const activeId = nextIdx >= 0 ? (links[nextIdx].getAttribute("href")?.slice(1) ?? "") : "";
    options.onActiveIdChange?.(activeId);

    if (rail.offsetParent && list.scrollHeight > list.clientHeight && nextIdx >= 0) {
      const activeLink = links[nextIdx];
      if (
        activeLink.offsetTop < list.scrollTop + 40 ||
        activeLink.offsetTop + activeLink.offsetHeight > list.scrollTop + list.clientHeight - 80
      ) {
        list.scrollTop = activeLink.offsetTop - list.clientHeight / 2;
      }
    }
  };

  let tocRaf = 0;
  const schedule = () => {
    if (tocRaf) return;
    tocRaf = window.requestAnimationFrame(() => {
      tocRaf = 0;
      if (!ctl.signal.aborted) update();
    });
  };

  window.addEventListener("scroll", schedule, { passive: true, signal: ctl.signal });
  window.addEventListener("resize", update, { signal: ctl.signal });
  update();

  return {
    update,
    cleanup: () => {
      ctl.abort();
      if (externalSignal) {
        externalSignal.removeEventListener("abort", abortHandler);
      }
      if (tocRaf) {
        window.cancelAnimationFrame(tocRaf);
        tocRaf = 0;
      }
    },
  };
}

let activeCleanup: (() => void) | null = null;

/** Synchronizes the left-margin table of contents (and optional top section bar) with scroll position. */
export function initArticleToc(): void {
  activeCleanup?.();
  activeCleanup = null;

  const rail = document.querySelector<HTMLElement>(".article-body [data-toc-rail], .sfqc-workspace [data-toc-rail]");
  const topNav = document.querySelector<HTMLElement>("nav.sfqc-top-toc");
  const topLinks = topNav ? Array.from(topNav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) : [];
  const enableBottomSnap = Boolean(document.querySelector(".article-body > [data-toc-rail]"));

  activeCleanup = bindTocScrollSpy(rail, {
    enableBottomSnap,
    onActiveIdChange:
      topLinks.length > 0
        ? (activeId) => {
            const activeLink = rail?.querySelector<HTMLAnchorElement>('[data-toc-list] a[aria-current="location"]');
            const topTarget = activeLink?.dataset.topGroup || activeId;
            for (const a of topLinks) {
              const id = a.getAttribute("href")?.slice(1) ?? "";
              if (id && id === topTarget) a.setAttribute("aria-current", "location");
              else a.removeAttribute("aria-current");
            }
          }
        : undefined,
  }).cleanup;
}
