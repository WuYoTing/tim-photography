// What the commands in this folder share: they all put photos into the library in the same way.
import { access, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const imagesDir = fileURLToPath(new URL("../src/assets/photos/", import.meta.url));
const captionsDir = fileURLToPath(new URL("../src/content/photos/", import.meta.url));
const showsDir = fileURLToPath(new URL("../src/content/shows/", import.meta.url));
const MAX_EDGE = 2560;

export const exists = (file) =>
  access(file).then(
    () => true,
    () => false
  );

const quote = (text) => JSON.stringify(text);
const localized = (key, { en, "zh-TW": zh }) =>
  `${key}:\n  en: ${quote(en)}\n  zh-TW: ${quote(zh)}\n`;

/** Turns a name into the form that addresses and file names have: "Netflix & Trio" → "netflix-and-trio". */
export function toSlug(name) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’‘]/g, "")
    .replaceAll("&", " and ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** The slugs of every photo in the library. They have to be unique across the categories. */
export async function getPhotoSlugs() {
  const files = await readdir(captionsDir, { recursive: true });
  return new Set(files.filter((file) => file.endsWith(".md")).map((file) => path.parse(file).name));
}

/**
 * Writes the web-size copy of a photo to src/assets/photos/<category>/<slug>.jpg.
 *
 * This repo is public, so full-size originals must never be committed. The copy has no camera
 * metadata (GPS included), only the copyright.
 */
export async function importPhoto(source, category, slug) {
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

const TODO = {
  title: { en: "TODO", "zh-TW": "TODO" },
  alt: { en: "TODO: describe what is in the photo", "zh-TW": "TODO: 描述照片裡有什麼" },
};

/**
 * Creates the file with the texts of a photo. Texts that are missing are marked as TODO, and the
 * site refuses to build until someone has written them.
 *
 * @returns The path of the file, and whether it was already there. An existing file is never changed.
 */
export async function writeCaption(category, slug, { title, alt, caption, portfolio = true } = {}) {
  const file = path.join(captionsDir, category, `${slug}.md`);
  if (await exists(file)) return { file, isNew: false };

  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(
    file,
    [
      "---\n",
      localized("title", title ?? TODO.title),
      `slug: ${quote(slug)}\n`,
      `category: ${quote(category)}\n`,
      `image: ${quote(`../../../assets/photos/${category}/${slug}.jpg`)}\n`,
      localized("alt", alt ?? TODO.alt),
      caption ? localized("caption", caption) : "",
      portfolio ? "" : "portfolio: false\n",
      "order: 999\n",
      "---\n",
    ].join("")
  );
  return { file, isNew: true };
}

/**
 * Adds photos to the end of a show, and creates the show if it is not there yet.
 *
 * @param show Its slug, name, venue and date. The last three are only used for a new show.
 */
export async function addToShow({ slug, name, venue, date }, photoSlugs) {
  const file = path.join(showsDir, `${slug}.md`);
  const isNew = !(await exists(file));
  if (isNew) {
    await mkdir(showsDir, { recursive: true });
    const head = localized("name", name) + localized("venue", venue) + `date: ${date}\n`;
    await writeFile(file, `---\n${head}photos:\n---\n`);
  }

  const text = (await readFile(file, "utf8")).replaceAll("\r\n", "\n");
  const present = new Set([...text.matchAll(/^ {2}- "?([a-z0-9-]+)"?$/gm)].map(([, item]) => item));
  const added = photoSlugs.filter((item) => !present.has(item));
  const end = text.lastIndexOf("---");
  await writeFile(file, text.slice(0, end) + added.map((item) => `  - ${item}\n`).join("") + text.slice(end));
  return { file, isNew, added };
}
