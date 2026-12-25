// Adds a photo to the portfolio:
//
//   npm run photo -- "D:\exports\DSC01234.jpg" live/brushes-on-snare
//
// It writes a web-size copy without the camera metadata, and creates the caption file if there isn't
// one yet. For several photos of one show, see add-show.mjs.
import path from "node:path";
import { importPhoto, writeCaption } from "./library.mjs";

const [source, target = ""] = process.argv.slice(2);
const [, category, slug] = /^([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(target) ?? [];
if (!source || !slug) {
  console.error('Usage: npm run photo -- "<path to image>" <category>/<short-english-name>');
  process.exit(1);
}

const image = await importPhoto(source, category, slug);
const { file, isNew } = await writeCaption(category, slug, {
  caption: { en: "TODO: venue or place, year", "zh-TW": "TODO: 場地或地點・年份" },
});

console.log(`Photo:   ${path.relative(process.cwd(), image)}`);
console.log(
  isNew
    ? `Caption: fill in the TODOs in ${path.relative(process.cwd(), file)}`
    : "Caption: kept the existing file"
);
