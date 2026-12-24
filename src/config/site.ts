/** Photos are referred to by slug, the file name of their caption in src/content/photos/. */
export const siteConfig = {
  name: "Tim",
  /** Shown above every page and after every page title. */
  brand: "Tim Photography",
  home: {
    /**
     * The photo at the top, behind the title. It is trimmed to a tall shape on phones and to a wide
     * one on larger screens; the two focus points say which part stays in view. `ink` is the colour
     * of the text on it: "dark" for a pale photo, "light" for a dark one.
     */
    hero: {
      photo: "beams",
      phoneFocus: "50% 0%",
      wideFocus: "50% 27%",
      ink: "dark" as "dark" | "light",
    },
    portrait: { photo: "voice-in-the-mist", focus: "50% 40%" },
  },
  /**
   * Every visit shows a random part of the photos, and this is how large a part. Small categories
   * always show at least `minimumPerCategory` photos. There are 1 / `share` times `rounds` different
   * selections; see src/utils/selections.ts.
   */
  selections: { share: 1 / 10, minimumPerCategory: 6, rounds: 4 },
  /** The dark photo at the end of every page. */
  footerPhoto: "empty-stage",
  /** Previews for shared links to pages without a photo of their own. */
  sharePhotos: { portfolio: "two-tenors", contact: "reading-the-chart" },
  social: {
    instagram: "https://www.instagram.com/hakosaki.stage/",
    linkedin: "https://www.linkedin.com/in/youtingwu/",
  },
  contactFormEndpoint: "https://formspree.io/f/xvkozdel",
  /** Places Tim has photographed at, listed on the About page. */
  venues: [
    { en: "Blue Note Taipei", "zh-TW": "Blue Note Taipei" },
    { en: "Sappho Live Jazz", "zh-TW": "Sappho Live Jazz" },
    { en: "Vinyl Decision", "zh-TW": "Vinyl Decision" },
    { en: "Riff Bar", "zh-TW": "Riff Bar" },
    { en: "Marsalis Bar", "zh-TW": "Marsalis Bar" },
    { en: "Taipei Social Club", "zh-TW": "Taipei Social Club" },
    { en: "Legacy Taipei", "zh-TW": "Legacy Taipei" },
    { en: "Revolver", "zh-TW": "Revolver" },
    { en: "Taipei Music Center", "zh-TW": "臺北流行音樂中心" },
    { en: "Taipei Jazz Festival", "zh-TW": "臺北爵士音樂節" },
  ],
};
