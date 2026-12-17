import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { activityRepository } from "@/data/repository";
import { districtFromSlug, districtSlug } from "@/domain/landing";
import { ActivityGrid } from "@/components/ActivityGrid";
import { Icon } from "@/components/Icon";
import { Link } from "@/i18n/navigation";

export const revalidate = 300;

type Params = Promise<{ locale: string; district: string }>;

async function findDistrict(slug: string) {
  return districtFromSlug(slug, await activityRepository.districts());
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, district: slug } = await params;
  const district = await findDistrict(slug);
  if (!district) return {};
  const t = await getTranslations({ locale, namespace: "landing" });
  return { title: t("districtTitle", { district }), description: t("districtLead", { district }) };
}

/** F-LAND-01: upcoming offers in one Köln Stadtteil. */
export default async function DistrictPage({ params }: { params: Params }) {
  const { locale, district: slug } = await params;
  setRequestLocale(locale);
  const district = await findDistrict(slug);
  if (!district) notFound();
  const t = await getTranslations();
  const [results, all] = await Promise.all([activityRepository.search({ district }), activityRepository.districts()]);
  const others = all.filter((d) => d !== district);

  return (
    <article className="flex flex-col gap-6">
      <Link href="/stadtteil" className="inline-flex w-fit items-center gap-1 font-bold text-muted hover:text-ink">
        <Icon name="back" />
        {t("landing.districtsTitle")}
      </Link>

      <header className="flex flex-col gap-2 rounded-[2rem] bg-teal-100 p-5 md:p-7">
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold leading-tight md:text-4xl">
          <Icon name="pin" className="size-8 shrink-0" />
          {t("landing.districtTitle", { district })}
        </h1>
        <p className="text-lg">{t("landing.districtLead", { district })}</p>
        <Link
          href={{ pathname: "/entdecken", query: { bezirk: district } }}
          className="mt-1 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full bg-surface px-4 font-bold"
        >
          <Icon name="filter" className="size-4" />
          {t("landing.exploreFiltered")}
        </Link>
      </header>

      <ActivityGrid results={results} empty={t("landing.empty")} />

      {others.length > 0 && (
        <nav aria-labelledby="other-districts" className="flex flex-col gap-2">
          <h2 id="other-districts" className="font-display text-xl font-bold">
            {t("landing.otherDistricts")}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {others.map((d) => (
              <li key={d}>
                <Link href={`/stadtteil/${districtSlug(d)}`} className="inline-flex min-h-10 items-center rounded-full border-2 border-line bg-surface px-4 text-sm font-bold">
                  {d}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </article>
  );
}
