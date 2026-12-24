import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";

/** The longest side of any published photo. Sharp on a full screen, too small for a good print. */
export const MAX_PUBLISHED_EDGE = 2048;

export interface LargeImage {
  avif: string;
  fallback: string;
  width: number;
  height: number;
}

/** The full-screen version of a photo, shared by the lightbox and the photo page. */
export async function getLargeImage(image: ImageMetadata): Promise<LargeImage> {
  const scale = Math.min(1, MAX_PUBLISHED_EDGE / Math.max(image.width, image.height));
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);

  const [avif, jpg] = await Promise.all([
    getImage({
      src: image,
      width,
      format: "avif",
      quality: 72,
      widths: [Math.round(width / 2), Math.round(width * 0.75), width],
    }),
    // Only browsers without AVIF support load this one.
    getImage({ src: image, width: Math.round(width * 0.75), format: "jpg", quality: 84 }),
  ]);

  return { avif: avif.srcSet.attribute, fallback: jpg.src, width, height };
}

/** Tells the browser how wide a photo is when it has to fit inside the screen. */
export function fitScreenSizes({ width, height }: LargeImage): string {
  return `min(100vw, ${Math.round((width / height) * 100)}vh)`;
}

/** The size LINE, Facebook and others expect. The images are made in src/pages/share/. */
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

/** The share image of the About page. Every other share image is named after its photo. */
export const PROFILE_SHARE_IMAGE = "profile";
