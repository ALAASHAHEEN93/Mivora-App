import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { activityRepository } from "@/data/repository";
import { berlinDate } from "@/domain/time";
import { NRW_SCHOOL_BREAKS } from "@/domain/occasions";
import { homeChildren } from "@/server/home-children";
import { HolidayPlanner } from "./HolidayPlanner";

/** Depends on the date, the family's children and the device calendar. */
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "holiday" });
  return { title: t("title") };
}

export default async function HolidayPlannerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const now = new Date();
  const today = berlinDate(now);
  const [activities, children] = await Promise.all([activityRepository.allPublished(now), homeChildren(now)]);
  // Official NRW school breaks, once they are filled in (never guessed).
  const breaks = NRW_SCHOOL_BREAKS.filter((b) => b.to >= today).slice(0, 3);
  return (
    <HolidayPlanner
      activities={activities}
      today={today}
      nowIso={now.toISOString()}
      kids={children.map((c) => ({ id: c.id, nickname: c.nickname, birthYear: c.birthYear, interests: c.interests, byAge: c.byAge }))}
      breaks={breaks.map((b) => ({ id: b.id, from: b.from, to: b.to }))}
    />
  );
}
