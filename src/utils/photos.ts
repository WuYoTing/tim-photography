import { getCollection, type CollectionEntry } from "astro:content";
import { categories, getCategory, type Category } from "../config/categories";
import { pickLocalized, type Locale } from "../i18n/utils";

export type Show = CollectionEntry<"shows">["data"] & { slug: string };
export type Photo = Omit<CollectionEntry<"photos">["data"], "category"> & {
  category: Category;
  show?: Show;
};

/** Every show, the latest first. */
export async function getShows(): Promise<Show[]> {
  const shows = (await getCollection("shows")).map(({ id, data }) => ({ ...data, slug: id }));
  return shows.sort(
    (a, b) => b.date.getTime() - a.date.getTime() || a.slug.localeCompare(b.slug, "en")
  );
}

function toPhoto({ data, filePath }: CollectionEntry<"photos">, shows: Map<string, Show>): Photo {
  const expectedPath = `src/content/photos/${data.category}/${data.slug}.md`;
  if (filePath !== expectedPath) {
    throw new Error(`${filePath}: its category and slug say it should be ${expectedPath}.`);
  }
  // The schema only lets known categories through.
  return { ...data, category: getCategory(data.category)!, show: shows.get(data.slug) };
}

/** Which show each photo belongs to. */
async function getShowsByPhoto(): Promise<Map<string, Show>> {
  const byPhoto = new Map<string, Show>();
  for (const show of await getShows()) {
    for (const slug of show.photos) {
      const other = byPhoto.get(slug);
      if (other) {
        throw new Error(`src/content/shows/: "${slug}" is in ${other.slug} and in ${show.slug}.`);
      }
      byPhoto.set(slug, show);
    }
  }
  return byPhoto;
}

/**
 * Every photo, or only those of one category, in display order.
 *
 * Astro returns collection entries in no particular order and every category numbers its photos
 * from 1, so ties are settled by category and then by slug. Without that, the order can change
 * from one build to the next.
 */
export async function getPhotos(categorySlug?: string): Promise<Photo[]> {
  const shows = await getShowsByPhoto();
  const photos = (await getCollection("photos"))
    .map((entry) => toPhoto(entry, shows))
    .sort(
      (a, b) =>
        a.order - b.order ||
        categories.indexOf(a.category) - categories.indexOf(b.category) ||
        a.slug.localeCompare(b.slug, "en")
    );

  const seen = new Set<string>();
  for (const { slug } of photos) {
    // The slug is the photo's page URL, so it has to be unique across categories.
    if (seen.has(slug)) throw new Error(`Two photos both have the slug "${slug}". Rename one.`);
    seen.add(slug);
  }

  return categorySlug ? photos.filter((photo) => photo.category.slug === categorySlug) : photos;
}

/** The photos that visitors can come across in the portfolio and on the home page. */
export async function getPortfolioPhotos(categorySlug?: string): Promise<Photo[]> {
  return (await getPhotos(categorySlug)).filter((photo) => photo.portfolio);
}

/** Looks up a photo that a show or a config file refers to by name. */
export function findPhoto(photos: Photo[], slug: string): Photo {
  const photo = photos.find((item) => item.slug === slug);
  if (!photo) {
    throw new Error(`src/config/ or src/content/shows/ names the photo "${slug}", which does not exist.`);
  }
  return photo;
}

export function getPhotoPath(photo: Photo): string {
  return `/photo/${photo.slug}`;
}

/** The photos of one show, in the order of its page. */
export async function getShowPhotos(show: Show): Promise<Photo[]> {
  const photos = await getPhotos();
  return show.photos.map((slug) => findPhoto(photos, slug));
}

/** A show with a single photo has no page: that would only repeat the page of the photo. */
export function hasShowPage(show: Show): boolean {
  return show.photos.length > 1;
}

export function getShowPath(show: Show): string {
  return `/shows/${show.slug}`;
}

/** Joins texts the way captions do: with commas in English, with dots in Chinese. */
export function joinTexts(texts: string[], locale: Locale): string {
  return texts.join(locale === "zh-tw" ? "・" : ", ");
}

/** The band and the venue. */
export function getShowLabel(show: Show, locale: Locale): string {
  return joinTexts([pickLocalized(show.name, locale), pickLocalized(show.venue, locale)], locale);
}

/** The line below a photo: the band, the venue and the year, or the caption of its own. */
export function getCaption({ caption, show }: Photo, locale: Locale): string | undefined {
  if (caption) return pickLocalized(caption, locale);
  return show && joinTexts([getShowLabel(show, locale), String(show.date.getUTCFullYear())], locale);
}
