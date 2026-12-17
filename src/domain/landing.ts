import { HOLIDAY_IDS, SCHOOL_BREAK_IDS, occasionsForYear, NRW_SCHOOL_BREAKS, type Occasion, type OccasionId } from "./occasions";

/**
 * Landing pages (F-LAND-01): one page per Köln Stadtteil and per holiday / school break.
 * URL slugs are plain ASCII ("Mülheim" → "muelheim") so links survive copy and paste.
 */
export function districtSlug(district: string): string {
  return district
    .toLocaleLowerCase("de")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** The district whose slug matches, or null. */
export function districtFromSlug(slug: string, districts: readonly string[]): string | null {
  return districts.find((d) => districtSlug(d) === slug) ?? null;
}

/** German URL slugs, like the rest of the app's paths (/entdecken, /ferienplaner …). */
export const OCCASION_SLUGS: Record<OccasionId, string> = {
  carnival: "karneval",
  easter: "ostern",
  halloween: "halloween",
  stMartin: "sankt-martin",
  nikolaus: "nikolaus",
  christmas: "weihnachten",
  easterBreak: "osterferien",
  summerBreak: "sommerferien",
  autumnBreak: "herbstferien",
  christmasBreak: "weihnachtsferien",
};

export const OCCASION_IDS: readonly OccasionId[] = [...SCHOOL_BREAK_IDS, ...HOLIDAY_IDS];

export function occasionFromSlug(slug: string): OccasionId | null {
  return OCCASION_IDS.find((id) => OCCASION_SLUGS[id] === slug) ?? null;
}

/**
 * The running or next occurrence of an occasion on `today` (Berlin "YYYY-MM-DD"):
 * the first one that has not ended yet. Null when we have no dates (school breaks
 * beyond the official Ferienordnung).
 */
export function nextOccasion(id: OccasionId, today: string, breaks = NRW_SCHOOL_BREAKS): Occasion | null {
  const year = Number(today.slice(0, 4));
  const all = [...occasionsForYear(year - 1, breaks), ...occasionsForYear(year, breaks), ...occasionsForYear(year + 1, breaks)];
  return all.filter((o) => o.id === id && o.to >= today).sort((a, b) => a.from.localeCompare(b.from))[0] ?? null;
}

/** Every occasion with known dates, running or upcoming, soonest first. */
export function upcomingOccasions(today: string, breaks = NRW_SCHOOL_BREAKS): Occasion[] {
  return OCCASION_IDS.map((id) => nextOccasion(id, today, breaks))
    .filter((o): o is Occasion => o !== null)
    .sort((a, b) => a.from.localeCompare(b.from));
}
