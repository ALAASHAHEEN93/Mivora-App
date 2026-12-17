import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { activityRepository } from "@/data/repository";
import { districtSlug } from "@/domain/landing";
import { Icon } from "@/components/Icon";
import { Link } from "@/i18n/navigation";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "landing" });
  return { title: t("districtsTitle"), description: t("districtsLead") };
}

/** F-LAND-01: every Köln Stadtteil with upcoming offers, with how many there are. */
export default async function DistrictsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const results = await activityRepository.search({});
  const counts = new Map<string, number>();
  for (const r of results) counts.set(r.activity.venue.district, (counts.get(r.activity.venue.district) ?? 0) + 1);
  const districts = [...counts.entries()].sort(([a], [b]) => a.localeCompare(b, "de"));

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold md:text-4xl">
          <Icon name="pin" className="size-8 text-accent" />
          {t("landing.districtsTitle")}
        </h1>
        <p className="text-lg text-muted">{t("landing.districtsLead")}</p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2">
        {districts.map(([name, count]) => (
          <li key={name}>
            <Link
              href={`/stadtteil/${districtSlug(name)}`}
              className="mv-press flex min-h-16 items-center justify-between gap-3 rounded-3xl bg-surface px-5 py-3 shadow-[0_4px_14px_-8px_rgba(42,47,58,0.35)]"
            >
              <span className="font-display text-xl font-bold">{name}</span>
              <span className="rounded-full bg-teal-100 px-3 py-1 text-sm font-bold">{t("landing.offerCount", { count })}</span>
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}
