export const CATEGORY_SLUGS = [
  "sports",
  "music",
  "dance",
  "arts",
  "stem",
  "theatre",
  "museum",
  "outdoors",
  "baby",
  "holidayCamp",
] as const;
export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export const ACCESSIBILITY_TAGS = ["wheelchair", "stroller", "sensoryFriendly", "signLanguage"] as const;
export type AccessibilityTag = (typeof ACCESSIBILITY_TAGS)[number];

/** Practical things at the venue that parents of small children ask about (provider-stated). */
export const AMENITY_TAGS = ["changingTable", "toilets", "pramParking", "parking"] as const;
export type AmenityTag = (typeof AMENITY_TAGS)[number];

/**
 * Köln discounts the provider says they accept: KölnPass (city discount card) and the
 * Teilhabe budget of "Bildung und Teilhabe" (BuT). Always shown as provider-stated.
 */
export const DISCOUNT_TAGS = ["koelnPass", "butTeilhabe"] as const;
export type DiscountTag = (typeof DISCOUNT_TAGS)[number];

/** "What to bring" (provider-stated), translated in every language instead of free text. */
export const BRING_TAGS = [
  "swimwear",
  "towel",
  "indoorShoes",
  "gripSocks",
  "sportsClothes",
  "messyClothes",
  "weatherClothes",
  "sunProtection",
  "drink",
  "snack",
  "helmet",
] as const;
export type BringTag = (typeof BRING_TAGS)[number];

/** Language codes for languages of instruction (ISO 639-1). */
export type LanguageCode = "de" | "en" | "ar" | "tr" | "uk" | "fr" | "es" | "it" | "pl";

export type Setting = "indoor" | "outdoor" | "both";

export type SourceType = "provider" | "admin" | "partner_feed" | "demo";

export interface Price {
  kind: "free" | "paid";
  /** Integer cents, EUR. Absent for free. */
  amountCents?: number;
  unit?: "perChild" | "perFamily" | "perSession";
}

export interface Session {
  id: string;
  startsAt: string; // ISO 8601 with offset
  endsAt: string;
  status: "scheduled" | "cancelled" | "full";
  /** Free places left, when the provider tells us. Absent = unknown. 0 is treated like "full". */
  spotsLeft?: number;
}

export interface LocalizedText {
  title: string;
  summary: string;
  description: string;
  /** Cancellation & terms in this language; falls back to Activity.cancellationPolicy. */
  cancellation?: string;
}

export interface Provider {
  id: string;
  name: string;
  verified: boolean;
}

export interface Venue {
  name: string;
  street: string;
  postalCode: string;
  city: string;
  district: string; // Stadtteil
  lat: number;
  lng: number;
}

export interface Photo {
  src: string;
  /** Photographer / rights holder, shown on the detail page. */
  credit: string;
  /** Link to the original (stock photos); absent for provider uploads. */
  sourceUrl?: string;
  license: "unsplash" | "provider";
}

export interface Activity {
  id: string;
  slug: string;
  status: "published" | "draft" | "archived";
  categories: CategorySlug[];
  ageMin: number;
  ageMax: number;
  price: Price;
  languages: LanguageCode[];
  setting: Setting;
  accessibility: AccessibilityTag[];
  /** Whether accessibility info was checked by us or only stated by the provider. */
  accessibilitySource: "provider" | "verified";
  /** Changing table, toilets … (provider-stated). */
  amenities: AmenityTag[];
  /** KölnPass / BuT accepted (provider-stated). */
  discounts: DiscountTag[];
  /** What children should bring (provider-stated). */
  bring: BringTag[];
  /** Nearest public-transport stop, as the provider names it (e.g. "KVB Neumarkt"). */
  transit?: string;
  bookingMode: "external_link" | "inquiry";
  externalUrl?: string;
  cancellationPolicy: string;
  originalLocale: LanguageCode;
  /** Text by locale. Must contain originalLocale. */
  content: Partial<Record<LanguageCode, LocalizedText>>;
  provider: Provider;
  venue: Venue;
  sessions: Session[];
  source: { type: SourceType; reference: string };
  lastVerifiedAt: string;
  expiresAt: string;
  photo?: Photo;
  /** Hue used for the illustration when there is no photo. */
  accent: "coral" | "sunshine" | "teal" | "lavender";
}
