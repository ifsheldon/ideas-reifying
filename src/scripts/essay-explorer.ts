import { syncScrollProgress } from "@/scripts/scroll-progress";

export function initEssayExplorer(): void {
  const listEl = document.querySelector<HTMLUListElement>("[data-essay-list]");
  if (!listEl || listEl.dataset.initialized === "true") return;
  const list = listEl;
  list.dataset.initialized = "true";

  const emptyEl = document.querySelector<HTMLElement>("[data-empty-state]");
  const detailsEl = document.querySelector<HTMLDetailsElement>("[data-advanced-filter]");
  const selectedCountEl = document.querySelector<HTMLElement>("[data-selected-count]");
  const activeTagBar = document.querySelector<HTMLElement>("[data-active-tag-bar]");
  const activeTagName = document.querySelector<HTMLElement>("[data-active-tag-name]");
  const topicButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-topic-filter]"));
  const sortButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-sort-mode]"));
  const advTagButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-adv-tag]"));
  const tagChips = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-tag-chip]"));
  const matchButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-tag-match]"));
  const advClearBtn = document.querySelector<HTMLButtonElement>("[data-adv-clear]");
  const clearButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-clear-tag]"));
  const explorerMain = list.parentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const itemAnimations = new Map<HTMLElement, Animation>();
  let cancelContainerTransition: (() => void) | null = null;

  const items = Array.from(listEl.querySelectorAll<HTMLLIElement>(".essay-item"));
  const topicOrder = topicButtons.map((b) => b.dataset.topicFilter ?? "");
  const validTagIds = new Set(advTagButtons.map((btn) => btn.dataset.advTag).filter((id): id is string => Boolean(id)));
  const tagLabels = new Map<string, string>();
  for (const btn of advTagButtons) {
    const id = btn.dataset.advTag;
    const label = btn.dataset.tagLabel;
    if (id && label) tagLabels.set(id, label);
  }
  for (const chip of tagChips) {
    const id = chip.dataset.tagChip;
    const label = chip.dataset.tagLabel;
    if (id && label && !tagLabels.has(id)) tagLabels.set(id, label);
  }

  let currentTopic = "all";
  const selectedTags = new Set<string>();
  let tagMatchMode: "any" | "all" = "any";
  let currentSort: "curated" | "latest" = "curated";

  const params = new URLSearchParams(window.location.search);
  const singleTag = params.get("tag");
  if (singleTag && validTagIds.has(singleTag)) {
    selectedTags.add(singleTag);
  }
  const multiTags = params.get("tags");
  if (multiTags) {
    for (const raw of multiTags.split(",")) {
      const cleaned = raw.trim();
      if (cleaned && validTagIds.has(cleaned)) {
        selectedTags.add(cleaned);
      }
    }
  }

  if (selectedTags.size > 0) {
    currentTopic = "all";
    if (detailsEl) detailsEl.open = true;
  } else {
    const initTopic = params.get("topic");
    if (initTopic && topicButtons.some((b) => b.dataset.topicFilter === initTopic)) {
      currentTopic = initTopic;
    }
  }

  if (params.get("match") === "all") {
    tagMatchMode = "all";
  }

  if (params.get("sort") === "latest") {
    currentSort = "latest";
  }

  function syncUrl() {
    const next = new URLSearchParams(window.location.search);
    next.delete("tag");

    if (currentTopic === "all") next.delete("topic");
    else next.set("topic", currentTopic);

    if (selectedTags.size > 0) {
      next.set("tags", Array.from(selectedTags).join(","));
    } else {
      next.delete("tags");
    }

    if (selectedTags.size > 1 && tagMatchMode === "all") {
      next.set("match", "all");
    } else {
      next.delete("match");
    }

    if (currentSort === "latest") next.set("sort", "latest");
    else next.delete("sort");

    const qs = next.toString();
    const target = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (target !== current) {
      window.history.replaceState(window.history.state, "", target);
    }
  }

  function renderExplorer() {
    const sorted = [...items].sort((a, b) => {
      if (currentSort === "curated") {
        const pinDiff = Number(b.dataset.pinned ?? 0) - Number(a.dataset.pinned ?? 0);
        if (pinDiff !== 0) return pinDiff;
        const orderDiff = Number(b.dataset.order ?? 0) - Number(a.dataset.order ?? 0);
        if (orderDiff !== 0) return orderDiff;
        return (b.dataset.pubdate ?? "").localeCompare(a.dataset.pubdate ?? "");
      }
      const dateDiff = (b.dataset.pubdate ?? "").localeCompare(a.dataset.pubdate ?? "");
      if (dateDiff !== 0) return dateDiff;
      return Number(b.dataset.order ?? 0) - Number(a.dataset.order ?? 0);
    });

    const selected = Array.from(selectedTags);
    const visibleItems: HTMLLIElement[] = [];
    const hiddenItems: HTMLLIElement[] = [];

    for (const item of sorted) {
      const topics = (item.dataset.topics ?? "").split(",");
      const tags = (item.dataset.tags ?? "").split(",");
      const matchTopic = currentTopic === "all" || topics.includes(currentTopic);

      let matchTag = true;
      if (selected.length > 0) {
        matchTag =
          tagMatchMode === "all" ? selected.every((t) => tags.includes(t)) : selected.some((t) => tags.includes(t));
      }

      const show = matchTopic && matchTag;
      item.hidden = !show;
      if (show) {
        visibleItems.push(item);
      } else {
        hiddenItems.push(item);
      }
    }

    const desiredOrder = [...visibleItems, ...hiddenItems];
    for (let i = 0; i < desiredOrder.length; i++) {
      const node = desiredOrder[i];
      if (list.children[i] !== node) {
        list.insertBefore(node, list.children[i] ?? null);
      }
    }

    const visible = visibleItems.length;

    topicButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.topicFilter === currentTopic));
    });
    sortButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.sortMode === currentSort));
    });
    advTagButtons.forEach((btn) => {
      const id = btn.dataset.advTag ?? "";
      btn.setAttribute("aria-pressed", String(selectedTags.has(id)));
    });
    tagChips.forEach((chip) => {
      const id = chip.dataset.tagChip ?? "";
      chip.setAttribute("aria-pressed", String(selectedTags.has(id)));
    });
    matchButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.tagMatch === tagMatchMode));
    });

    if (selectedCountEl) {
      selectedCountEl.hidden = selectedTags.size === 0;
      selectedCountEl.textContent = String(selectedTags.size);
    }

    if (advClearBtn) {
      advClearBtn.hidden = selectedTags.size === 0;
    }

    if (activeTagBar && activeTagName) {
      if (selectedTags.size > 0 && !detailsEl?.open) {
        activeTagName.textContent = selected.map((id) => `#${tagLabels.get(id) ?? id}`).join(", ");
        activeTagBar.hidden = false;
      } else {
        activeTagBar.hidden = true;
      }
    }

    if (emptyEl) emptyEl.hidden = visible > 0;
    syncUrl();
    syncScrollProgress();
  }

  function getExplorerTopScrollY(): number {
    const stage = document.querySelector<HTMLElement>(".explorer-stage");
    if (!stage) return 0;
    const stageDocTop = window.scrollY + stage.getBoundingClientRect().top;
    const headerH = document.querySelector<HTMLElement>(".site-header")?.getBoundingClientRect().height ?? 60;
    const gap = window.innerWidth >= 1240 ? 24 : 16;
    return Math.max(0, Math.round(stageDocTop - (headerH + gap)));
  }

  function commitExplorerUpdate(targetScrollY?: number): void {
    renderExplorer();
    if (typeof targetScrollY === "number" && window.scrollY !== targetScrollY) {
      window.scrollTo({ top: targetScrollY, behavior: "auto" });
    }
    const prevState =
      typeof window.history.state === "object" && window.history.state !== null
        ? (window.history.state as Record<string, unknown>)
        : {};
    window.history.replaceState({ ...prevState, scrollY: window.scrollY, space: "content" }, "", window.location.href);
    syncScrollProgress();
    window.dispatchEvent(new CustomEvent("reifying:explorer-change"));
  }

  function cancelAllItemAnimations(): void {
    for (const anim of itemAnimations.values()) {
      anim.cancel();
    }
    itemAnimations.clear();
  }

  function startPaperItemAnimation(el: HTMLElement, shiftX: number, delay: number): void {
    itemAnimations.get(el)?.cancel();
    const anim = el.animate(
      [
        { opacity: 0, transform: `translate3d(${shiftX}px, 0, 0)` },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      {
        duration: 260,
        delay,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "backwards",
      },
    );
    itemAnimations.set(el, anim);
    const cleanup = () => {
      if (itemAnimations.get(el) === anim) {
        itemAnimations.delete(el);
      }
    };
    anim.addEventListener("finish", cleanup, { once: true });
    anim.addEventListener("cancel", cleanup, { once: true });
  }

  function applyExplorerChange(direction: "forward" | "backward", mutateState: () => void): void {
    const explorerTopY = getExplorerTopScrollY();
    const isScrolledPastListTop = window.scrollY > explorerTopY + 4;

    if (!isScrolledPastListTop) {
      cancelContainerTransition?.();

      const prevListTop = list.getBoundingClientRect().top;
      const prevVisibleItems = Array.from(list.children).filter(
        (node): node is HTMLLIElement => node instanceof HTMLLIElement && !node.hidden,
      );
      const prevOffsets = new Map<HTMLLIElement, number>();
      for (const item of prevVisibleItems) {
        prevOffsets.set(item, item.getBoundingClientRect().top - prevListTop);
      }
      const wasEmptyHidden = emptyEl ? emptyEl.hidden : true;

      mutateState();
      commitExplorerUpdate();

      for (const [el, anim] of itemAnimations) {
        if (el.hidden) {
          anim.cancel();
          itemAnimations.delete(el);
        }
      }

      if (reducedMotion.matches) return;

      const nextListTop = list.getBoundingClientRect().top;
      const nextVisibleItems = Array.from(list.children).filter(
        (node): node is HTMLLIElement => node instanceof HTMLLIElement && !node.hidden,
      );
      const shiftX = direction === "forward" ? 28 : -28;
      let staggerIndex = 0;

      for (let idx = 0; idx < nextVisibleItems.length; idx++) {
        const item = nextVisibleItems[idx];
        const rect = item.getBoundingClientRect();
        const nextOffset = rect.top - nextListTop;
        const prevOffset = prevOffsets.get(item);
        const isUnchangedSlot =
          prevVisibleItems[idx] === item && prevOffset !== undefined && Math.abs(nextOffset - prevOffset) <= 4;

        if (isUnchangedSlot) continue;

        if (rect.bottom > 0 && rect.top < window.innerHeight + 60) {
          const delay = Math.min(staggerIndex * 18, 72);
          staggerIndex += 1;
          startPaperItemAnimation(item, shiftX, delay);
        }
      }

      if (emptyEl && wasEmptyHidden && !emptyEl.hidden) {
        startPaperItemAnimation(emptyEl, shiftX, 0);
      }
      return;
    }

    cancelAllItemAnimations();
    cancelContainerTransition?.();

    if (reducedMotion.matches || !explorerMain) {
      mutateState();
      commitExplorerUpdate(explorerTopY);
      return;
    }

    const headerBottom = document.querySelector<HTMLElement>(".site-header")?.getBoundingClientRect().bottom ?? 60;
    const oldVisibleItems = Array.from(list.children).filter(
      (node): node is HTMLLIElement => node instanceof HTMLLIElement && !node.hidden,
    );
    let firstOldViewportTop: number | null = null;
    const clones: HTMLElement[] = [];
    let cloneTag: "ul" | "div" = "ul";

    for (const item of oldVisibleItems) {
      const rect = item.getBoundingClientRect();
      if (rect.bottom > headerBottom && rect.top < window.innerHeight) {
        if (firstOldViewportTop === null) firstOldViewportTop = rect.top;
        const clone = item.cloneNode(true) as HTMLLIElement;
        const origRow = item.querySelector<HTMLElement>(".essay-row");
        const cloneRow = clone.querySelector<HTMLElement>(".essay-row");
        if (origRow && cloneRow) {
          cloneRow.style.paddingTop = getComputedStyle(origRow).paddingTop;
        }
        clones.push(clone);
      }
    }

    if (clones.length === 0 && emptyEl && !emptyEl.hidden) {
      const emptyRect = emptyEl.getBoundingClientRect();
      if (emptyRect.bottom > headerBottom && emptyRect.top < window.innerHeight) {
        firstOldViewportTop = emptyRect.top;
        const emptyClone = emptyEl.cloneNode(true) as HTMLElement;
        emptyClone.removeAttribute("data-empty-state");
        clones.push(emptyClone);
        cloneTag = "div";
      }
    }

    mutateState();
    commitExplorerUpdate(explorerTopY);

    const newMainTop = explorerMain.getBoundingClientRect().top;
    const inShiftX = direction === "forward" ? 44 : -44;
    const outShiftX = direction === "forward" ? -32 : 32;

    let ghostLayer: HTMLElement | null = null;
    let ghostAnim: Animation | null = null;

    if (firstOldViewportTop !== null && clones.length > 0) {
      ghostLayer = document.createElement(cloneTag);
      ghostLayer.className = cloneTag === "ul" ? "essay-list explorer-ghost-layer" : "explorer-ghost-layer";
      ghostLayer.setAttribute("aria-hidden", "true");
      ghostLayer.style.top = `${Math.round(firstOldViewportTop - newMainTop)}px`;
      for (const clone of clones) {
        ghostLayer.appendChild(clone);
      }
      explorerMain.appendChild(ghostLayer);

      ghostAnim = ghostLayer.animate(
        [
          { opacity: 1, transform: "translate3d(0, 0, 0)" },
          { opacity: 0, transform: `translate3d(${outShiftX}px, 0, 0)` },
        ],
        {
          duration: 220,
          easing: "cubic-bezier(0.32, 0, 0.67, 0)",
          fill: "forwards",
        },
      );
    }

    const incomingEl: HTMLElement = emptyEl && !emptyEl.hidden ? emptyEl : list;
    const inAnim = incomingEl.animate(
      [
        { opacity: 0, transform: `translate3d(${inShiftX}px, 0, 0)` },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      {
        duration: 280,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "backwards",
      },
    );

    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      ghostAnim?.cancel();
      inAnim.cancel();
      ghostLayer?.remove();
      if (cancelContainerTransition === cleanup) {
        cancelContainerTransition = null;
      }
    };
    cancelContainerTransition = cleanup;

    ghostAnim?.addEventListener(
      "finish",
      () => {
        ghostLayer?.remove();
      },
      { once: true },
    );
    inAnim.addEventListener("finish", cleanup, { once: true });
    inAnim.addEventListener("cancel", cleanup, { once: true });
  }

  function toggleTag(tagId: string) {
    if (!tagId || !validTagIds.has(tagId)) return;
    const adding = !selectedTags.has(tagId);
    applyExplorerChange(adding ? "forward" : "backward", () => {
      if (adding) {
        selectedTags.add(tagId);
      } else {
        selectedTags.delete(tagId);
      }
      if (selectedTags.size > 0) {
        currentTopic = "all";
      }
    });
  }

  topicButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextTopic = btn.dataset.topicFilter ?? "all";
      if (nextTopic === currentTopic && selectedTags.size === 0) {
        if (window.scrollY <= getExplorerTopScrollY() + 4) return;
        applyExplorerChange("backward", () => {});
        return;
      }
      const prevIdx = topicOrder.indexOf(currentTopic);
      const nextIdx = topicOrder.indexOf(nextTopic);
      const direction: "forward" | "backward" =
        selectedTags.size > 0 && nextTopic === "all" ? "backward" : nextIdx >= prevIdx ? "forward" : "backward";
      applyExplorerChange(direction, () => {
        currentTopic = nextTopic;
        selectedTags.clear();
      });
    });
  });

  sortButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextSort: "curated" | "latest" = btn.dataset.sortMode === "latest" ? "latest" : "curated";
      if (nextSort === currentSort && window.scrollY <= getExplorerTopScrollY() + 4) return;
      applyExplorerChange(nextSort === "latest" ? "forward" : "backward", () => {
        currentSort = nextSort;
      });
    });
  });

  advTagButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      toggleTag(btn.dataset.advTag ?? "");
    });
  });

  tagChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      toggleTag(chip.dataset.tagChip ?? "");
    });
  });

  matchButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextMatch: "any" | "all" = btn.dataset.tagMatch === "all" ? "all" : "any";
      if (nextMatch === tagMatchMode) return;
      if (selectedTags.size <= 1) {
        tagMatchMode = nextMatch;
        renderExplorer();
        return;
      }
      applyExplorerChange(nextMatch === "all" ? "forward" : "backward", () => {
        tagMatchMode = nextMatch;
      });
    });
  });

  clearButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (selectedTags.size === 0) return;
      applyExplorerChange("backward", () => {
        selectedTags.clear();
      });
    });
  });

  detailsEl?.addEventListener("toggle", () => {
    renderExplorer();
  });

  renderExplorer();
}
