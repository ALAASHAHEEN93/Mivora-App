import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Icon } from "@/components/Icon";
import { InfoCard } from "@/components/InfoBits";
import { EMERGENCY_NUMBERS, PORTALS, TALK_NUMBERS, telHref } from "@/content/help-contacts";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "help" });
  return { title: t("title"), description: t("lead") };
}

function NumberRow({ label, hint, number }: { label: string; hint?: string; number: string }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line py-2.5 last:border-0">
      <span className="flex min-w-[10rem] flex-1 flex-col">
        <span className="font-bold text-ink">{label}</span>
        {hint && <span className="text-sm">{hint}</span>}
      </span>
      <a href={telHref(number)} dir="ltr" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 font-bold text-on-primary">
        <Icon name="phone" className="size-4" />
        {number}
      </a>
    </li>
  );
}

/**
 * Help & advice: Mivora is for free time. For money, parenting, health or hard times this
 * page points to free help lines and the official NRW family portals (outbound links only).
 */
export default async function HelpPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("help");

  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold md:text-4xl">
          <Icon name="help" className="size-8 text-accent" />
          {t("title")}
        </h1>
        <p className="text-lg text-muted">{t("lead")}</p>
      </header>

      <InfoCard icon="alert" tint="bg-coral-100" title={t("emergencyTitle")}>
        <ul>
          {EMERGENCY_NUMBERS.map((n) => (
            <NumberRow key={n.key} label={t(`numbers.${n.key}`)} number={n.number} />
          ))}
        </ul>
      </InfoCard>

      <InfoCard icon="phone" tint="bg-teal-100" title={t("talkTitle")}>
        <p>{t("talkText")}</p>
        <ul>
          {TALK_NUMBERS.map((n) => (
            <NumberRow key={n.key} label={t(`numbers.${n.key}`)} hint={t(`numbers.${n.key}Hint`)} number={n.number} />
          ))}
        </ul>
      </InfoCard>

      <InfoCard icon="globe" tint="bg-sun-100" title={t("portalsTitle")}>
        <ul className="!list-none !ps-0">
          {PORTALS.map((p) => (
            <li key={p.key} className="flex flex-col gap-0.5 border-b border-line py-2.5 last:border-0">
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1 font-bold text-accent underline underline-offset-4">
                {t(`portals.${p.key}`)} <Icon name="external" className="size-4" />
              </a>
              <span className="text-sm">{t(`portals.${p.key}Text`)}</span>
            </li>
          ))}
        </ul>
      </InfoCard>

      <p className="rounded-2xl bg-sun-100 px-4 py-3 text-sm">{t("notConnected")}</p>

      <Link href="/leichte-sprache" className="mv-press flex items-center gap-3 rounded-[1.75rem] border-2 border-line bg-surface p-5 font-bold">
        <Icon name="user" className="size-6 shrink-0 text-accent" />
        <span>{t("easyLink")}</span>
        <Icon name="forward" className="ms-auto size-5 shrink-0" />
      </Link>
    </article>
  );
}
