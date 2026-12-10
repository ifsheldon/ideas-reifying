import type { Locale } from "@/i18n/ui";

export type TopicGroupId = "all" | "ai-agents" | "rust-wasm" | "ar-hci" | "quantum-science";

export const TAG_IDS = [
  "ai",
  "llm",
  "openai",
  "product-dev",
  "random-thoughts",
  "rust",
  "web",
  "wasm",
  "wasi",
  "ar",
  "hci",
  "apple",
  "vision-pro",
  "patent",
  "scientific-computing",
  "quantum",
] as const;

export type TagId = (typeof TAG_IDS)[number];

export interface TopicGroupMeta {
  id: TopicGroupId;
  label: Record<Locale, string>;
}

export interface TagMeta {
  id: TagId;
  label: Record<Locale, string>;
  group: Exclude<TopicGroupId, "all">;
}

export const TOPIC_GROUPS: readonly TopicGroupMeta[] = [
  { id: "all", label: { zh: "全部", en: "All" } },
  { id: "ai-agents", label: { zh: "AI 与 Agent", en: "AI & Agents" } },
  { id: "rust-wasm", label: { zh: "Rust 与 WASM", en: "Rust & WASM" } },
  { id: "ar-hci", label: { zh: "AR 与人机交互", en: "AR & HCI" } },
  { id: "quantum-science", label: { zh: "量子与科学计算", en: "Quantum & Science" } },
];

export const TAGS: Record<TagId, TagMeta> = {
  ai: { id: "ai", label: { zh: "AI", en: "AI" }, group: "ai-agents" },
  llm: { id: "llm", label: { zh: "大语言模型", en: "LLM" }, group: "ai-agents" },
  openai: { id: "openai", label: { zh: "OpenAI", en: "OpenAI" }, group: "ai-agents" },
  "product-dev": { id: "product-dev", label: { zh: "产品开发", en: "Product Dev" }, group: "ai-agents" },
  "random-thoughts": { id: "random-thoughts", label: { zh: "随想", en: "Random Thoughts" }, group: "ai-agents" },
  rust: { id: "rust", label: { zh: "Rust", en: "Rust" }, group: "rust-wasm" },
  web: { id: "web", label: { zh: "Web", en: "Web" }, group: "rust-wasm" },
  wasm: { id: "wasm", label: { zh: "WebAssembly", en: "WebAssembly" }, group: "rust-wasm" },
  wasi: { id: "wasi", label: { zh: "WASI", en: "WASI" }, group: "rust-wasm" },
  ar: { id: "ar", label: { zh: "增强现实", en: "AR" }, group: "ar-hci" },
  hci: { id: "hci", label: { zh: "人机交互", en: "HCI" }, group: "ar-hci" },
  apple: { id: "apple", label: { zh: "苹果", en: "Apple" }, group: "ar-hci" },
  "vision-pro": { id: "vision-pro", label: { zh: "Vision Pro", en: "Vision Pro" }, group: "ar-hci" },
  patent: { id: "patent", label: { zh: "专利", en: "Patent" }, group: "ar-hci" },
  "scientific-computing": {
    id: "scientific-computing",
    label: { zh: "科学计算", en: "Scientific Computing" },
    group: "quantum-science",
  },
  quantum: { id: "quantum", label: { zh: "量子计算", en: "Quantum Computing" }, group: "quantum-science" },
};

export function getGroupsForTags(tags: readonly TagId[]): Exclude<TopicGroupId, "all">[] {
  const seen = new Set<Exclude<TopicGroupId, "all">>();
  for (const tag of tags) {
    seen.add(TAGS[tag].group);
  }
  return Array.from(seen);
}
