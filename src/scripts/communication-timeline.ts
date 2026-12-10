import {
  type DerivedTimelineModel,
  deriveCommunicationTimeline,
  deriveCommunicationTimelineFrameState,
  type TimelineLayout,
  validateCommunicationGraph,
} from "@/lib/diagrams/communication-graph";

interface CachedNodeElements {
  index: number;
  isDiscovery: boolean;
  halo: SVGCircleElement | null;
  core: SVGCircleElement | null;
}

class AgenticsTimelineElement extends HTMLElement {
  private model: DerivedTimelineModel | null = null;
  private linkEls: Array<SVGLineElement | null> = [];
  private nodeEls: CachedNodeElements[] = [];
  private play = true;
  private isInView = false;
  private elapsedMs = 0;
  private lastTickMs: number | null = null;
  private rafId = 0;
  private observer: IntersectionObserver | null = null;
  private reducedMotionQuery: MediaQueryList | null = null;

  private readonly handleMotionChange = () => {
    this.syncPlayback();
  };

  private readonly handleVisibilityChange = () => {
    this.syncPlayback();
  };

  private readonly tick = (nowMs: number) => {
    this.rafId = 0;
    if (!this.shouldAnimate() || !this.model) return;

    if (this.lastTickMs !== null) {
      const deltaMs = Math.min(100, Math.max(0, nowMs - this.lastTickMs));
      this.elapsedMs += deltaMs;
    }
    this.lastTickMs = nowMs;

    const loopMs = Math.max(1, this.model.loop * 1000);
    const timeSeconds = (this.elapsedMs % loopMs) / 1000;
    this.applyFrame(timeSeconds);

    this.rafId = window.requestAnimationFrame(this.tick);
  };

  connectedCallback(): void {
    this.cleanup();

    const rawGraph = this.dataset.graph;
    if (!rawGraph) return;

    let parsedGraph: unknown;
    try {
      parsedGraph = JSON.parse(rawGraph);
    } catch (_err) {
      return;
    }

    const validation = validateCommunicationGraph(parsedGraph);
    if (!validation.success) return;

    let parsedLayout: TimelineLayout = {};
    if (this.dataset.layout) {
      try {
        parsedLayout = JSON.parse(this.dataset.layout) as TimelineLayout;
      } catch (_err) {
        parsedLayout = {};
      }
    }

    this.play = this.dataset.play !== "false";
    this.model = deriveCommunicationTimeline(validation.data, parsedLayout);
    this.cacheSvgElements();

    this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.reducedMotionQuery.addEventListener("change", this.handleMotionChange);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);

    this.elapsedMs = 0;
    this.lastTickMs = null;

    if (!this.play || this.reducedMotionQuery.matches) {
      this.applyFrame(this.model.fadeOutAt);
      return;
    }

    this.applyFrame(0);

    if (typeof IntersectionObserver === "function") {
      this.observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.target === this) {
              this.isInView = entry.isIntersecting;
            }
          }
          this.syncPlayback();
        },
        { threshold: 0.05 },
      );
      this.observer.observe(this);
    } else {
      this.isInView = true;
      this.syncPlayback();
    }
  }

  disconnectedCallback(): void {
    this.cleanup();
  }

  private cleanup(): void {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.lastTickMs = null;
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.reducedMotionQuery) {
      this.reducedMotionQuery.removeEventListener("change", this.handleMotionChange);
      this.reducedMotionQuery = null;
    }
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
  }

  private cacheSvgElements(): void {
    this.linkEls = [];
    this.nodeEls = [];
    if (!this.model) return;

    this.linkEls = this.model.links.map((_, index) => this.querySelector<SVGLineElement>(`[data-tl-link="${index}"]`));

    this.model.nodes.forEach((node, index) => {
      if (node.activeAt === undefined && node.discoveryAt === undefined) return;
      this.nodeEls.push({
        index,
        isDiscovery: node.discoveryAt !== undefined,
        halo: this.querySelector<SVGCircleElement>(`[data-tl-halo="${index}"]`),
        core: this.querySelector<SVGCircleElement>(`[data-tl-core="${index}"]`),
      });
    });
  }

  private shouldAnimate(): boolean {
    if (!this.isConnected || !this.model || !this.play) return false;
    if (this.reducedMotionQuery?.matches) return false;
    if (!this.isInView) return false;
    if (document.visibilityState !== "visible") return false;
    return true;
  }

  private syncPlayback(): void {
    if (!this.model) return;

    if (!this.play || this.reducedMotionQuery?.matches) {
      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      this.lastTickMs = null;
      this.applyFrame(this.model.fadeOutAt);
      return;
    }

    if (this.shouldAnimate()) {
      if (!this.rafId) {
        this.lastTickMs = null;
        this.rafId = window.requestAnimationFrame(this.tick);
      }
    } else if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
      this.lastTickMs = null;
    }
  }

  private applyFrame(timeSeconds: number): void {
    if (!this.model) return;

    const frame = deriveCommunicationTimelineFrameState(this.model, timeSeconds);

    for (let i = 0; i < frame.links.length; i += 1) {
      const el = this.linkEls[i];
      if (!el) continue;

      const { link, opacity, pathProgress } = frame.links[i];
      const toX = link.from.x + (link.to.x - link.from.x) * pathProgress;
      const toY = link.from.y + (link.to.y - link.from.y) * pathProgress;
      const renderedOpacity = link.kind === "draw" && pathProgress <= 0.001 ? 0 : opacity;

      el.setAttribute("x2", toX.toFixed(2));
      el.setAttribute("y2", toY.toFixed(2));
      el.setAttribute("opacity", renderedOpacity.toFixed(4));
    }

    for (const entry of this.nodeEls) {
      const nodeState = frame.nodes[entry.index];
      if (!nodeState) continue;

      if (entry.halo) {
        const radius = entry.isDiscovery
          ? 34 * (0.82 + 0.18 * nodeState.nodeOpacity)
          : 22 * (0.9 + 0.1 * nodeState.nodeOpacity);
        entry.halo.setAttribute("r", radius.toFixed(2));
        entry.halo.setAttribute("opacity", nodeState.haloOpacity.toFixed(4));
      }

      if (entry.core) {
        entry.core.setAttribute("opacity", nodeState.nodeOpacity.toFixed(4));
      }
    }
  }
}

if (!customElements.get("agentics-timeline")) {
  customElements.define("agentics-timeline", AgenticsTimelineElement);
}
