const bar = document.getElementById("scroll-progress") as HTMLElement | null;
const fill = bar?.querySelector<HTMLElement>(".scroll-progress-fill") ?? null;

const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const supportsScrollTimeline = typeof CSS !== "undefined" && CSS.supports("animation-timeline", "scroll()");

function getMaxScroll(): number {
  return Math.max(0, root.scrollHeight - window.innerHeight);
}

function shouldDriveInJs(): boolean {
  return !supportsScrollTimeline || reducedMotion.matches;
}

export function syncScrollProgress(): void {
  if (!bar || !fill) return;
  const max = getMaxScroll();
  const scrollable = max > 2;
  bar.dataset.scrollable = scrollable ? "true" : "false";

  if (shouldDriveInJs()) {
    const ratio = scrollable ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    const offsetPct = (ratio - 1) * 100;
    fill.style.transform = `translate3d(0, ${offsetPct.toFixed(3)}%, 0)`;
  } else {
    fill.style.transform = "";
  }
}

if (bar && fill) {
  const progressBar = bar;

  function scrubToClientY(clientY: number) {
    const max = getMaxScroll();
    if (max <= 0) return;
    const vh = window.innerHeight || 1;
    const ratio = Math.min(1, Math.max(0, clientY / vh));
    window.scrollTo({ top: ratio * max, behavior: "auto" });
    if (shouldDriveInJs()) {
      syncScrollProgress();
    }
  }

  const resizeObserver = new ResizeObserver(syncScrollProgress);
  resizeObserver.observe(root);
  if (document.body) {
    resizeObserver.observe(document.body);
  }

  const spaceObserver = new MutationObserver(syncScrollProgress);
  spaceObserver.observe(root, {
    attributes: true,
    attributeFilter: ["data-space"],
  });

  window.addEventListener("resize", syncScrollProgress, { passive: true });
  window.addEventListener(
    "scroll",
    () => {
      if (shouldDriveInJs()) {
        syncScrollProgress();
      }
    },
    { passive: true },
  );
  reducedMotion.addEventListener("change", syncScrollProgress);

  progressBar.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || root.dataset.space === "canopy") return;
    event.preventDefault();
    progressBar.setPointerCapture(event.pointerId);
    progressBar.dataset.dragging = "true";
    scrubToClientY(event.clientY);
  });

  progressBar.addEventListener("pointermove", (event) => {
    if (progressBar.dataset.dragging !== "true") return;
    scrubToClientY(event.clientY);
  });

  function stopDragging() {
    delete progressBar.dataset.dragging;
  }

  progressBar.addEventListener("pointerup", stopDragging);
  progressBar.addEventListener("pointercancel", stopDragging);
  progressBar.addEventListener("lostpointercapture", stopDragging);

  syncScrollProgress();
}
