import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

const SAFE_RELATIVE_PATH = /^[a-zA-Z0-9._/-]+$/;

function resolveWellKnownTarget(root: string, relPath: string): string {
  if (!relPath || relPath.startsWith("/") || relPath.includes("\\") || relPath.includes("\0")) {
    throw new Error(`Invalid .well-known relative path: ${JSON.stringify(relPath)}`);
  }
  if (!SAFE_RELATIVE_PATH.test(relPath)) {
    throw new Error(`Unsupported characters in .well-known path: ${JSON.stringify(relPath)}`);
  }
  const segments = relPath.split("/");
  if (segments.some((segment) => segment === "" || segment === "." || segment === "..")) {
    throw new Error(`Unsafe .well-known path segment: ${JSON.stringify(relPath)}`);
  }
  const target = path.resolve(root, relPath);
  if (!target.startsWith(`${root}${path.sep}`)) {
    throw new Error(`Resolved .well-known path escapes target root: ${JSON.stringify(relPath)}`);
  }
  return target;
}

/**
 * Optionally emits deployment-specific `.well-known/*` files during `astro build`
 * when `WELL_KNOWN_FILES` is configured as a JSON map of `{ relativePath: content }`.
 */
export function wellKnownFilesIntegration(): AstroIntegration {
  return {
    name: "well-known-files",
    hooks: {
      "astro:build:done": ({ dir }) => {
        const raw = process.env.WELL_KNOWN_FILES?.trim();
        if (!raw) return;

        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch (error) {
          throw new Error(`WELL_KNOWN_FILES must be valid JSON: ${(error as Error).message}`);
        }

        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("WELL_KNOWN_FILES must be a JSON object mapping relative paths to file contents.");
        }

        const wellKnownRoot = path.resolve(fileURLToPath(dir), ".well-known");
        for (const [relPath, content] of Object.entries(parsed)) {
          if (typeof content !== "string") {
            throw new Error(`WELL_KNOWN_FILES[${JSON.stringify(relPath)}] must be a string.`);
          }
          const target = resolveWellKnownTarget(wellKnownRoot, relPath);
          mkdirSync(path.dirname(target), { recursive: true });
          writeFileSync(target, content, "utf8");
        }
      },
    },
  };
}
