import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { activityRepository } from "@/data/repository";
import { StickerAlbum } from "./StickerAlbum";

/** Depends on the time (which dates are over) and the device's calendar. */
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "stickers" });
  return { title: t("title") };
}

export default async function StickersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const now = new Date();
  const activities = await activityRepository.allPublished(now);
  return <StickerAlbum activities={activities} nowIso={now.toISOString()} />;
}
