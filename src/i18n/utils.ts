import en from "./en.json";
import zhTw from "./zh-tw.json";

export const locales = ["en", "zh-tw"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** The value for `lang` and `hreflang` attributes. */
export const languageTags: Record<Locale, string> = { en: "en", "zh-tw": "zh-TW" };

/** The language the switch in the header leads to. */
export function getOtherLocale(locale: Locale): Locale {
  return locale === "en" ? "zh-tw" : "en";
}

type Dictionary = typeof en;
type KeysOf<T, Prefix extends string = ""> = {
  [Key in keyof T & string]: T[Key] extends string
    ? `${Prefix}${Key}`
    : KeysOf<T[Key], `${Prefix}${Key}.`>;
}[keyof T & string];

/** Every key in en.json, such as "nav.home". A typo or a missing translation fails `npm run check`. */
export type TranslationKey = KeysOf<Dictionary>;

const dictionaries: Record<Locale, Dictionary> = { en, "zh-tw": zhTw };

export function useTranslations(locale: Locale) {
  return function t(key: TranslationKey, vars: Record<string, string | number> = {}): string {
    let text = key
      .split(".")
      .reduce<unknown>(
        (value, part) => (value as Record<string, unknown>)[part],
        dictionaries[locale]
      ) as string;
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
    return text;
  };
}

/**
 * Turns a path such as "/portfolio" into the URL for one language, including the site's base path.
 * It always ends in a slash: GitHub Pages redirects URLs without one, which costs a round trip and
 * makes canonical links point at a redirect.
 */
export function getLocalizedPath(path: string, locale: Locale): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const prefix = locale === defaultLocale ? "" : `/${locale}`;
  return `${base}${prefix}${path.replace(/\/$/, "")}/`;
}

/** The same path as a full https:// URL, for search engines and share previews. */
export function getAbsoluteUrl(path: string): string {
  return new URL(path, import.meta.env.SITE).href;
}

/** For example "3 September 2026" or "2026.9.3". */
export function formatDate(date: Date, locale: Locale): string {
  if (locale === "zh-tw") {
    return [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()].join(".");
  }
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(date);
}

/** Picks the text for the current language out of a { en, "zh-TW" } pair. */
export function pickLocalized(value: { en: string; "zh-TW": string }, locale: Locale): string {
  return locale === "zh-tw" ? value["zh-TW"] : value.en;
}
