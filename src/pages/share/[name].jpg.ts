import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { PROFILE_SHARE_IMAGE, SHARE_IMAGE_SIZE } from "../../utils/images";
import { getPhotos } from "../../utils/photos";

/*
 * The preview shown when a page is shared on LINE, Facebook and so on. Those are always wide, so
 * landscape photos fill the frame and portrait ones are shown whole, on a blurred copy of
 * themselves. Cropping portrait photos instead would cut off faces.
 */
const { width, height } = SHARE_IMAGE_SIZE;

export const getStaticPaths = (async () => {
  const photos = await getPhotos();
  return [
    { params: { name: PROFILE_SHARE_IMAGE }, props: { file: "src/assets/profile.jpg" } },
    ...photos.map(({ slug, category }) => ({
      params: { name: slug },
      props: { file: `src/assets/photos/${category.slug}/${slug}.jpg` },
    })),
  ];
}) satisfies GetStaticPaths;

async function fillFrame(file: string) {
  return sharp(file).resize({ width, height, fit: "cover" });
}

async function placeOnBlur(file: string) {
  // Blurring a tiny copy and enlarging it looks the same as blurring the full size, only faster.
  const blur = await sharp(file)
    .resize({ width: width / 10, height: height / 10, fit: "cover" })
    .blur(5)
    .modulate({ brightness: 0.45 })
    .toBuffer();
  const photo = await sharp(file).resize({ height }).toBuffer();
  return sharp(blur)
    .resize({ width, height, kernel: "cubic" })
    .composite([{ input: photo }]);
}

export const GET: APIRoute<{ file: string }> = async ({ props: { file } }) => {
  const size = await sharp(file).metadata();
  const image = await (size.width > size.height ? fillFrame(file) : placeOnBlur(file));
  const data = await image.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(data), { headers: { "Content-Type": "image/jpeg" } });
};
