import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { activityRepository } from "@/data/repository";
import { formatDayRange } from "@/domain/format";
import { nextOccasion, OCCASION_SLUGS, occasionFromSlug, upcomingOccasions } from "@/domain/landing";
import { SCHOOL_BREAK_IDS } from "@/domain/occasions";
import { berlinDate } from "@/domain/time";
import { ActivityGrid } from "@/components/ActivityGrid";
import { Icon } from "@/components/Icon";
import { Link } from "@/i18n/navigation";

export const revalidate = 300;

type Params = Promise<{ locale: string; occasion: string }>;

function find(slug: string) {
  const id = occasionFromSlug(slug);
  return id ? nextOccasion(id, berlinDate(new Date())) : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, occasion: slug } = await params;
  const occasion = find(slug);
  if (!occasion) return {};
  const t = await getTranslations({ locale, namespace: "landing" });
  const name = t(`occasion.${occasion.id}`);
  return { title: t("holidayTitle", { occasion: name }), description: t("holidayMeta", { occasion: name, dates: formatDayRange(occasion.from, occasion.to, locale) }) };
}

/** F-LAND-01: what's on during one school break or around one holiday. Camps first in school breaks. */
export default async function HolidayPage({ params }: { params: Params }) {
  const { locale, occasion: slug } = await params;
  setRequestLocale(locale);
  const occasion = find(slug);
  if (!occasion) notFound();
  const t = await getTranslations();
  const isBreak = (SCHOOL_BREAK_IDS as readonly string[]).includes(occasion.id);
  const found = await activityRepository.search({ between: { from: occasion.from, to: occasion.to } });
  const results = isBreak
    ? [...found].sort((a, b) => Number(b.activity.categories.includes("holidayCamp")) - Number(a.activity.categories.includes("holidayCamp")))
    : found;
  const name = t(`landing.occasion.${occasion.id}`);
  const today = berlinDate(new Date());
  const others = upcomingOccasions(today).filter((o) => o.id !== occasion.id);

  return (
    <article className="flex flex-col gap-6">
      <Link href="/ferien" className="inline-flex w-fit items-center gap-1 font-bold text-muted hover:text-ink">
        <Icon name="back" />
        {t("landing.holidaysTitle")}
      </Link>

      <header className={`flex flex-col gap-2 rounded-[2rem] p-5 md:p-7 ${isBreak ? "bg-sun-100" : "bg-lav-100"}`}>
        <h1 className="font-display text-3xl font-bold leading-tight md:text-4xl">{t("landing.holidayTitle", { occasion: name })}</h1>
        <p className="inline-flex flex-wrap items-center gap-2 text-lg font-bold">
          <Icon name="calendar" className="size-5" />
          {formatDayRange(occasion.from, occasion.to, locale)}
          {occasion.from <= today && <span className="rounded-full bg-primary px-3 py-0.5 text-sm text-on-primary">{t("landing.runningNow")}</span>}
        </p>
        <p className="text-lg">{isBreak ? t("landing.holidayLeadBreak") : t("landing.holidayLeadDay")}</p>
        {isBreak && (
          <Link href="/ferienplaner" className="mt-1 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full bg-surface px-4 font-bold">
            <Icon name="calendar" className="size-4" />
            {t("landing.holidayPlanner")}
          </Link>
        )}
      </header>

      <ActivityGrid results={results} empty={t("landing.holidayEmpty")} />

      {others.length > 0 && (
        <nav aria-labelledby="other-occasions" className="flex flex-col gap-2">
          <h2 id="other-occasions" className="font-display text-xl font-bold">
            {t("landing.otherOccasions")}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {others.map((o) => (
              <li key={o.key}>
                <Link href={`/ferien/${OCCASION_SLUGS[o.id]}`} className="inline-flex min-h-10 items-center rounded-full border-2 border-line bg-surface px-4 text-sm font-bold">
                  {t(`landing.occasion.${o.id}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </article>
  );
}
