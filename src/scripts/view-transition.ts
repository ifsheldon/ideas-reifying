export type VtMode = "fade" | "paper-forward" | "paper-backward";

const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let activeVtId = 0;

export async function runViewTransition(mode: VtMode, update: () => void): Promise<void> {
  if (reducedMotion.matches || typeof document.startViewTransition !== "function") {
    update();
    return;
  }

  const id = ++activeVtId;
  root.dataset.vt = mode;
  let updated = false;
  try {
    const vt = document.startViewTransition(() => {
      updated = true;
      update();
    });
    await vt.finished;
  } catch (_err) {
    if (!updated) {
      update();
    }
  } finally {
    if (activeVtId === id) {
      delete root.dataset.vt;
    }
  }
}
