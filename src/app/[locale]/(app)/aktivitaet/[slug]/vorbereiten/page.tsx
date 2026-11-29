import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { activityRepository } from "@/data/repository";
import { pickContent } from "@/domain/localize";
import { prepPhrases, prepStory } from "@/domain/prep";
import { PREP_PHRASES } from "@/content/prep-phrases";
import { PrepStory } from "./PrepStory";

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "prep" });
  return { title: t("title"), robots: { index: false } };
}

/** "Bereit fürs erste Mal": a picture story and German phrases for a child's first visit. */
export default async function PrepPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const result = await activityRepository.findVisibleBySlug(slug);
  if (!result) notFound();
  const { activity } = result;
  const { text, lang } = pickContent(activity, locale);
  const phrases = prepPhrases(activity).map((id) => ({ id, de: PREP_PHRASES[id] }));
  return <PrepStory slug={activity.slug} title={text.title} titleLang={lang} steps={prepStory(activity)} phrases={phrases} />;
}
