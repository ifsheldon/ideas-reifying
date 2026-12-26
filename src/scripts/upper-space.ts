const root = document.documentElement;
const canopyEl = document.getElementById("upper-canopy") as HTMLElement | null;
const lowerEl = document.getElementById("lower-space") as HTMLElement | null;

let controlApi: {
  getCurrentSpace: () => "canopy" | "content";
  setSpaceImmediate: (space: "canopy" | "content") => void;
  descendFromCanopy: (resetOrTargetScroll?: boolean | number) => void;
  ascendToCanopy: () => void;
  setSavedLowerUrl: (url: string) => void;
} = {
  getCurrentSpace: () => (root.dataset.space === "canopy" ? "canopy" : "content"),
  setSpaceImmediate: (space) => {
    root.dataset.space = space;
  },
  descendFromCanopy: () => {
    root.dataset.space = "content";
  },
  ascendToCanopy: () => {
    root.dataset.space = "canopy";
  },
  setSavedLowerUrl: () => {},
};

export function getCurrentSpace(): "canopy" | "content" {
  return controlApi.getCurrentSpace();
}

export function setSpaceImmediate(space: "canopy" | "content"): void {
  controlApi.setSpaceImmediate(space);
}

export function descendFromCanopy(resetOrTargetScroll: boolean | number = false): void {
  controlApi.descendFromCanopy(resetOrTargetScroll);
}

export function ascendToCanopy(): void {
  controlApi.ascendToCanopy();
}

export function setSavedLowerUrl(url: string): void {
  controlApi.setSavedLowerUrl(url);
}

