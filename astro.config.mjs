import sitemap from "@astrojs/sitemap";
import { defineConfig, sharpImageService } from "astro/config";

// For a custom domain, change `site` and set `base` to "/". Nothing else needs to change.
const site = "https://wuyoting.github.io";
const base = "/tim-photography";

/** Categories that were removed, so that old links keep working. */
const movedCategories = { portrait: "live", art: "travel" };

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
  image: {
    // One step below the default. Converting a photo takes a sixth of the time, with files of the
    // same size and no visible difference.
    service: sharpImageService({ avif: { effort: 3 } }),
  },
  integrations: [
    sitemap({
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
