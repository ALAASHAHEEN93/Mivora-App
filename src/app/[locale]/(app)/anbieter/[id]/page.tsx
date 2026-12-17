import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { activityRepository } from "@/data/repository";
import { districtSlug } from "@/domain/landing";
import { ActivityGrid } from "@/components/ActivityGrid";
import { Icon } from "@/components/Icon";
import { Link } from "@/i18n/navigation";

export const revalidate = 300;

type Params = Promise<{ locale: string; id: string }>;

/** Visible listings of one provider. Only public data; a provider with nothing upcoming is a 404. */
async function load(id: string) {
  if (id.length > 64) return null;
  const results = (await activityRepository.search({})).filter((r) => r.activity.provider.id === id);
  return results.length ? { provider: results[0]!.activity.provider, results } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, id } = await params;
  const data = await load(decodeURIComponent(id));
  if (!data) return {};
  const t = await getTranslations({ locale, namespace: "landing" });
  return { title: data.provider.name, description: t("providerMeta", { name: data.provider.name }) };
}

/** F-PROV-02: public provider page with all upcoming offers of this provider. */
export default async function ProviderPage({ params }: { params: Params }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const data = await load(decodeURIComponent(id));
  if (!data) notFound();
  const t = await getTranslations();
  const { provider, results } = data;
  const districts = [...new Set(results.map((r) => r.activity.venue.district))].sort((a, b) => a.localeCompare(b, "de"));
  const categories = [...new Set(results.flatMap((r) => r.activity.categories))];
  const ages = { min: Math.min(...results.map((r) => r.activity.ageMin)), max: Math.max(...results.map((r) => r.activity.ageMax)) };

  return (
    <article className="flex flex-col gap-6">
      <Link href="/entdecken" className="inline-flex w-fit items-center gap-1 font-bold text-muted hover:text-ink">
        <Icon name="back" />
        {t("activity.back")}
      </Link>

      <header className="flex flex-col gap-3 rounded-[2rem] bg-lav-100 p-5 md:p-7">
        <p className="text-sm font-bold uppercase tracking-wide">{t("landing.providerKicker")}</p>
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-surface font-display text-2xl font-bold">
            {provider.name.charAt(0)}
          </span>
          <h1 className="font-display text-3xl font-bold leading-tight md:text-4xl">{provider.name}</h1>
        </div>
        <p className={`inline-flex items-center gap-1 text-sm font-bold ${provider.verified ? "" : "text-muted"}`}>
          {provider.verified && <Icon name="check" className="size-4" />}
          {provider.verified ? t("common.verified") : t("common.unverified")}
        </p>
        <ul className="flex flex-wrap gap-2 text-sm font-bold">
          <li className="rounded-full bg-surface px-3 py-1">{t("landing.offerCount", { count: results.length })}</li>
          <li className="rounded-full bg-surface px-3 py-1">{t("common.ageRange", ages)}</li>
          {categories.map((c) => (
            <li key={c} className="rounded-full bg-surface px-3 py-1">
              {t(`categories.${c}`)}
            </li>
          ))}
        </ul>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Icon name="pin" className="size-4 text-accent" />
          {districts.map((d, i) => (
            <span key={d}>
              <Link href={`/stadtteil/${districtSlug(d)}`} className="font-bold underline underline-offset-4">
                {d}
              </Link>
              {i < districts.length - 1 && ","}
            </span>
          ))}
        </p>
      </header>

      <section aria-labelledby="offers" className="flex flex-col gap-3">
        <h2 id="offers" className="font-display text-2xl font-bold">
          {t("landing.providerOffers")}
        </h2>
        <ActivityGrid results={results} empty={t("landing.empty")} />
      </section>

      <p className="text-sm text-muted">{t("landing.providerNote")}</p>
    </article>
  );
}
