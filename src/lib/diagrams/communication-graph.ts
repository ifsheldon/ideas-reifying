export type IndexedPoint = [number, number];
export type GraphLink = [IndexedPoint, IndexedPoint];

export interface CommunicationAnimation {
  t: number;
  t_glow: number;
  t_last: number;
  t_fadeout: number;
}

export interface CommunicationGraph {
  version: 1;
  agentCount: number;
  timeSteps: number;
  links: GraphLink[];
  discoveries: IndexedPoint[];
  animation: CommunicationAnimation;
}

export interface CommunicationRowLabel {
  label: string;
  detail?: string;
}

export interface TimelineLayout {
  width?: number;
  height?: number;
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
  timeLabelY?: number;
}

export interface TimelinePoint {
  x: number;
  y: number;
}

export interface DerivedTimelineLink {
  arrivalAt: number;
  duration: number;
  from: TimelinePoint;
  fromIndex: IndexedPoint;
  groupKey: string;
  id: string;
  kind: "draw" | "fade";
  startAt: number;
  to: TimelinePoint;
  toIndex: IndexedPoint;
}

export type DerivedTimelineNode = TimelinePoint & {
  activeAt?: number;
  discoveryAt?: number;
  index: IndexedPoint;
};

export interface DerivedTimelineModel {
  animation: CommunicationAnimation;
  fadeOutAt: number;
  height: number;
  links: DerivedTimelineLink[];
  loop: number;
  nodes: DerivedTimelineNode[];
  timeLabelY: number;
  width: number;
  xs: number[];
  ys: number[];
}

export interface CommunicationTimelineFrameLinkState {
  link: DerivedTimelineLink;
  opacity: number;
  pathProgress: number;
}

export interface CommunicationTimelineFrameNodeState {
  haloOpacity: number;
  node: DerivedTimelineNode;
  nodeOpacity: number;
  state: "active" | "discovery" | "muted";
}

export interface CommunicationTimelineFrameState {
  links: CommunicationTimelineFrameLinkState[];
  model: DerivedTimelineModel;
  nodes: CommunicationTimelineFrameNodeState[];
  timeSeconds: number;
}

export type CommunicationGraphValidation =
  | { success: true; data: CommunicationGraph }
  | { success: false; errors: string[] };

export type CommunicationPresetName = "hat" | "lone" | "swarm" | "default";

export const MANIFESTO_COMMUNICATION_ANIMATION: CommunicationAnimation = {
  t: 0.86,
  t_glow: 0.26,
  t_last: 0.64,
  t_fadeout: 0.42,
};

export const DEFAULT_COMMUNICATION_ANIMATION: CommunicationAnimation = {
  t: 1,
  t_glow: 0.3,
  t_last: 0.7,
  t_fadeout: 0.5,
};

export const HAT_CONVERSATION_GRAPH: CommunicationGraph = {
  version: 1,
  agentCount: 2,
  timeSteps: 6,
  links: [
    [
      [0, 1],
      [1, 1],
    ],
    [
      [1, 1],
      [1, 2],
    ],
    [
      [1, 2],
      [0, 2],
    ],
    [
      [0, 2],
      [0, 3],
    ],
    [
      [0, 3],
      [1, 3],
    ],
    [
      [1, 3],
      [1, 4],
    ],
    [
      [1, 4],
      [0, 4],
    ],
    [
      [0, 4],
      [0, 5],
    ],
    [
      [0, 5],
      [1, 5],
    ],
    [
      [1, 5],
      [1, 6],
    ],
  ],
  discoveries: [[1, 6]],
  animation: MANIFESTO_COMMUNICATION_ANIMATION,
};

export const LONE_RESEARCHER_GRAPH: CommunicationGraph = {
  version: 1,
  agentCount: 1,
  timeSteps: 5,
  links: [
    [
      [0, 1],
      [0, 2],
    ],
    [
      [0, 2],
      [0, 3],
    ],
    [
      [0, 3],
      [0, 4],
    ],
    [
      [0, 4],
      [0, 5],
    ],
  ],
  discoveries: [[0, 5]],
  animation: MANIFESTO_COMMUNICATION_ANIMATION,
};

