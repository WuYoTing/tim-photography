import { categories } from "../config/categories";
import { siteConfig } from "../config/site";
import { getPortfolioPhotos, type Photo } from "./photos";

/*
 * Visitors never see the whole library. When the site is built, it is dealt out like a pack of
 * cards: every selection holds the same share of each category. SelectionLoader.astro gives each
 * visitor one of them at random.
 */

/** Always gives the same numbers for the same seed, so every page of a build deals alike. */
function createRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
}

function shuffle<Item>(items: Item[], random: () => number): Item[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const other = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[other]] = [shuffled[other], shuffled[i]];
  }
  return shuffled;
}

function deal(photos: Photo[], round: number): Photo[][] {
  const { share, minimumPerCategory } = siteConfig.selections;
  const random = createRandom(round);
  const stacks = categories.map((category) =>
    shuffle(
      photos.filter((photo) => photo.category === category),
      random
    )
  );

  return Array.from({ length: Math.round(1 / share) }, (_, index) => {
    const selection = stacks.flatMap((stack) => {
      const wanted = Math.max(minimumPerCategory, Math.round(stack.length * share));
      const size = Math.min(stack.length, wanted);
      // Starts again from the top when a small category runs out.
      return Array.from({ length: size }, (_, i) => stack[(index * size + i) % stack.length]);
    });
    // Featured photos come first, because the home page takes its photos from the start.
    return shuffle(selection, random).sort((a, b) => Number(b.featured) - Number(a.featured));
  });
}

/** Every selection a visitor can get. Within one round, no photo of a large category repeats. */
export async function getSelections(): Promise<Photo[][]> {
  const photos = await getPortfolioPhotos();
  return Array.from({ length: siteConfig.selections.rounds }, (_, round) =>
    deal(photos, round + 1)
  ).flat();
}
