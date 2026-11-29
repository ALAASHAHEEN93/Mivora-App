/**
 * Free help lines and official portals shown on the Help page (/hilfe). Real public services,
 * listed so parents find support Mivora does not offer. Mivora is not connected to them.
 * Check every number and link again before launch (last checked: 2026-11-29).
 */
export const EMERGENCY_NUMBERS = [
  { key: "emergency", number: "112" },
  { key: "police", number: "110" },
  { key: "doctorOnCall", number: "116 117" },
  { key: "poison", number: "0228 19240" },
] as const;

export const TALK_NUMBERS = [
  { key: "kidsLine", number: "116 111" },
  { key: "parentsLine", number: "0800 111 0 550" },
  { key: "violenceLine", number: "116 016" },
] as const;

export const PORTALS = [
  { key: "familienportal", url: "https://familienportal.nrw/" },
  { key: "fruehehilfen", url: "https://www.fruehehilfen-online.nrw.de/" },
] as const;

/** "0800 111 0 550" → "tel:08001110550" */
export const telHref = (n: string) => `tel:${n.replace(/\s+/g, "")}`;
