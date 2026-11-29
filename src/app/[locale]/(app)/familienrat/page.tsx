import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { activityRepository } from "@/data/repository";
import { homeChildren } from "@/server/home-children";
import { FamilyVote } from "./FamilyVote";

/** Depends on the date, the device's saved list and the family's children. */
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "vote" });
  return { title: t("title") };
}

export default async function FamilyVotePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const now = new Date();
  const [activities, weekend, kids] = await Promise.all([
    activityRepository.allPublished(now),
    activityRepository.search({ date: "weekend" }, now),
    homeChildren(now),
  ]);
  const year = now.getUTCFullYear();
  return (
    <FamilyVote
      activities={activities}
      ideaIds={weekend.slice(0, 6).map((r) => r.activity.id)}
      nowIso={now.toISOString()}
      kids={kids.map((k) => ({ id: k.id, name: k.nickname, age: k.byAge ? year - k.birthYear : null }))}
    />
  );
}
