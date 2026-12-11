export interface ReadingSpot {
  id: string;
  top: number;
}

let spotRestoreCleanup: (() => void) | null = null;

/**
 * Captures the nearest heading or anchor above ~38% viewport height so language
 * switches can keep the reader on the same section across translations.
 */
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

/**
 * Restores a previously captured reading spot and keeps it aligned briefly while
 * fonts, interactive figures, or margin notes settle.
 */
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
  const docEl = document.querySelector<HTMLElement>(".sfqc-guide .doc, .prose");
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
