import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { categories } from "./config/categories";

const text = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !value.startsWith("TODO"), { message: "This text still says TODO" });

const localizedText = z.object({ en: text, "zh-TW": text });

/** One file per photo: src/content/photos/<category>/<slug>.md. */
const photos = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/photos" }),
  schema: ({ image }) =>
    z.object({
      title: localizedText,
      slug: z.string(),
      category: z.enum(categories.map(({ slug }) => slug)),
      image: image(),
      alt: localizedText,
      featured: z.boolean().default(false),
      /** false: only shown on the page of its show, never in the portfolio. */
      portfolio: z.boolean().default(true),
      /** Photos of a show get both of these from the show. */
      date: z.coerce.date().optional(),
      caption: localizedText.optional(),
      order: z.number().default(999),
    }),
});

/** One file per show: src/content/shows/<date>-<short-name>.md. */
const shows = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/shows" }),
  schema: z.object({
    name: localizedText,
    venue: localizedText,
    date: z.coerce.date(),
    /** The slugs of its photos, in the order of the page. The first one is the cover. */
    photos: z.array(z.string()).min(1),
  }),
});

export const collections = { photos, shows };
