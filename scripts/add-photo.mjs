// Adds a photo to the portfolio:
//
//   npm run photo -- "D:\exports\DSC01234.jpg" live/brushes-on-snare
//
// This repo is public, so full-size originals must never be committed. The script writes a
// web-size copy without the camera metadata (GPS included), stamps the copyright on it, and
// creates the caption file if there isn't one yet.
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const imagesDir = fileURLToPath(new URL("../src/assets/photos/", import.meta.url));
const captionsDir = fileURLToPath(new URL("../src/content/photos/", import.meta.url));
const MAX_EDGE = 2560;

/** Writes the web-size copy of `source` to src/assets/photos/<category>/<slug>.jpg. */
async function importPhoto(source, category, slug) {
  const output = path.join(imagesDir, category, `${slug}.jpg`);
  await mkdir(path.dirname(output), { recursive: true });
  // Going through raw pixels leaves nothing of the original file behind. sharp would otherwise
  // keep the embedded thumbnail, which can show the photo as it was before cropping.
  const { data, info } = await sharp(source)
    .autoOrient()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  await sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
    .withExif({ IFD0: { Artist: "Tim", Copyright: "Copyright Tim. All rights reserved." } })
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(output);
  return output;
}

function captionTemplate(category, slug) {
  return `---
title:
  en: "TODO"
  zh-TW: "TODO"
slug: "${slug}"
category: "${category}"
image: "../../../assets/photos/${category}/${slug}.jpg"
alt:
  en: "TODO: describe what is in the photo"
  zh-TW: "TODO: 描述照片裡有什麼"
caption:
  en: "TODO: venue or place, year"
  zh-TW: "TODO: 場地或地點・年份"
order: 999
---
`;
}

async function main() {
  const [source, target = ""] = process.argv.slice(2);
  const [, category, slug] = /^([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(target) ?? [];
  if (!source || !slug) {
    console.error('Usage: npm run photo -- "<path to image>" <category>/<short-english-name>');
    process.exit(1);
  }

  const image = await importPhoto(source, category, slug);
  const caption = path.join(captionsDir, category, `${slug}.md`);
  const captionExists = await access(caption).then(
    () => true,
    () => false
  );
  if (!captionExists) {
    await mkdir(path.dirname(caption), { recursive: true });
    await writeFile(caption, captionTemplate(category, slug));
  }

  console.log(`Photo:   ${path.relative(process.cwd(), image)}`);
  console.log(
    captionExists
      ? "Caption: kept the existing file"
      : `Caption: fill in the TODOs in ${path.relative(process.cwd(), caption)}`
  );
}

await main();