export const COORDINATOR_SWARM_GRAPH: CommunicationGraph = {
  version: 1,
  agentCount: 5,
  timeSteps: 5,
  links: [
    [
      [0, 1],
      [1, 1],
    ],
    [
      [0, 1],
      [2, 1],
    ],
    [
      [0, 1],
      [3, 1],
    ],
    [
      [1, 1],
      [1, 2],
    ],
    [
      [2, 1],
      [2, 2],
    ],
    [
      [3, 1],
      [3, 2],
    ],
    [
      [1, 2],
      [0, 3],
    ],
    [
      [2, 2],
      [0, 3],
    ],
    [
      [3, 2],
      [0, 3],
    ],
    [
      [0, 3],
      [4, 3],
    ],
    [
      [4, 3],
      [4, 4],
    ],
    [
      [4, 4],
      [0, 5],
    ],
  ],
  discoveries: [[0, 5]],
  animation: MANIFESTO_COMMUNICATION_ANIMATION,
};

export const DEFAULT_COMMUNICATION_GRAPH: CommunicationGraph = {
  version: 1,
  agentCount: 3,
  timeSteps: 5,
  links: [
    [
      [1, 1],
      [1, 2],
    ],
    [
      [0, 2],
      [1, 2],
    ],
    [
      [1, 2],
      [1, 3],
    ],
    [
      [1, 3],
      [2, 3],
    ],
    [
      [1, 3],
      [0, 4],
    ],
    [
      [2, 3],
      [2, 4],
    ],
    [
      [2, 4],
      [1, 5],
    ],
  ],
  discoveries: [[1, 5]],
  animation: DEFAULT_COMMUNICATION_ANIMATION,
};

export interface ResolvedCommunicationPreset {
  graph: CommunicationGraph;
  rowLabels: CommunicationRowLabel[];
  title: string;
}

/** Resolves a built-in preset graph, title, and localized row labels. */
export function resolveCommunicationPreset(
  preset: CommunicationPresetName,
  locale: "zh" | "en",
): ResolvedCommunicationPreset {
  switch (preset) {
    case "hat":
      return {
        graph: HAT_CONVERSATION_GRAPH,
        rowLabels:
          locale === "zh" ? [{ label: "人类" }, { label: "智能体" }] : [{ label: "Human" }, { label: "Agent" }],
        title: locale === "zh" ? "人类-智能体对话" : "Human-agent conversation",
      };
    case "lone":
      return {
        graph: LONE_RESEARCHER_GRAPH,
        rowLabels: locale === "zh" ? [{ label: "人类" }] : [{ label: "Human" }],
        title: locale === "zh" ? "独狼研究者" : "Lone researcher",
      };
    case "swarm":
      return {
        graph: COORDINATOR_SWARM_GRAPH,
        rowLabels:
          locale === "zh"
            ? [{ label: "规划者" }, { label: "A1" }, { label: "A2" }, { label: "A3" }, { label: "A4" }]
            : [{ label: "Lead" }, { label: "A1" }, { label: "A2" }, { label: "A3" }, { label: "A4" }],
        title: locale === "zh" ? "中心编排智能体群" : "Coordinator swarm",
      };
    case "default":
      return {
        graph: DEFAULT_COMMUNICATION_GRAPH,
        rowLabels: [{ label: "0" }, { label: "1" }, { label: "2" }],
        title: locale === "zh" ? "通信时间线图" : "Communication timeline graph",
      };
  }
}

