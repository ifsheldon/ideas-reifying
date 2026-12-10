let activeCleanup: (() => void) | null = null;

/**
 * Synchronizes the left-margin article table of contents (`aria-current="location"`)
 * with scroll position using the same viewport threshold and visual indicator as the QEC monograph.
 */
export function initArticleToc(): void {
  activeCleanup?.();
  activeCleanup = null;

  const aside = document.querySelector<HTMLElement>(".article-body > [data-toc-rail]");
  const list = aside?.querySelector<HTMLElement>("[data-toc-list]") ?? null;
  const links = list ? Array.from(list.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) : [];
  if (!aside || !list || links.length === 0) return;

  const ctl = new AbortController();
  const headings = links.map((a) => {
    const raw = a.getAttribute("href")?.slice(1) ?? "";
    try {
      return document.getElementById(decodeURIComponent(raw));
    } catch (_err) {
      return document.getElementById(raw);
    }
  });

  let currentIdx = -1;
  const updateToc = () => {
    const threshold = window.innerHeight * 0.32;
    let nextIdx = -1;
    headings.forEach((el, i) => {
      if (el && el.getBoundingClientRect().top <= threshold) {
        nextIdx = i;
      }
    });

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 6) {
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
    if (nextIdx === currentIdx) return;
    currentIdx = nextIdx;

    links.forEach((a, i) => {
      if (i === nextIdx) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });

    if (aside.offsetParent && list.scrollHeight > list.clientHeight && nextIdx >= 0) {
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
  const scheduleToc = () => {
    if (tocRaf) return;
    tocRaf = window.requestAnimationFrame(() => {
      tocRaf = 0;
      if (!ctl.signal.aborted) updateToc();
    });
  };

  window.addEventListener("scroll", scheduleToc, { passive: true, signal: ctl.signal });
  window.addEventListener("resize", updateToc, { signal: ctl.signal });
  updateToc();

  activeCleanup = () => {
    ctl.abort();
    if (tocRaf) {
      window.cancelAnimationFrame(tocRaf);
      tocRaf = 0;
    }
  };
}
