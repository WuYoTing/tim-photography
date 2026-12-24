import { getCollection, type CollectionEntry } from "astro:content";
import { categories, getCategory, type Category } from "../config/categories";

export type Photo = Omit<CollectionEntry<"photos">["data"], "category"> & { category: Category };

function toPhoto({ data, filePath }: CollectionEntry<"photos">): Photo {
  const expectedPath = `src/content/photos/${data.category}/${data.slug}.md`;
  if (filePath !== expectedPath) {
    throw new Error(`${filePath}: its category and slug say it should be ${expectedPath}.`);
  }
  // The schema only lets known categories through.
  return { ...data, category: getCategory(data.category)! };
}

/**
 * Every photo, or only those of one category, in display order.
 *
 * Astro returns collection entries in no particular order and every category numbers its photos
 * from 1, so ties are settled by category and then by slug. Without that, the order can change
 * from one build to the next.
 */
export async function getPhotos(categorySlug?: string): Promise<Photo[]> {
  const photos = (await getCollection("photos")).map(toPhoto).sort(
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

/** Looks up a photo that a config file refers to by name. */
export function findPhoto(photos: Photo[], slug: string): Photo {
  const photo = photos.find((item) => item.slug === slug);
  if (!photo) throw new Error(`src/config/ refers to the photo "${slug}", which does not exist.`);
  return photo;
}

export function getPhotoPath(photo: Photo): string {
  return `/photo/${photo.slug}`;
}