/** Computes default SVG coordinates with clearance for row labels, halos, and time labels. */
export function defaultTimelineLayout(
  graph: Pick<CommunicationGraph, "agentCount">,
  hasNamedLabels: boolean,
): Required<TimelineLayout> {
  const width = 680;
  const left = hasNamedLabels ? 128 : 104;
  const right = 620;

  if (graph.agentCount === 1) {
    return {
      width,
      height: 164,
      left,
      right,
      top: 74,
      bottom: 74,
      timeLabelY: 136,
    };
  }

  if (graph.agentCount === 2) {
    return {
      width,
      height: 240,
      left,
      right,
      top: 62,
      bottom: 158,
      timeLabelY: 214,
    };
  }

  const top = 58;
  const bottom = top + (graph.agentCount - 1) * 58;
  const timeLabelY = bottom + 50;
  return {
    width,
    height: timeLabelY + 26,
    left,
    right,
    top,
    bottom,
    timeLabelY,
  };
}

/** Validates graph-like JSON without external runtime schema dependencies. */
export function validateCommunicationGraph(value: unknown): CommunicationGraphValidation {
  const errors: string[] = [];
  if (!isPlainObject(value)) {
    return { success: false, errors: ["Graph must be an object."] };
  }

  if (value.version !== 1) {
    errors.push("version: Must equal 1.");
  }

  const agentCount = value.agentCount;
  if (typeof agentCount !== "number" || !Number.isInteger(agentCount) || agentCount < 1) {
    errors.push("agentCount: Must be an integer >= 1.");
  }

  const timeSteps = value.timeSteps;
  if (typeof timeSteps !== "number" || !Number.isInteger(timeSteps) || timeSteps < 1) {
    errors.push("timeSteps: Must be an integer >= 1.");
  }

  const anim = value.animation;
  if (!isPlainObject(anim)) {
    errors.push("animation: Must be an object.");
  } else {
    for (const key of ["t", "t_glow", "t_last", "t_fadeout"] as const) {
      const v = anim[key];
      if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) {
        errors.push(`animation.${key}: Must be a positive finite number.`);
      }
    }
  }

  if (!Array.isArray(value.links)) {
    errors.push("links: Must be an array.");
  }

  if (!Array.isArray(value.discoveries)) {
    errors.push("discoveries: Must be an array.");
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  const validAgentCount = agentCount as number;
  const validTimeSteps = timeSteps as number;
  const rawLinks = value.links as unknown[];
  const rawDiscoveries = value.discoveries as unknown[];
  const validatedLinks: GraphLink[] = [];
  const validatedDiscoveries: IndexedPoint[] = [];
  const linkKeys = new Set<string>();
  const discoveryKeys = new Set<string>();

  rawLinks.forEach((entry, index) => {
    if (!Array.isArray(entry) || entry.length !== 2) {
      errors.push(`links.${index}: Must be a pair of [agent, time] coordinates.`);
      return;
    }

    const from = parsePoint(entry[0], validAgentCount, validTimeSteps, errors, `links.${index}.0`);
    const to = parsePoint(entry[1], validAgentCount, validTimeSteps, errors, `links.${index}.1`);
    if (!from || !to) return;

    const [fromAgent, fromTime] = from;
    const [toAgent, toTime] = to;

    if (toTime < fromTime) {
      errors.push(`links.${index}: Links cannot go backward in time.`);
    }

    if (fromAgent === toAgent && fromTime === toTime) {
      errors.push(`links.${index}: Links cannot connect a node to itself.`);
    }

    const linkKey = `${fromAgent}:${fromTime}->${toAgent}:${toTime}`;
    if (linkKeys.has(linkKey)) {
      errors.push(`links.${index}: Duplicate links are not allowed.`);
    }
    linkKeys.add(linkKey);
    validatedLinks.push([from, to]);
  });

  rawDiscoveries.forEach((entry, index) => {
    const point = parsePoint(entry, validAgentCount, validTimeSteps, errors, `discoveries.${index}`);
    if (!point) return;

    const discoveryKey = keyForIndexedPoint(point);
    if (discoveryKeys.has(discoveryKey)) {
      errors.push(`discoveries.${index}: Duplicate discoveries are not allowed.`);
    }
    discoveryKeys.add(discoveryKey);
    validatedDiscoveries.push(point);
  });

  if (errors.length > 0) {
    return { success: false, errors };
  }

  const rawAnim = anim as Record<string, number>;
  return {
    success: true,
    data: {
      version: 1,
      agentCount: validAgentCount,
      timeSteps: validTimeSteps,
      links: validatedLinks,
      discoveries: validatedDiscoveries,
      animation: {
        t: rawAnim.t,
        t_glow: rawAnim.t_glow,
        t_last: rawAnim.t_last,
        t_fadeout: rawAnim.t_fadeout,
      },
    },
  };
}

