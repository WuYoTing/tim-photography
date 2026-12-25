export interface Venue {
  en: string;
  "zh-TW": string;
  /** Other ways in which the folders with photos write it. */
  folders?: string[];
  /** Shown in the list of places Tim has photographed at. */
  isListed?: boolean;
}

/**
 * Every venue and festival, and how the site writes it in both languages. `npm run show` looks the
 * names up here, so that a show is always written the same way whatever its folder is called.
 */
export const venues: Venue[] = [
  { en: "Blue Note Taipei", "zh-TW": "Blue Note Taipei", isListed: true },
  { en: "Sappho Live Jazz", "zh-TW": "Sappho Live Jazz", isListed: true },
  { en: "Vinyl Decision", "zh-TW": "Vinyl Decision", folders: ["Vnyl decision"], isListed: true },
  { en: "Riff Bar", "zh-TW": "Riff Bar", isListed: true },
  { en: "Marsalis Bar", "zh-TW": "Marsalis Bar", isListed: true },
  { en: "Taipei Social Club", "zh-TW": "Taipei Social Club", isListed: true },
  {
    en: "Legacy Taipei",
    "zh-TW": "Legacy Taipei",
    folders: ["Legacy Taipei 音樂展演空間"],
    isListed: true,
  },
  { en: "Revolver", "zh-TW": "Revolver", isListed: true },
  { en: "Taipei Music Center", "zh-TW": "臺北流行音樂中心", isListed: true },
  { en: "Taipei Jazz Festival", "zh-TW": "臺北爵士音樂節", isListed: true },
  {
    en: "Taipei Music Center, Outdoor Plaza",
    "zh-TW": "臺北流行音樂中心戶外廣場",
    folders: ["Taipei Music Center Outdoor Plaza"],
  },
  { en: "Our Music Stage", "zh-TW": "Our Music Stage", folders: ["Our Music Stage 北流"] },
  { en: "80 Jazz Lounge Bar", "zh-TW": "80 JAZZ Lounge bar" },
  { en: "HeHe Ensemble", "zh-TW": "禾禾文化空間", folders: ["HeHe Ensemble"] },
  { en: "MuYeh Tea Room", "zh-TW": "MuYeh Tea Room" },
  { en: "Continue Music Studio", "zh-TW": "Continue Music Studio" },
  { en: "Jazz Spot Swing", "zh-TW": "Jazz Spot Swing" },
  { en: "Bad Mama Taipei", "zh-TW": "Bad Mama Taipei" },
  { en: "Jhouse Coffee Bar & Jazz", "zh-TW": "Jhouse Coffee Bar & Jazz" },
  { en: "Art Reading Cafe", "zh-TW": "青田藝集 Art Reading Cafe", folders: ["青田藝集Art Reading Cafe"] },
  { en: "Rhythmscape", "zh-TW": "享象 Rhythmscape", folders: ["享象Rhythmscape"] },
  { en: "Sounds Good", "zh-TW": "聲色 Sounds Good" },
  { en: "KHS Yanping Music Center", "zh-TW": "KHS Yanping Music Center" },
  { en: "The Red House", "zh-TW": "西門紅樓", folders: ["西門紅樓展演館"] },
  { en: "Guandu Wharf", "zh-TW": "關渡碼頭" },
  { en: "MAJI Square", "zh-TW": "MAJI 集食行樂", folders: ["MAJI MAJI"] },
];

/** The places on the About page and the one-sheet. */
export const listedVenues = venues.filter((venue) => venue.isListed);

/** Finds a venue by any of its names, whatever the size of the letters. */
export function findVenue(name: string): Venue | undefined {
  const wanted = name.trim().toLowerCase();
  return venues.find((venue) =>
    [venue.en, venue["zh-TW"], ...(venue.folders ?? [])].some((item) => item.toLowerCase() === wanted)
  );
}
