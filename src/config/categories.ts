export interface Category {
  /** Also the folder name for its photos and captions, and the last part of the page URL. */
  slug: string;
  label: { en: string; "zh-TW": string };
  /** Page title and search result title, so it names the subject and the city. */
  pageTitle: { en: string; "zh-TW": string };
  description: { en: string; "zh-TW": string };
  /** The slug of the photo on the home page's category card and in shared links. */
  cover: string;
}

export const categories: Category[] = [
  {
    slug: "live",
    label: { en: "Live Music", "zh-TW": "現場演出" },
    pageTitle: { en: "Live Music Photography in Taipei", "zh-TW": "台北現場演出攝影" },
    description: {
      en: "Jazz clubs, festivals and concert stages, mostly in Taipei, photographed from the edge of the stage.",
      "zh-TW": "爵士俱樂部、音樂節與演唱會，大多在台北，從舞台邊拍下的現場。",
    },
    cover: "record-shop-stage",
  },
  {
    slug: "motion",
    label: { en: "In Motion", "zh-TW": "流動" },
    pageTitle: { en: "In Motion: Slow Shutter Stage Photography", "zh-TW": "流動：慢速快門舞台攝影" },
    description: {
      en: "Slow shutter, open ears. What a performance looks like when the picture lasts as long as the phrase.",
      "zh-TW": "把快門放慢，讓一段樂句留在一張照片裡。",
    },
    cover: "piano-in-pink",
  },
  {
    slug: "details",
    label: { en: "Tools of the Trade", "zh-TW": "樂器與細節" },
    pageTitle: { en: "Tools of the Trade: Instruments and Details", "zh-TW": "樂器與細節攝影" },
    description: {
      en: "Mallets, valves, strings and shoes: the quiet things around the music.",
      "zh-TW": "琴槌、活塞、琴弦與鞋尖，音樂旁邊那些安靜的東西。",
    },
    cover: "trumpet-at-rest",
  },
  {
    slug: "travel",
    label: { en: "Travel", "zh-TW": "旅拍" },
    pageTitle: { en: "Travel Photography", "zh-TW": "旅行攝影" },
    description: {
      en: "Light, weather and passers-by in Japan, Spain and Taiwan.",
      "zh-TW": "在日本、西班牙與台灣，遇到的光線、天氣與路人。",
    },
    cover: "ferry-to-naoshima",
  },
];

export function getCategory(slug: string): Category | undefined {
  return categories.find((category) => category.slug === slug);
}
