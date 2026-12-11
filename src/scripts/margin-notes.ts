let activeCleanup: (() => void) | null = null;
let relayoutActive: (() => void) | null = null;

/**
 * Recomputes right-margin side note positions immediately (e.g. after dynamic
 * figure mounting changes prose height).
 */
export function relayoutMarginNotes(): void {
  relayoutActive?.();
}

/**
 * Floats direct `<aside class="note">` children into the right outer margin at
 * `>= 1400px` without overlapping, while keeping them inline on narrower screens.
 */
export function initMarginNotes(): void {
  activeCleanup?.();
  activeCleanup = null;
  relayoutActive = null;

  const containers = Array.from(document.querySelectorAll<HTMLElement>(".sfqc-guide .doc, .prose")).filter(
    (container) => container.querySelector(":scope > aside.note") !== null,
  );
  if (containers.length === 0) return;

  const ctl = new AbortController();
  const observers: ResizeObserver[] = [];
  const rafs: number[] = [];
  const mqMargins = window.matchMedia("(min-width: 1400px)");

  const placeContainer = (doc: HTMLElement) => {
    const notes = Array.from(doc.querySelectorAll<HTMLElement>(":scope > aside.note"));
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

  const placeAll = () => {
    for (const doc of containers) {
      placeContainer(doc);
    }
  };

  let placeRaf = 0;
  const schedulePlace = () => {
    if (placeRaf) return;
    placeRaf = window.requestAnimationFrame(() => {
      placeRaf = 0;
      if (!ctl.signal.aborted) placeAll();
    });
    rafs.push(placeRaf);
  };

  mqMargins.addEventListener("change", placeAll, { signal: ctl.signal });
  for (const doc of containers) {
    const ro = new ResizeObserver(schedulePlace);
    ro.observe(doc);
    observers.push(ro);
  }
  document.fonts?.ready.then(() => {
    if (!ctl.signal.aborted) schedulePlace();
  });
  window.addEventListener("load", schedulePlace, { signal: ctl.signal });

  placeAll();
  relayoutActive = placeAll;
  activeCleanup = () => {
    ctl.abort();
    for (const ro of observers) ro.disconnect();
    for (const raf of rafs) window.cancelAnimationFrame(raf);
  };
}
