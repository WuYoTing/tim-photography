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
  /** The page for clients to pass on, on a phone or as one sheet of paper. */
  oneSheet: {
    /** Always these, in this order. Two rows on paper, so two wide ones and four others fit best. */
    photos: [
      "two-tenors",
      "reading-the-chart",
      "three-valves",
      "arms-up-golden-light",
      "all-in",
      "light-across-the-bars",
    ],
    /** Shown there when it is filled in. Anyone can read it, and so can programs that send spam. */
    email: "hakosaki314@gmail.com",
  },
  social: {
    instagram: "https://www.instagram.com/hakosaki.stage/",
    linkedin: "https://www.linkedin.com/in/youtingwu/",
  },
  contactFormEndpoint: "https://formspree.io/f/xvkozdel",
};
