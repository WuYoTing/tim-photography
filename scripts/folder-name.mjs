// Reads what the name of a folder says about a show: "20261206 - Our Music Stage - Netflix & Trio".
import path from "node:path";
import { findVenue } from "../src/config/venues.ts";

/** Bands like letters that only look like Latin ones, such as 𝐌𝐖𝐐. Nobody can search for those. */
function toPlainLetters(text) {
  return text
    .replace(/[\u{1d400}-\u{1d7ff}\uff10-\uff19\uff21-\uff3a\uff41-\uff5a＆]/gu, (character) =>
      character.normalize("NFKC")
    )
    .replace(/\s+/g, " ")
    .trim();
}

/** "FUNKY TUESDAY!" → "Funky Tuesday!". Short names such as MWQ stay as they are. */
function calmDown(name) {
  const isShouting = /\p{Lu}+ .*\p{Lu}{2}/u.test(name) && !/\p{Ll}|\p{Script=Han}/u.test(name);
  if (!isShouting) return name;
  return name.replace(/\p{Lu}+/gu, (word) => word[0] + word.slice(1).toLowerCase());
}

/** The part of a name that English readers can read: "煮過頭 OverCook" → "OverCook". */
function getEnglishName(name) {
  if (!/\p{Script=Han}/u.test(name)) return name;
  const parts = name.match(/[\p{Script=Latin}\d][^\p{Script=Han}「」《》〈〉]*/gu) ?? [];
  const longest = parts.sort((a, b) => b.length - a.length)[0] ?? "";
  const cleaned = longest.replace(/[\s.,&+×#-]+$/, "").replace(/(?:^|\s+)(?:feat|ft|with|w)$/i, "");
  // At least one real word. What is left of "莊軒偉(HK)w.謝佳青" is not a name.
  return /\p{L}{3}/u.test(cleaned) ? cleaned : undefined;
}

/**
 * @returns The date, and the name and the venue in both languages. `name.en` is missing when the
 * folder only has a Chinese name. `unused` is what stands between the venue and the band, for
 * example the name of a festival.
 */
export function readFolderName(folder) {
  const text = toPlainLetters(path.basename(folder));
  const [, year, month, day, rest] = /^(\d{4})(\d{2})(\d{2})\s*(?:- *)?(.+)$/.exec(text) ?? [];
  if (!rest) throw new Error(`This folder does not start with a date, such as 20261206: ${text}`);

  const parts = rest.split(/ +- +/).map((part) => part.trim());
  const name = calmDown(parts.at(-1));
  const venueName = parts.length > 1 ? parts[0] : "";
  const venue = findVenue(venueName);
  return {
    date: `${year}-${month}-${day}`,
    name: { en: getEnglishName(name), "zh-TW": name },
    venue: { en: venue?.en ?? venueName, "zh-TW": venue?.["zh-TW"] ?? venueName },
    isKnownVenue: Boolean(venue),
    unused: parts.slice(1, -1),
  };
}
