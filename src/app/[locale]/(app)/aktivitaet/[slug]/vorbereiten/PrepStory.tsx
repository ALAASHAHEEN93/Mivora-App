"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { StoryStep } from "@/domain/prep";
import type { PrepPhraseId } from "@/content/prep-phrases";
import { useLocalVoice } from "@/components/use-local-voice";
import { CategoryIcon } from "@/components/CategoryIcon";
import { Icon, type IconName } from "@/components/Icon";
import { Mascot } from "@/components/illustrations/Mascot";
import { Link } from "@/i18n/navigation";

const STEP_ICON: Record<Exclude<StoryStep["key"], "doing">, IconName> = {
  arrive: "pin",
  hello: "invite",
  bring: "check",
  quiet: "moon",
  toilet: "help",
  end: "home",
};
const TINT = ["bg-sun-100", "bg-teal-100", "bg-coral-100", "bg-lav-100"];

export function PrepStory({
  slug,
  title,
  titleLang,
  steps,
  phrases,
}: {
  slug: string;
  title: string;
  titleLang: string;
  steps: StoryStep[];
  phrases: { id: PrepPhraseId; de: string }[];
}) {
  const t = useTranslations("prep");
  const tb = useTranslations("bring");
  const locale = useLocale();
  const [page, setPage] = useState(0);
  const sayGerman = useLocalVoice("de-DE");
  const sayStory = useLocalVoice(locale);
  const step = steps[page]!;
  const last = page === steps.length - 1;

  const stepText = (s: StoryStep): string => {
    switch (s.key) {
      case "arrive":
        return t("story.arrive", s.values);
      case "doing":
        return t(`doing.${s.category}`);
      case "bring":
        return t("story.bring", { items: new Intl.ListFormat(locale, { type: "conjunction" }).format(s.items.map((i) => tb(i))) });
      default:
        return t(`story.${s.key}`);
    }
  };
  const text = stepText(step);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <Link href={`/aktivitaet/${slug}`} className="inline-flex w-fit items-center gap-1 font-bold text-muted hover:text-ink">
        <Icon name="back" />
        <span lang={titleLang}>{title}</span>
      </Link>

      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl font-bold md:text-4xl">{t("title")}</h1>
        <p className="text-muted">{t("intro")}</p>
      </header>

      <section aria-labelledby="prep-story" aria-roledescription={t("storyRole")} className="flex flex-col gap-4">
        <h2 id="prep-story" className="sr-only">
          {t("storyTitle")}
        </h2>
        <div className={`relative flex min-h-80 flex-col items-center justify-center gap-5 overflow-hidden rounded-[2rem] p-6 text-center ${TINT[page % TINT.length]}`}>
          <span aria-hidden="true" className="absolute -end-10 -top-10 size-32 rounded-full bg-surface/40" />
          <span key={page} aria-hidden="true" className="mv-pop-in relative grid size-28 place-items-center rounded-full bg-surface text-ink shadow-md">
            {step.key === "doing" ? (
              <CategoryIcon category={step.category} className="size-14" />
            ) : page === 0 ? (
              <Mascot className="size-20" mood="wow" />
            ) : (
              <Icon name={STEP_ICON[step.key]} className="size-14" />
            )}
          </span>
          <p aria-live="polite" className="relative max-w-md font-display text-2xl font-bold leading-snug md:text-3xl">
            {text}
          </p>
          {sayStory && (
            <button type="button" onClick={() => sayStory(text)} className="relative inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-4 font-bold shadow">
              <Icon name="phone" className="size-4" />
              {t("readAloud")}
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="inline-flex min-h-12 items-center gap-1 rounded-full bg-surface px-5 font-bold shadow disabled:opacity-40"
          >
            <Icon name="back" className="size-5" />
            {t("back")}
          </button>
          <ol className="flex gap-1.5" aria-label={t("progress", { page: page + 1, total: steps.length })}>
            {steps.map((_, i) => (
              <li key={i} aria-hidden="true" className={`size-2.5 rounded-full ${i === page ? "bg-primary" : "bg-line"}`} />
            ))}
          </ol>
          {last ? (
            <a href="#prep-phrases" className="mv-btn-3d inline-flex min-h-12 items-center gap-1 rounded-full bg-primary px-5 font-bold text-on-primary">
              {t("toPhrases")}
            </a>
          ) : (
            <button type="button" onClick={() => setPage((p) => Math.min(steps.length - 1, p + 1))} className="mv-btn-3d inline-flex min-h-12 items-center gap-1 rounded-full bg-primary px-5 font-bold text-on-primary">
              {t("next")}
              <Icon name="forward" className="size-5" />
            </button>
          )}
        </div>
      </section>

      <section id="prep-phrases" aria-labelledby="prep-phrases-h" className="flex scroll-mt-24 flex-col gap-3">
        <h2 id="prep-phrases-h" className="font-display text-2xl font-bold">
          {t("phrasesTitle")}
        </h2>
        <p className="text-muted">{sayGerman ? t("phrasesIntro") : t("phrasesNoVoice")}</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {phrases.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => sayGerman?.(p.de)}
                disabled={!sayGerman}
                className="mv-press flex w-full items-start gap-3 rounded-2xl bg-surface p-4 text-start shadow-[0_4px_14px_-8px_rgba(42,47,58,0.35)] disabled:cursor-default"
              >
                <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full ${sayGerman ? "bg-primary text-on-primary" : "bg-sun-100"}`}>
                  <Icon name={sayGerman ? "phone" : "globe"} className="size-5" />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span lang="de" dir="ltr" className="text-lg font-extrabold">
                    {p.de}
                  </span>
                  {locale !== "de" && <span className="text-muted">{t(`phrase.${p.id}`)}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">{t("privacy")}</p>
      </section>
    </div>
  );
}