if (canopyEl && lowerEl) {
  const canopy = canopyEl;
  const lower = lowerEl;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const PULL_MAX_VISUAL = 135;
  const PULL_DAMP_RATE = 220;
  const PULL_SNAP_THRESHOLD = 76;

  const PUSH_MAX_VISUAL = 120;
  const PUSH_DAMP_RATE = 160;
  const PUSH_SNAP_THRESHOLD = 50;

  let isSnapping = false;
  let cooldownUntil = 0;
  let savedScrollY = 0;

  let currentY = getSpace() === "canopy" ? window.innerHeight : 0;
  let rawPull = 0;
  let visualPull = 0;
  let rawPush = 0;
  let visualLift = 0;

  let momentumLock = window.scrollY > 4;
  let momentumTimer: number | undefined;
  let reboundTimer: number | undefined;
  let snapTimer: number | undefined;
  let pendingTargetSpace: "canopy" | "content" | null = null;

  function defaultLowerUrlForRoot(): string {
    const base = root.lang.startsWith("zh") ? "/ideas/" : "/en/ideas/";
    return `${base}${window.location.search}`;
  }

  function canopyUrlForRoot(): string {
    return root.lang.startsWith("zh") ? "/" : "/en/";
  }

  let savedLowerUrl =
    getSpace() === "content" && window.location.pathname !== "/" && window.location.pathname !== "/en/"
      ? `${window.location.pathname}${window.location.search}${window.location.hash}`
      : defaultLowerUrlForRoot();

  let touchStartY = 0;
  let touchMode: "pull" | "push" | "scroll" | null = null;

  function canScrollCanopyDown(): boolean {
    return canopy.scrollTop + canopy.clientHeight < canopy.scrollHeight - 1;
  }

  function getSpace(): "canopy" | "content" {
    return root.dataset.space === "canopy" ? "canopy" : "content";
  }

  function syncInert(space: "canopy" | "content") {
    const inCanopy = space === "canopy";
    canopy.inert = !inCanopy;
    if (inCanopy) {
      canopy.removeAttribute("aria-hidden");
    } else {
      canopy.setAttribute("aria-hidden", "true");
    }
    lower.inert = false;
    lower.removeAttribute("aria-hidden");
  }

  function syncSpaceUrl(targetSpace: "canopy" | "content", currentSpace: "canopy" | "content", isRebound: boolean) {
    if (isRebound) return;
    if (targetSpace === "canopy") {
      if (currentSpace === "content") {
        savedLowerUrl =
          window.location.pathname === "/" || window.location.pathname === "/en/"
            ? defaultLowerUrlForRoot()
            : `${window.location.pathname}${window.location.search}${window.location.hash}`;
      }
      const canopyUrl = canopyUrlForRoot();
      if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== canopyUrl) {
        window.history.replaceState(window.history.state, "", canopyUrl);
      }
      if (root.dataset.surfaceKind === "writing" && document.title.startsWith("Ideas Reifying · ")) {
        document.title = document.title.replace(/^Ideas Reifying · /, "Reifying · ");
      }
    } else {
      const dest =
        !savedLowerUrl || savedLowerUrl === "/" || savedLowerUrl === "/en/" ? defaultLowerUrlForRoot() : savedLowerUrl;
      if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== dest) {
        window.history.replaceState(window.history.state, "", dest);
      }
      if (
        root.dataset.surfaceKind === "writing" &&
        document.title.startsWith("Reifying · ") &&
        (dest.startsWith("/ideas/") || dest.startsWith("/en/ideas/"))
      ) {
        document.title = document.title.replace(/^Reifying · /, "Ideas Reifying · ");
      }
    }
  }

  function setSheetPx(y: number) {
    currentY = y;
    const vh = window.innerHeight;
    canopy.style.transform = `translate3d(0, ${(y - vh).toFixed(1)}px, 0)`;
    lower.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
  }

  function clearInlineState() {
    canopy.classList.remove("is-snapping", "is-rebounding");
    lower.classList.remove("is-snapping", "is-rebounding");
    canopy.style.transform = "";
    lower.style.transform = "";
    delete root.dataset.pulling;
    delete root.dataset.snapping;
  }

  function finishAnimation(targetSpace: "canopy" | "content") {
    window.clearTimeout(snapTimer);
    pendingTargetSpace = null;
    root.dataset.space = targetSpace;
    clearInlineState();
    isSnapping = false;
    rawPull = 0;
    visualPull = 0;
    rawPush = 0;
    visualLift = 0;
    currentY = targetSpace === "canopy" ? window.innerHeight : 0;
    void root.offsetHeight;

    if (targetSpace === "content") {
      if (savedScrollY > 0) {
        window.scrollTo({ top: savedScrollY, behavior: "auto" });
      }
      savedScrollY = 0;
    }
  }

  canopy.addEventListener("transitionend", (event) => {
    if (event.target === canopy && event.propertyName === "transform" && pendingTargetSpace) {
      finishAnimation(pendingTargetSpace);
    }
  });

  function animateSheets(targetSpace: "canopy" | "content", isRebound: boolean) {
    if (isSnapping) return;
    window.clearTimeout(reboundTimer);
    window.clearTimeout(snapTimer);

    const vh = window.innerHeight;
    const currentSpace = getSpace();
    const isPulling = root.dataset.pulling === "true";
    const startY = isPulling ? currentY : currentSpace === "canopy" ? vh : 0;
    const endY = targetSpace === "canopy" ? vh : 0;

    if (!isRebound && currentSpace === targetSpace && Math.abs(startY - endY) < 0.5) {
      return;
    }

    if (targetSpace === "canopy" && currentSpace === "content" && !isRebound) {
      savedScrollY = window.scrollY;
    }

    isSnapping = true;
    pendingTargetSpace = targetSpace;
    cooldownUntil = performance.now() + (isRebound ? 260 : 580);
    root.dataset.snapping = "true";

    if (targetSpace === "content" && savedScrollY > 0) {
      void root.offsetHeight;
      window.scrollTo({ top: savedScrollY, behavior: "auto" });
    }

    syncInert(targetSpace);
    syncSpaceUrl(targetSpace, currentSpace, isRebound);

    // Step A: pin exact pixel start frame without CSS transitions
    canopy.classList.remove("is-snapping", "is-rebounding");
    lower.classList.remove("is-snapping", "is-rebounding");
    setSheetPx(startY);

    // Step B: force synchronous style/layout flush so the browser commits startY
    void canopy.getBoundingClientRect();

    // Step C: enable transition and commit exact pixel end frame
    const cls = isRebound ? "is-rebounding" : "is-snapping";
    canopy.classList.add(cls);
    lower.classList.add(cls);
    setSheetPx(endY);

    // Step D: fallback completion timer paired with canopy transitionend
    const duration = reducedMotion.matches ? 120 : isRebound ? 320 : 560;
    snapTimer = window.setTimeout(() => {
      if (pendingTargetSpace) {
        finishAnimation(pendingTargetSpace);
      }
    }, duration + 50);
  }

  function applyPull(yPull: number) {
    visualPull = yPull;
    if (yPull > 0) {
      root.dataset.pulling = "true";
      setSheetPx(yPull);
    } else {
      currentY = 0;
      clearInlineState();
    }
  }

  function applyPush(yLift: number) {
    visualLift = yLift;
    if (yLift > 0) {
      root.dataset.pulling = "true";
      setSheetPx(window.innerHeight - yLift);
    } else {
      currentY = window.innerHeight;
      clearInlineState();
    }
  }

  function scheduleRebound(mode: "pull" | "push") {
    window.clearTimeout(reboundTimer);
    reboundTimer = window.setTimeout(() => {
      if (mode === "pull" && visualPull > 0) {
        animateSheets("content", true);
      } else if (mode === "push" && visualLift > 0) {
        animateSheets("canopy", true);
      }
    }, 150);
  }

  // Initialize inert state cleanly
  syncInert(getSpace());

  window.addEventListener(
    "resize",
    () => {
      if (!isSnapping && root.dataset.pulling !== "true") {
        currentY = getSpace() === "canopy" ? window.innerHeight : 0;
      }
    },
    { passive: true },
  );

  // Track scroll position to guard against leftover trackpad momentum hitting scrollY === 0
  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY > 4) {
        momentumLock = true;
      }
    },
    { passive: true },
  );

  // Wheel gesture handling for damped pull-up (content -> canopy) and pull-down (canopy -> content)
  window.addEventListener(
    "wheel",
    (event) => {
      if (isSnapping) {
        event.preventDefault();
        return;
      }

      const space = getSpace();

      if (performance.now() < cooldownUntil) {
        if (space === "canopy" || event.deltaY < 0 || visualPull > 0) {
          event.preventDefault();
        }
        return;
      }

      if (space === "content") {
        // Release momentum lock only after a brief pause in wheel stream at scrollY === 0
        if (momentumLock) {
          window.clearTimeout(momentumTimer);
          momentumTimer = window.setTimeout(() => {
            if (window.scrollY <= 1) {
              momentumLock = false;
            }
          }, 120);

          if (window.scrollY <= 1 && event.deltaY < 0) {
            event.preventDefault();
            rawPull = Math.min(rawPull + -event.deltaY * 0.25, 30);
            const cappedPeek = Math.min(18, PULL_MAX_VISUAL * (1 - Math.exp(-rawPull / PULL_DAMP_RATE)));
            applyPull(cappedPeek);
            scheduleRebound("pull");
          }
          return;
        }

        if (window.scrollY <= 1 && event.deltaY < 0) {
          event.preventDefault();
          rawPull = Math.min(rawPull + -event.deltaY, 720);
          const nextPull = PULL_MAX_VISUAL * (1 - Math.exp(-rawPull / PULL_DAMP_RATE));
          applyPull(nextPull);

          if (nextPull >= PULL_SNAP_THRESHOLD) {
            animateSheets("canopy", false);
          } else {
            scheduleRebound("pull");
          }
          return;
        }

        if (visualPull > 0 && event.deltaY > 0) {
          event.preventDefault();
          rawPull = Math.max(0, rawPull - event.deltaY * 1.6);
          const nextPull = rawPull > 0 ? PULL_MAX_VISUAL * (1 - Math.exp(-rawPull / PULL_DAMP_RATE)) : 0;
          applyPull(nextPull);
          if (nextPull > 0) scheduleRebound("pull");
          else window.clearTimeout(reboundTimer);
        }
        return;
      }

      // space === "canopy"
      if (event.deltaY > 0) {
        if (canScrollCanopyDown()) return;
        event.preventDefault();
        rawPush = Math.min(rawPush + event.deltaY, 520);
        const nextLift = PUSH_MAX_VISUAL * (1 - Math.exp(-rawPush / PUSH_DAMP_RATE));
        applyPush(nextLift);

        if (nextLift >= PUSH_SNAP_THRESHOLD) {
          animateSheets("content", false);
        } else {
          scheduleRebound("push");
        }
      } else if (visualLift > 0 && event.deltaY < 0) {
        event.preventDefault();
        rawPush = Math.max(0, rawPush - -event.deltaY * 1.6);
        const nextLift = rawPush > 0 ? PUSH_MAX_VISUAL * (1 - Math.exp(-rawPush / PUSH_DAMP_RATE)) : 0;
        applyPush(nextLift);
        if (nextLift > 0) scheduleRebound("push");
        else window.clearTimeout(reboundTimer);
      }
    },
    { passive: false },
  );

  // Touch gesture support
  window.addEventListener(
    "touchstart",
    (event) => {
      if (isSnapping || event.touches.length !== 1) return;
      touchStartY = event.touches[0].clientY;
      // Finish scrolling the cover before a new swipe can open the reading sheet.
      touchMode = getSpace() === "canopy" && canScrollCanopyDown() ? "scroll" : null;
    },
    { passive: true },
  );

  window.addEventListener(
    "touchmove",
    (event) => {
      if (isSnapping || event.touches.length !== 1 || touchMode === "scroll") return;
      const dy = event.touches[0].clientY - touchStartY;
      const space = getSpace();

      if (space === "content") {
        if ((window.scrollY <= 1 && dy > 0) || touchMode === "pull") {
          touchMode = "pull";
          event.preventDefault();
          rawPull = Math.max(0, Math.min(dy * 1.15, 720));
          const nextPull = rawPull > 0 ? PULL_MAX_VISUAL * (1 - Math.exp(-rawPull / PULL_DAMP_RATE)) : 0;
          applyPull(nextPull);
        }
      } else if (dy < 0 || touchMode === "push") {
        touchMode = "push";
        event.preventDefault();
        rawPush = Math.max(0, Math.min(-dy * 1.15, 520));
        const nextLift = rawPush > 0 ? PUSH_MAX_VISUAL * (1 - Math.exp(-rawPush / PUSH_DAMP_RATE)) : 0;
        applyPush(nextLift);
      }
    },
    { passive: false },
  );

  window.addEventListener(
    "touchend",
    () => {
      if (touchMode === "pull") {
        if (visualPull >= PULL_SNAP_THRESHOLD) animateSheets("canopy", false);
        else if (visualPull > 0) animateSheets("content", true);
      } else if (touchMode === "push") {
        if (visualLift >= PUSH_SNAP_THRESHOLD) animateSheets("content", false);
        else if (visualLift > 0) animateSheets("canopy", true);
      }
      touchMode = null;
    },
    { passive: true },
  );

  // Button & keyboard controls (delegated so dynamically swapped DOM works seamlessly)
  document.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    if (!target) return;

    if (target.closest("[data-close-canopy]")) {
      animateSheets("content", false);
    }
  });

  controlApi = {
    getCurrentSpace: getSpace,
    setSpaceImmediate: (space) => {
      window.clearTimeout(reboundTimer);
      window.clearTimeout(snapTimer);
      window.clearTimeout(momentumTimer);
      pendingTargetSpace = null;
      isSnapping = false;
      savedScrollY = 0;
      rawPull = 0;
      visualPull = 0;
      rawPush = 0;
      visualLift = 0;
      touchMode = null;
      root.dataset.space = space;
      clearInlineState();
      currentY = space === "canopy" ? window.innerHeight : 0;
      momentumLock = window.scrollY > 4;
      syncInert(space);
    },
    descendFromCanopy: (resetOrTargetScroll = false) => {
      if (typeof resetOrTargetScroll === "number") {
        savedScrollY = Math.max(0, resetOrTargetScroll);
      } else if (resetOrTargetScroll) {
        savedScrollY = 0;
      }
      animateSheets("content", false);
    },
    ascendToCanopy: () => {
      animateSheets("canopy", false);
    },
    setSavedLowerUrl: (url) => {
      savedLowerUrl = url;
    },
  };

  window.addEventListener("keydown", (event) => {
    if (getSpace() !== "canopy") return;
    if (event.key === "Escape" || event.key === "ArrowDown" || event.key === "PageDown") {
      event.preventDefault();
      if (event.key !== "Escape" && canScrollCanopyDown()) {
        canopy.scrollBy(0, event.key === "PageDown" ? canopy.clientHeight : 40);
        return;
      }
      animateSheets("content", false);
      return;
    }

    if (event.key === "Tab") {
      const focusables = Array.from(
        canopy.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (!active || !canopy.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
}
