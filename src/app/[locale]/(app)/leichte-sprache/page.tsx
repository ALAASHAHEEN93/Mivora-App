import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Icon } from "@/components/Icon";
import { EASY_SECTIONS } from "@/content/leichte-sprache";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "easy" });
  return { title: t("title") };
}

/** Mivora explained in Leichte Sprache (German). Big text, one sentence per line. */
export default async function EasyLanguagePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("easy");

  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-bold md:text-4xl">{t("title")}</h1>
        {locale !== "de" && <p className="rounded-2xl bg-sun-100 px-4 py-3">{t("germanOnly")}</p>}
      </header>
      <div lang="de" dir="ltr" className="flex flex-col gap-6">
        {EASY_SECTIONS.map((s) => (
          <section key={s.heading} className="flex flex-col gap-2 rounded-[var(--radius-card)] bg-surface p-5 shadow-[0_4px_14px_-8px_rgba(42,47,58,0.35)]">
            <h2 className="font-display text-2xl font-bold">{s.heading}</h2>
            {s.lines.map((line) => (
              <p key={line} className="text-xl leading-relaxed">
                {line}
              </p>
            ))}
          </section>
        ))}
      </div>
      <Link href="/hilfe" className="mv-press flex items-center gap-3 rounded-[1.75rem] border-2 border-line bg-surface p-5 font-bold">
        <Icon name="help" className="size-6 shrink-0 text-accent" />
        <span>{t("helpLink")}</span>
        <Icon name="forward" className="ms-auto size-5 shrink-0" />
      </Link>
    </article>
  );
}
