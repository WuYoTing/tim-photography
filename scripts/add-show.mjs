// Adds photos of one show:
//
//   npm run show -- "H:\2026\20261206 - Our Music Stage - Netflix & Trio" DSC03020 DSC03158
//
// The folder already says the date, the venue and the band. They are written down once, in
// src/content/shows/, and every photo of the show gets its caption from there. What is left to do
// for each photo is a title and a description.
//
// Run it again with other photos to add them to the same show. A photo can get a name of its own,
// and another category than live: DSC03020=mallets-in-profile, DSC02548=details/painted-drums.
import { readdir } from "node:fs/promises";
import path from "node:path";
import { readFolderName } from "./folder-name.mjs";
import { addToShow, getPhotoSlugs, importPhoto, toSlug, writeCaption } from "./library.mjs";

function stop(message) {
  console.error(message);
  process.exit(1);
}

const [folder, ...wanted] = process.argv.slice(2);
if (!folder || wanted.length === 0) {
  stop('Usage: npm run show -- "<folder of the show>" <photo> [<photo>=<name> ...]');
}
const files = await readdir(folder, { recursive: true }).catch(() => stop(`No such folder: ${folder}`));

let show;
try {
  show = readFolderName(folder);
} catch (error) {
  stop(error.message);
}
const { date, name, venue } = show;
const shortName = toSlug(name.en ?? "") || toSlug(venue.en) || "show";
const taken = await getPhotoSlugs();

/** The next free name, such as netflix-and-trio-4. */
function getFreeSlug() {
  let number = 1;
  while (taken.has(`${shortName}-${number}`)) number++;
  return `${shortName}-${number}`;
}

// Everything is checked before the first file is written.
const photos = wanted.map((item) => {
  const match = /^([^=]+)(?:=(?:([a-z0-9-]+)\/)?([a-z0-9-]+))?$/.exec(item);
  if (!match) stop(`Cannot read this: ${item}`);
  const [, file, category = "live", slug = getFreeSlug()] = match;
  const found = files.filter(
    (item) => /\.jpe?g$/i.test(item) && [path.basename(item), path.parse(item).name].includes(file)
  );
  if (found.length === 0) stop(`There is no photo ${file} in ${folder}`);
  if (found.length > 1) stop(`There is more than one ${file}:\n  ${found.join("\n  ")}`);
  if (taken.has(slug)) stop(`There already is a photo called ${slug}. Choose another name.`);
  taken.add(slug);
  return { source: path.join(folder, found[0]), category, slug };
});

const captions = [];
for (const { source, category, slug } of photos) {
  await importPhoto(source, category, slug);
  captions.push((await writeCaption(category, slug)).file);
  console.log(`${path.basename(source)} -> ${category}/${slug}`);
}
const { file, isNew } = await addToShow(
  {
    slug: `${date}-${shortName}`,
    name: { en: name.en ?? "TODO: the English name", "zh-TW": name["zh-TW"] },
    venue: { en: venue.en || "TODO: the venue", "zh-TW": venue["zh-TW"] || "TODO: 場地" },
    date,
  },
  photos.map(({ slug }) => slug)
);

const relative = (name) => path.relative(process.cwd(), name);
console.log(`\n${isNew ? "New show" : "Added to"}: ${relative(file)}`);
if (isNew) {
  console.log(`  ${date}  ${name["zh-TW"]} (${name.en ?? "?"})  ${venue["zh-TW"] || "?"}`);
  if (!name.en) console.log("  Please add the English name of the band.");
  if (!show.isKnownVenue) console.log("  Please check the venue. src/config/venues.ts does not know it.");
  if (show.unused.length > 0) {
    console.log(`  Left out from the name of the folder: ${show.unused.join(" - ")}`);
  }
}
console.log(`\nWrite the titles and descriptions, where it says TODO:`);
for (const caption of captions) console.log(`  ${relative(caption)}`);
