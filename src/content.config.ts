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

export const collections = { blog, rustwhy };
