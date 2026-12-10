import { getSurfaceKind } from "@/scripts/page-loader";
import { getCurrentSpace } from "@/scripts/upper-space";

const WRITING_STATE_KEY = "reifying_writing_list_state";

export interface WritingListSnapshot {
  pathname: string;
  search: string;
  scrollY: number;
  advOpen: boolean;
  anchorSlug: string | null;
  anchorTop: number;
}

let lastWritingSnapshot: WritingListSnapshot | null = readWritingSnapshot();
let writingCaptureRaf = 0;

function readWritingSnapshot(): WritingListSnapshot | null {
  try {
    const raw = sessionStorage.getItem(WRITING_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WritingListSnapshot>;
    if (
      typeof parsed.pathname === "string" &&
      typeof parsed.search === "string" &&
      typeof parsed.scrollY === "number" &&
      typeof parsed.advOpen === "boolean" &&
      typeof parsed.anchorTop === "number"
    ) {
      return {
        pathname: parsed.pathname,
        search: parsed.search,
        scrollY: parsed.scrollY,
        advOpen: parsed.advOpen,
        anchorSlug: typeof parsed.anchorSlug === "string" ? parsed.anchorSlug : null,
        anchorTop: parsed.anchorTop,
      };
    }
  } catch (_err) {}
  return null;
}

export function getLastWritingSnapshot(): WritingListSnapshot | null {
  return lastWritingSnapshot;
}

export function captureWritingListSnapshot(): void {
  if (getSurfaceKind(document) !== "writing" || getCurrentSpace() !== "content") return;

  let anchorSlug: string | null = null;
  let anchorTop = 0;
  for (const item of document.querySelectorAll<HTMLLIElement>(".essay-item")) {
    if (item.hidden) continue;
    const rect = item.getBoundingClientRect();
    if (rect.bottom > 72) {
      const link = item.querySelector<HTMLAnchorElement>(".essay-title-link");
      if (link) {
        try {
          const linkPath = new URL(link.href, window.location.origin).pathname;
          anchorSlug = /^(?:\/en)?\/ideas\/([^/]+)\/$/.exec(linkPath)?.[1] ?? null;
          anchorTop = rect.top;
        } catch (_err) {}
      }
      break;
    }
  }

  const snap: WritingListSnapshot = {
    pathname: window.location.pathname,
    search: window.location.search,
    scrollY: window.scrollY,
    advOpen: Boolean(document.querySelector<HTMLDetailsElement>("[data-advanced-filter]")?.open),
    anchorSlug,
    anchorTop,
  };
  lastWritingSnapshot = snap;
  try {
    sessionStorage.setItem(WRITING_STATE_KEY, JSON.stringify(snap));
  } catch (_err) {}
}

export function computeRestoredWritingScrollY(targetPathname: string, snap: WritingListSnapshot): number {
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  if (snap.pathname === targetPathname) {
    return Math.min(maxScroll, Math.max(0, snap.scrollY));
  }
  if (snap.anchorSlug) {
    const matchingLink = document.querySelector<HTMLAnchorElement>(
      `.essay-item:not([hidden]) a.essay-title-link[href$="/ideas/${snap.anchorSlug}/"]`,
    );
    const item = matchingLink?.closest<HTMLElement>(".essay-item");
    if (item) {
      const top = window.scrollY + item.getBoundingClientRect().top - snap.anchorTop;
      return Math.min(maxScroll, Math.max(0, top));
    }
  }
  return Math.min(maxScroll, Math.max(0, snap.scrollY));
}

export function restoreWritingFilterDetails(snap: WritingListSnapshot | null): void {
  if (!snap?.advOpen) return;
  const detailsEl = document.querySelector<HTMLDetailsElement>("[data-advanced-filter]");
  if (detailsEl) detailsEl.open = true;
}

window.addEventListener(
  "scroll",
  () => {
    if (getSurfaceKind(document) !== "writing" || getCurrentSpace() !== "content") return;
    if (writingCaptureRaf) return;
    writingCaptureRaf = window.requestAnimationFrame(() => {
      writingCaptureRaf = 0;
      captureWritingListSnapshot();
    });
  },
  { passive: true },
);

window.addEventListener("reifying:explorer-change", () => {
  captureWritingListSnapshot();
});
