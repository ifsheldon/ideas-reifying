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

  const items = Array.from(listEl.querySelectorAll<HTMLLIElement>(".essay-item"));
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
    window.history.replaceState(null, "", target);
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
    let visible = 0;

    for (const item of sorted) {
      list.appendChild(item);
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
      if (show) visible += 1;
    }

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

  function toggleTag(tagId: string) {
    if (!tagId || !validTagIds.has(tagId)) return;
    if (selectedTags.has(tagId)) {
      selectedTags.delete(tagId);
    } else {
      selectedTags.add(tagId);
    }
    if (selectedTags.size > 0) {
      currentTopic = "all";
    }
    renderExplorer();
  }

  topicButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentTopic = btn.dataset.topicFilter ?? "all";
      selectedTags.clear();
      renderExplorer();
    });
  });

  sortButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentSort = btn.dataset.sortMode === "latest" ? "latest" : "curated";
      renderExplorer();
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
      tagMatchMode = btn.dataset.tagMatch === "all" ? "all" : "any";
      renderExplorer();
    });
  });

  clearButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedTags.clear();
      renderExplorer();
    });
  });

  detailsEl?.addEventListener("toggle", () => {
    renderExplorer();
  });

  renderExplorer();
}