/** Derives coordinates, link timing, node timing, and loop timing from a graph. */
export function deriveCommunicationTimeline(
  graph: CommunicationGraph,
  layout: TimelineLayout = {},
): DerivedTimelineModel {
  const width = layout.width ?? 720;
  const height = layout.height ?? Math.max(260, 120 + Math.max(0, graph.agentCount - 1) * 64);
  const left = layout.left ?? 92;
  const right = layout.right ?? width - 72;
  const top = layout.top ?? 72;
  const bottom = layout.bottom ?? height - 72;
  const timeLabelY = layout.timeLabelY ?? height - 28;
  const xs = positions(graph.timeSteps, left, right);
  const ys = positions(graph.agentCount, top, bottom);
  const verticalFadeDuration = graph.animation.t / 6;

  const links = graph.links.map(([fromIndex, toIndex], index) => {
    const [fromAgent, fromTime] = fromIndex;
    const [toAgent, toTime] = toIndex;
    const kind: "draw" | "fade" = fromTime === toTime ? "fade" : "draw";
    const startAt = (fromTime - 1) * graph.animation.t;
    const duration = kind === "draw" ? (toTime - fromTime) * graph.animation.t : verticalFadeDuration;
    const arrivalAt = startAt + duration;

    return {
      id: `link-${index}-${fromAgent}-${fromTime}-${toAgent}-${toTime}`,
      from: pointFor(xs, ys, fromIndex),
      to: pointFor(xs, ys, toIndex),
      fromIndex,
      toIndex,
      kind,
      groupKey: `${fromTime}->${toTime}`,
      startAt,
      duration,
      arrivalAt,
    } satisfies DerivedTimelineLink;
  });

  const activeNodes = new Map<string, number>();
  for (const link of links) {
    setEarliest(activeNodes, keyForIndexedPoint(link.fromIndex), link.startAt);
    setEarliest(activeNodes, keyForIndexedPoint(link.toIndex), link.kind === "fade" ? link.startAt : link.arrivalAt);
  }

  const discoveryKeys = new Set(graph.discoveries.map(keyForIndexedPoint));
  const nodes: DerivedTimelineNode[] = [];
  for (let agent = 0; agent < graph.agentCount; agent += 1) {
    for (let step = 1; step <= graph.timeSteps; step += 1) {
      const index: IndexedPoint = [agent, step];
      const key = keyForIndexedPoint(index);
      const activeAt = activeNodes.get(key);
      nodes.push({
        ...pointFor(xs, ys, index),
        index,
        activeAt: discoveryKeys.has(key) ? undefined : activeAt,
        discoveryAt: discoveryKeys.has(key) ? activeAt : undefined,
      });
    }
  }

  const lastArrival = links.reduce((latest, link) => Math.max(latest, link.arrivalAt), 0);
  const fadeOutAt = lastArrival + graph.animation.t_glow + graph.animation.t_last;
  const loop = fadeOutAt + graph.animation.t_fadeout;

  return {
    animation: graph.animation,
    fadeOutAt,
    height,
    links,
    loop,
    nodes,
    timeLabelY,
    width,
    xs,
    ys,
  };
}

/** Derives link progress, link opacity, and node activation at a timestamp. */
export function deriveCommunicationTimelineFrameState(
  model: DerivedTimelineModel,
  timeSeconds: number,
): CommunicationTimelineFrameState {
  const time = clamp(timeSeconds, 0, model.loop);
  const fadeMultiplier = 1 - progressBetween(time, model.fadeOutAt, model.loop);

  return {
    links: model.links.map((link) => ({
      link,
      opacity: linkOpacity(link, time, fadeMultiplier),
      pathProgress: link.kind === "draw" ? progressBetween(time, link.startAt, link.arrivalAt) : 1,
    })),
    model,
    nodes: model.nodes.map((node) =>
      node.discoveryAt !== undefined
        ? discoveryNodeState(node, model, time, fadeMultiplier)
        : activeNodeState(node, model, time, fadeMultiplier),
    ),
    timeSeconds: time,
  };
}

