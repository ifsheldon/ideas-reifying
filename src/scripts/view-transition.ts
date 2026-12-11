export type VtMode = "fade" | "paper-forward" | "paper-backward";

const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let activeVtId = 0;

function isFooterVisible(rect: DOMRect): boolean {
  return rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0;
}

export async function runViewTransition(mode: VtMode, update: () => void): Promise<void> {
  if (reducedMotion.matches || typeof document.startViewTransition !== "function") {
    update();
    return;
  }

  const id = ++activeVtId;
  const isPaper = mode === "paper-forward" || mode === "paper-backward";
  document.querySelector(".site-footer[data-vt-pin]")?.removeAttribute("data-vt-pin");

  let oldFooterRect: DOMRect | null = null;
  if (isPaper && root.dataset.space !== "canopy") {
    const oldFooter = document.querySelector<HTMLElement>(".site-footer");
    if (oldFooter) {
      const rect = oldFooter.getBoundingClientRect();
      if (isFooterVisible(rect)) {
        oldFooterRect = rect;
        oldFooter.setAttribute("data-vt-pin", "");
      }
    }
  }

  const applyUpdate = () => {
    update();
    if (oldFooterRect && root.dataset.space !== "canopy") {
      const nextFooter = document.querySelector<HTMLElement>(".site-footer");
      if (nextFooter) {
        const nextRect = nextFooter.getBoundingClientRect();
        const sameSpot =
          Math.abs(nextRect.top - oldFooterRect.top) <= 2 && Math.abs(nextRect.bottom - oldFooterRect.bottom) <= 2;
        if (sameSpot) {
          nextFooter.setAttribute("data-vt-pin", "");
        } else {
          nextFooter.removeAttribute("data-vt-pin");
        }
      }
    }
  };

  root.dataset.vt = mode;
  let updated = false;
  try {
    const vt = document.startViewTransition(() => {
      updated = true;
      applyUpdate();
    });
    await vt.finished;
  } catch (_err) {
    if (!updated) {
      applyUpdate();
    }
  } finally {
    if (activeVtId === id) {
      delete root.dataset.vt;
      document.querySelector(".site-footer[data-vt-pin]")?.removeAttribute("data-vt-pin");
    }
  }
}
