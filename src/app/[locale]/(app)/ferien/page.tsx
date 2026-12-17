import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { formatDayRange } from "@/domain/format";
import { OCCASION_SLUGS, upcomingOccasions } from "@/domain/landing";
import { SCHOOL_BREAK_IDS } from "@/domain/occasions";
import { berlinDate } from "@/domain/time";
import { Icon } from "@/components/Icon";
import { Link } from "@/i18n/navigation";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "landing" });
  return { title: t("holidaysTitle"), description: t("holidaysLead") };
}

/** F-LAND-01: the next NRW school breaks and holidays, each with its own idea page. */
export default async function HolidaysPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const today = berlinDate(new Date());
  const occasions = upcomingOccasions(today);
  const isBreak = (id: string) => (SCHOOL_BREAK_IDS as readonly string[]).includes(id);

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold md:text-4xl">
          <Icon name="sun" className="size-8 text-accent" />
          {t("landing.holidaysTitle")}
        </h1>
        <p className="text-lg text-muted">{t("landing.holidaysLead")}</p>
      </header>
      <ul className="flex flex-col gap-3">
        {occasions.map((o) => {
          const running = o.from <= today;
          return (
            <li key={o.key}>
              <Link
                href={`/ferien/${OCCASION_SLUGS[o.id]}`}
                className={`mv-press flex min-h-16 flex-wrap items-center gap-x-3 gap-y-1 rounded-3xl px-5 py-3 shadow-[0_4px_14px_-8px_rgba(42,47,58,0.35)] ${isBreak(o.id) ? "bg-sun-100" : "bg-surface"}`}
              >
                <span className="font-display text-xl font-bold">{t(`landing.occasion.${o.id}`)}</span>
                {running && <span className="rounded-full bg-primary px-3 py-0.5 text-sm font-bold text-on-primary">{t("landing.runningNow")}</span>}
                <span className="ms-auto inline-flex items-center gap-1 text-sm font-bold">
                  <Icon name="calendar" className="size-4" />
                  {formatDayRange(o.from, o.to, locale)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-muted">{t("landing.holidaysSource")}</p>
    </article>
  );
}