function activeNodeState(
  node: DerivedTimelineNode,
  model: DerivedTimelineModel,
  time: number,
  fadeMultiplier: number,
): CommunicationTimelineFrameNodeState {
  if (node.activeAt === undefined) {
    return { haloOpacity: 0, node, nodeOpacity: 0, state: "muted" };
  }

  const opacity = progressBetween(time, node.activeAt, node.activeAt + model.animation.t / 6) * fadeMultiplier;
  return {
    haloOpacity: 0.08 * opacity,
    node,
    nodeOpacity: opacity,
    state: opacity > 0 ? "active" : "muted",
  };
}

function discoveryNodeState(
  node: DerivedTimelineNode,
  model: DerivedTimelineModel,
  time: number,
  fadeMultiplier: number,
): CommunicationTimelineFrameNodeState {
  if (node.discoveryAt === undefined) {
    return { haloOpacity: 0, node, nodeOpacity: 0, state: "muted" };
  }

  const opacity = progressBetween(time, node.discoveryAt, node.discoveryAt + model.animation.t / 6) * fadeMultiplier;
  return {
    haloOpacity: 0.12 * opacity,
    node,
    nodeOpacity: opacity,
    state: opacity > 0 ? "discovery" : "muted",
  };
}

function linkOpacity(link: DerivedTimelineLink, time: number, fadeMultiplier: number): number {
  const baseOpacity = link.kind === "draw" ? 0.9 : 0.7;
  if (link.kind === "draw") {
    return time >= link.startAt ? baseOpacity * fadeMultiplier : 0;
  }

  return baseOpacity * progressBetween(time, link.startAt, link.arrivalAt) * fadeMultiplier;
}

function parsePoint(
  value: unknown,
  agentCount: number,
  timeSteps: number,
  errors: string[],
  path: string,
): IndexedPoint | null {
  if (!Array.isArray(value) || value.length !== 2) {
    errors.push(`${path}: Point must be [agent, time].`);
    return null;
  }
  const [agent, time] = value;
  if (typeof agent !== "number" || !Number.isInteger(agent)) {
    errors.push(`${path}.0: Agent index must be an integer.`);
    return null;
  }
  if (typeof time !== "number" || !Number.isInteger(time)) {
    errors.push(`${path}.1: Time step must be an integer.`);
    return null;
  }
  if (agent < 0 || agent >= agentCount) {
    errors.push(`${path}.0: Agent index must be between 0 and ${agentCount - 1}.`);
  }
  if (time < 1 || time > timeSteps) {
    errors.push(`${path}.1: Time step must be between 1 and ${timeSteps}.`);
  }
  return [agent, time];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function progressBetween(value: number, start: number, end: number): number {
  if (end <= start) {
    return value >= end ? 1 : 0;
  }

  return easeInOut(clamp((value - start) / (end - start), 0, 1));
}

function easeInOut(value: number): number {
  return value * value * (3 - 2 * value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function keyForIndexedPoint([agent, time]: IndexedPoint): string {
  return `${agent}:${time}`;
}

function pointFor(xs: number[], ys: number[], [agent, time]: IndexedPoint): TimelinePoint {
  return {
    x: xs[time - 1],
    y: ys[agent],
  };
}

function positions(count: number, start: number, end: number): number[] {
  if (count === 1) {
    return [(start + end) / 2];
  }

  const step = (end - start) / (count - 1);
  return Array.from({ length: count }, (_, index) => start + step * index);
}

function setEarliest(map: Map<string, number>, key: string, value: number): void {
  map.set(key, Math.min(map.get(key) ?? value, value));
}
