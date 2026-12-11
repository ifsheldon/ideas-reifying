import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { TAG_IDS } from "@/data/tags";

const blog = defineCollection({
  loader: glob({
    pattern: "**/*.{md,mdx}",
    base: "./src/content/blog",
    generateId: ({ entry }) => entry,
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      lang: z.enum(["zh", "en"]),
      pubDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      updatedDate: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
      order: z.number().int(),
      pinned: z.boolean().optional(),
      tags: z.array(z.enum(TAG_IDS)).min(1),
      cover: image().optional(),
      showCover: z.boolean().optional(),
    }),
});

const rustwhy = defineCollection({
  loader: glob({
    pattern: "**/*.{md,mdx}",
    base: "./src/content/rustwhy",
    generateId: ({ entry }) => entry,
  }),
  schema: () =>
    z.object({
      title: z.string(),
      description: z.string(),
      lang: z.enum(["zh", "en"]),
      pubDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      updatedDate: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
      order: z.number().int(),
    }),
});

const sfqc = defineCollection({
  loader: glob({
    pattern: "**/*.{md,mdx}",
    base: "./src/content/sfqc",
    generateId: ({ entry }) => entry,
  }),
  schema: () =>
    z.object({
      title: z.string(),
      subtitle: z.string().optional(),
      description: z.string(),
      lead: z.string().optional(),
      lang: z.enum(["zh", "en"]),
      pubDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      updatedDate: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
      order: z.number().int(),
      hero: z.enum(["qec-mountain"]).optional(),
      colophon: z.string().optional(),
      numberEquations: z.boolean().optional(),
      stackedTables: z.boolean().optional(),
      toc: z
        .array(
          z.object({
            id: z.string(),
            label: z.string(),
            kind: z.enum(["part", "sub", "item"]),
            number: z.union([z.number(), z.string()]).optional(),
            group: z.string().optional(),
          }),
        )
        .optional(),
      topSections: z
        .array(
          z.object({
            id: z.string(),
            label: z.string(),
          }),
        )
        .optional(),
    }),
});

export const collections = { blog, rustwhy, sfqc };
