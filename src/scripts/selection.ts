/*
 * Puts the visitor's selection of photos on the page. SelectionLoader.astro has already chosen it
 * and started the download; the photos arrive as a complete gallery, made by PhotoGrid.astro.
 *
 * - An element with data-gallery gets that gallery, or only the part of one category.
 * - Elements with data-slot get one photo each. Featured photos are at the front of every selection,
 *   so those are the most likely to be seen on the home page.
 */
declare global {
  interface Window {
    selectedPhotos?: Promise<string>;
  }
}

type Shape = "wide" | "tall" | "tile";

const ratioOf = (link: HTMLElement) => Number(link.dataset.width) / Number(link.dataset.height);
/** Not `link.pathname`: that is empty as long as a link is not on the page. */
const addressOf = (link: HTMLElement) => link.getAttribute("href") ?? "";

/** Loose prints that are any narrower would reach down to the next one, so they are trimmed. */
const NARROWEST_PRINT = 0.66;

/** Which photos suit a slot, from the best to the last resort. */
const shapes: Record<Shape, ((ratio: number) => boolean)[]> = {
  wide: [(ratio) => ratio > 1.1],
  tall: [(ratio) => ratio >= NARROWEST_PRINT - 0.02 && ratio <= 1.1, (ratio) => ratio <= 1.1],
  tile: [(ratio) => ratio < NARROWEST_PRINT, (ratio) => ratio <= 1.1, () => true],
};

function toElement(html: string): HTMLElement | null {
  const template = document.createElement("template");
  template.innerHTML = html;
  return template.content.querySelector("ul");
}

function fillGallery(holder: HTMLElement, gallery: HTMLElement) {
  const { gallery: category } = holder.dataset;
  for (const item of gallery.querySelectorAll<HTMLElement>("li")) {
    if (category && item.dataset.category !== category) item.remove();
  }
  // The photos at the top are visible straight away, so they should not wait for the layout.
  [...gallery.querySelectorAll("img")].slice(0, 2).forEach((image, index) => {
    image.loading = "eager";
    if (index === 0) image.fetchPriority = "high";
    for (const element of [image, ...image.parentElement!.querySelectorAll("source")]) {
      element.sizes = element.sizes.replace("auto, ", "");
    }
  });
  holder.replaceChildren(gallery);
}

/** Different on every page, but the same each time a visitor returns to that page. */
function arrangeForPage(links: HTMLAnchorElement[]) {
  const rank = (link: HTMLAnchorElement) => {
    let hash = 7;
    for (const character of location.pathname + addressOf(link)) {
      hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0;
    }
    return Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d) >>> 0;
  };
  return [...links].sort((a, b) => rank(a) - rank(b));
}

function fillSlots(slots: HTMLElement[], gallery: HTMLElement) {
  const shown = new Set(
    [...document.querySelectorAll<HTMLAnchorElement>("a[data-photo]")].map(addressOf)
  );
  const isTile = (slot: HTMLElement) => slot.dataset.slot === "tile";
  const selection = [...gallery.querySelectorAll<HTMLAnchorElement>("a[data-photo]")];
  const links = (slots.some(isTile) ? selection : arrangeForPage(selection)).filter(
    (link) => !shown.has(addressOf(link))
  );

  // Loose prints choose first, because they need a certain shape. Tiles are trimmed in any case.
  for (const slot of [...slots].sort((a, b) => Number(isTile(a)) - Number(isTile(b)))) {
    let index = -1;
    for (const suits of shapes[slot.dataset.slot as Shape]) {
      index = links.findIndex((link) => suits(ratioOf(link)));
      if (index !== -1) break;
    }
    if (index === -1) continue;

    const [link] = links.splice(index, 1);
    link.querySelector(".photo-title")?.remove();
    for (const element of link.querySelectorAll<HTMLImageElement | HTMLSourceElement>("img, source")) {
      element.sizes = `auto, ${slot.dataset.sizes}`;
    }
    slot.style.setProperty("--ratio", String(Math.max(NARROWEST_PRINT, ratioOf(link))));
    slot.prepend(link);
  }
}

/** The photos for visitors without JavaScript, which are part of the page itself. */
function getFallback(): string {
  return document.querySelector("noscript[data-fallback]")?.textContent ?? "";
}

const holder = document.querySelector<HTMLElement>("[data-gallery]");
const slots = [...document.querySelectorAll<HTMLElement>("[data-slot]")];

if (window.selectedPhotos && (holder || slots.length > 0)) {
  const gallery = toElement(await window.selectedPhotos.catch(getFallback));
  if (gallery && holder) fillGallery(holder, gallery);
  if (gallery && slots.length > 0) fillSlots(slots, gallery);
}

export {};
