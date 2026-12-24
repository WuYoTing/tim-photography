import { readdirSync, readFileSync } from "node:fs";
import sitemap from "@astrojs/sitemap";
import { defineConfig, fontProviders, sharpImageService } from "astro/config";
import zhTw from "./src/i18n/zh-tw.json" with { type: "json" };

// For a custom domain, change `site` and set `base` to "/". Nothing else needs to change.
const site = "https://wuyoting.github.io";
const base = "/tim-photography";

/** Categories that were removed, so that old links keep working. */
const movedCategories = { portrait: "live", art: "travel" };

/** Every different Chinese character in a text. */
const getCharacters = (text) => [...new Set(text.match(/[\u3000-\u9fff\uff00-\uffef]/g))].sort();

/**
 * The Chinese text that is set in the title font. The complete font is several megabytes, so only
 * the characters that are used are downloaded: one small file for headings and category names, and
 * one for photo titles, which most pages do not need. The next build picks up new photo titles.
 */
const headings = getCharacters(
  [
    ...Object.values(zhTw)
      .flatMap((section) => Object.entries(section))
      .filter(([key]) => /heading$/i.test(key))
      .map(([, text]) => text),
    ...readFileSync("src/config/categories.ts", "utf8").match(/^ *label:.*$/gm),
  ].join("")
);
const photoTitles = getCharacters(
  readdirSync("src/content/photos", { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".md"))
    .map((file) => readFileSync(`src/content/photos/${file}`, "utf8"))
    .map((text) => text.match(/^title:[\s\S]*?zh-TW:(.*)$/m)?.[1])
    .join("")
).filter((character) => !headings.includes(character));

export default defineConfig({
  site,
  base,
  // GitHub Pages redirects addresses without a trailing slash, so every link has one.
  trailingSlash: "always",
  prefetch: { prefetchAll: true },
  i18n: {
    defaultLocale: "en",
    locales: ["en", "zh-tw"],
    routing: { prefixDefaultLocale: false },
  },
  // Downloaded while building and served from this site, so visitors never contact Google.
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Jost",
      cssVariable: "--font-jost",
      weights: ["400 500"],
      styles: ["normal"],
      subsets: ["latin"],
      // Jost has no Chinese characters. Those come from the visitor's own device.
      fallbacks: ["PingFang TC", "Noto Sans TC", "Microsoft JhengHei", "sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Nothing You Could Do",
      cssVariable: "--font-title-latin",
      weights: [400],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: [],
    },
    ...[
      { cssVariable: "--font-title-chinese", glyphs: headings },
      { cssVariable: "--font-title-chinese-photos", glyphs: photoTitles },
    ].map(({ cssVariable, glyphs }) => ({
      provider: fontProviders.google(),
      name: "Noto Serif TC",
      cssVariable,
      weights: [300],
      styles: ["normal"],
      fallbacks: [],
      options: { experimental: { glyphs } },
    })),
  ],
  image: {
    // One step below the default. Converting a photo takes a sixth of the time, with files of the
    // same size and no visible difference.
    service: sharpImageService({ avif: { effort: 3 } }),
  },
  integrations: [
    sitemap({
      // Parts of pages, see src/pages/selections/.
      filter: (page) => !page.includes("/selections/"),
      i18n: { defaultLocale: "en", locales: { en: "en", "zh-tw": "zh-TW" } },
    }),
  ],
  redirects: Object.fromEntries(
    Object.entries(movedCategories).flatMap(([from, to]) =>
      ["", "/zh-tw"].map((language) => [
        `${language}/portfolio/${from}`,
        `${base.replace(/\/$/, "")}${language}/portfolio/${to}/`,
      ])
    )
  ),
});
