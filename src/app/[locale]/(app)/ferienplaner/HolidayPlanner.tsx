"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Activity } from "@/domain/types";
import { decodePlanned, encodePlanned, startOfWeek, type PlannedItem } from "@/domain/calendar";
import { coverageCount, holidayPlan, MAX_PLAN_DAYS } from "@/domain/holiday-plan";
import { addDays } from "@/domain/time";
import { formatTime, intlLocale } from "@/domain/format";
import { pickContent } from "@/domain/localize";
import { childColor } from "@/domain/children";
import { useFamily, usePlanned } from "@/components/saved-store";
import { Icon } from "@/components/Icon";
import { Link } from "@/i18n/navigation";

type Kid = { id: string; nickname: string | null; birthYear: number; interests: string[]; byAge: boolean };
const asDate = (isoDay: string) => new Date(`${isoDay}T12:00:00Z`);
const NEEDS = [2, 4, 6, 8] as const;

export function HolidayPlanner({
  activities,
  today,
  nowIso,
  kids,
  breaks,
}: {
  activities: Activity[];
  today: string;
  nowIso: string;
  kids: Kid[];
  breaks: { id: string; from: string; to: string }[];
}) {
  const t = useTranslations("holiday");
  const tf = useTranslations("family");
  const tc = useTranslations("calendar");
  const locale = useLocale();
  const now = useMemo(() => new Date(nowIso), [nowIso]);
  const nextMonday = addDays(startOfWeek(today), 7);

  // A break that already started is planned from today on.
  const [from, setFrom] = useState(breaks[0] ? (breaks[0].from < today ? today : breaks[0].from) : nextMonday);
  const [to, setTo] = useState(breaks[0]?.to ?? addDays(nextMonday, 4));
  const [needHours, setNeedHours] = useState<number>(4);

  const { ids, toggle } = usePlanned();
  const { children: familyKids, assignments, toggleChild } = useFamily();
  const byId = useMemo(() => new Map(activities.map((a) => [a.id, a])), [activities]);
  const planned = useMemo(() => ids.map(decodePlanned).filter((p): p is PlannedItem => p !== null && byId.has(p.activityId)), [ids, byId]);
  // Assignments only exist for real child profiles of a signed-in family.
  const canAssign = familyKids.length > 0 && kids.some((k) => !k.byAge);
  const childrenOf = (key: string) => (canAssign ? assignments[key] ?? [] : []);
  const kidName = (k: Kid, i: number) => k.nickname ?? (k.byAge ? t("ageChild", { age: now.getUTCFullYear() - k.birthYear }) : tf("childFallback", { n: i + 1 }));

  const rangeOk = from <= to && from >= today;
  const tooLong = rangeOk && addDays(from, MAX_PLAN_DAYS - 1) < to;
  const days = rangeOk ? holidayPlan({ from, to, planned, childrenOf, children: kids, activities, now, needMinutes: needHours * 60 }) : [];
  const planKids = kids.length ? kids : null;

  const dayFmt = new Intl.DateTimeFormat(intlLocale(locale), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  // Two plain dates, not Intl range formatting: that differs between server and browser (hydration).
  const shortFmt = new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "long", timeZone: "UTC" });
  const rangeLabel = (a: string, b: string) => `${shortFmt.format(asDate(a))} – ${shortFmt.format(asDate(b))}`;

  function setRange(f: string, l: string) {
    setFrom(f < today ? today : f);
    setTo(l);
  }

  function planFor(item: PlannedItem, childId: string | null) {
    const key = encodePlanned(item);
    if (!ids.includes(key)) toggle(key);
    if (childId && canAssign && !(assignments[key] ?? []).includes(childId)) toggleChild(key, childId);
  }

  const field = "min-h-12 rounded-xl border-2 border-line bg-surface px-3 text-base font-semibold focus:border-ink";

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link href="/meine-woche" className="inline-flex w-fit items-center gap-1 font-bold text-muted hover:text-ink">
          <Icon name="back" />
          {tc("title")}
        </Link>
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold md:text-4xl">
          <Icon name="sun" className="size-8 text-accent" />
          {t("title")}
        </h1>
        <p className="max-w-2xl text-muted">{t("intro")}</p>
      </header>

      <section aria-labelledby="hp-when" className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-4">
        <h2 id="hp-when" className="font-display text-xl font-bold">
          {t("whenTitle")}
        </h2>
        <div className="-mx-1 flex flex-wrap gap-2">
          {breaks.map((b) => (
            <button key={b.id + b.from} type="button" onClick={() => setRange(b.from, b.to)} className="min-h-11 rounded-full bg-sun-100 px-4 font-bold">
              {t(`break.${b.id}`)} {b.from.slice(0, 4)}
            </button>
          ))}
          <button type="button" onClick={() => setRange(nextMonday, addDays(nextMonday, 4))} className="min-h-11 rounded-full bg-sun-100 px-4 font-bold">
            {t("nextWeek")}
          </button>
          <button type="button" onClick={() => setRange(nextMonday, addDays(nextMonday, 11))} className="min-h-11 rounded-full bg-sun-100 px-4 font-bold">
            {t("nextTwoWeeks")}
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm font-bold">
            {t("from")}
            <input type="date" value={from} min={today} onChange={(e) => e.target.value && setFrom(e.target.value)} className={field} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-bold">
            {t("to")}
            <input type="date" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} className={field} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-bold">
            {t("needLabel")}
            <select value={needHours} onChange={(e) => setNeedHours(Number(e.target.value))} className={field}>
              {NEEDS.map((h) => (
                <option key={h} value={h}>
                  {t("needHours", { count: h })}
                </option>
              ))}
            </select>
          </label>
        </div>
        {!rangeOk && <p className="rounded-xl bg-sun-100 px-3 py-2 text-sm font-bold">{t("badRange")}</p>}
        {tooLong && <p className="rounded-xl bg-sun-100 px-3 py-2 text-sm">{t("tooLong", { count: MAX_PLAN_DAYS / 7 })}</p>}
        {breaks.length === 0 && <p className="text-sm text-muted">{t("breaksSoon")}</p>}
      </section>

      {rangeOk && (
        <>
          <section aria-labelledby="hp-summary" className="flex flex-col gap-3">
            <h2 id="hp-summary" className="font-display text-xl font-bold">
              {t("summaryTitle", { range: rangeLabel(from, days.at(-1)?.date ?? to) })}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {(planKids ?? [null]).map((k, i) => {
                const id = k?.id ?? "all";
                const { covered, total } = coverageCount(days, id);
                const pct = total ? Math.round((covered / total) * 100) : 0;
                return (
                  <li key={id} className="flex flex-col gap-2 rounded-2xl bg-surface p-4 shadow-[0_4px_14px_-8px_rgba(42,47,58,0.35)]">
                    <p className="flex items-center gap-2 font-bold">
                      {k && <span aria-hidden="true" className="size-4 rounded-full ring-1 ring-[#263847]/40" style={{ background: childColor(i) }} />}
                      {k ? kidName(k, i) : t("family")}
                    </p>
                    <p className="text-2xl font-extrabold">{t("covered", { covered, total })}</p>
                    <div className="h-3 overflow-hidden rounded-full bg-sun-100" role="presentation">
                      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    {covered < total && <p className="text-sm text-muted">{t("gapsLeft", { count: total - covered })}</p>}
                  </li>
                );
              })}
            </ul>
            {kids.length === 0 && (
              <p className="text-sm text-muted">
                {t("noKidsHint")}{" "}
                <Link href="/profil" className="font-bold text-accent underline underline-offset-4">
                  {t("addKids")}
                </Link>
              </p>
            )}
          </section>

          <ol className="flex flex-col gap-3" aria-label={t("daysLabel")}>
            {days.map((d) => {
              const gapKids = d.children.filter((c) => !c.covered);
              return (
                <li key={d.date} className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold">{dayFmt.format(asDate(d.date))}</h3>
                    <ul className="flex flex-wrap gap-1.5">
                      {d.children.map((c) => {
                        const i = kids.findIndex((k) => k.id === c.childId);
                        const name = i >= 0 ? kidName(kids[i]!, i) : t("family");
                        return (
                          <li
                            key={c.childId}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold ${c.covered ? "bg-teal-100" : "bg-coral-100"}`}
                          >
                            <Icon name={c.covered ? "check" : "alert"} className="size-4" />
                            {c.covered ? t("dayCovered", { name, hours: Math.round(c.minutes / 6) / 10 }) : t("dayGap", { name, hours: Math.round(c.minutes / 6) / 10 })}
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  {d.children.some((c) => c.items.length > 0) && (
                    <ul className="flex flex-col gap-1 text-sm">
                      {[...new Map(d.children.flatMap((c) => c.items).map((p) => [encodePlanned(p), p])).values()].map((p) => {
                        const a = byId.get(p.activityId)!;
                        return (
                          <li key={encodePlanned(p)} className="flex items-center gap-2">
                            <Icon name="calendar" className="size-4 shrink-0 text-accent" />
                            <span className="font-bold">
                              {formatTime(p.startsAt, locale)}–{formatTime(p.endsAt, locale)}
                            </span>
                            <Link href={`/aktivitaet/${a.slug}`} className="underline underline-offset-4" lang={pickContent(a, locale).lang}>
                              {pickContent(a, locale).text.title}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {gapKids.length > 0 && d.ideas.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <p className="text-sm font-bold text-muted">{t("ideasTitle")}</p>
                      <ul className="flex flex-col gap-2">
                        {d.ideas.map((r) => {
                          const s = r.sessions[0]!;
                          const item = { activityId: r.activity.id, startsAt: s.startsAt, endsAt: s.endsAt };
                          const { text, lang } = pickContent(r.activity, locale);
                          const fits = gapKids
                            .map((c) => kids.findIndex((k) => k.id === c.childId))
                            .filter((i) => {
                              if (i < 0) return false;
                              const age = now.getUTCFullYear() - kids[i]!.birthYear;
                              return r.activity.ageMin <= age && r.activity.ageMax >= age - 1;
                            });
                          return (
                            <li key={r.activity.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-bg px-3 py-2">
                              <div className="flex min-w-0 flex-1 flex-col">
                                <Link href={`/aktivitaet/${r.activity.slug}`} className="font-bold underline-offset-4 hover:underline" lang={lang}>
                                  {text.title}
                                </Link>
                                <span className="text-sm text-muted">
                                  {formatTime(s.startsAt, locale)}–{formatTime(s.endsAt, locale)} · {r.activity.venue.district}
                                  {r.activity.categories.includes("holidayCamp") && <> · {t("camp")}</>}
                                </span>
                              </div>
                              {canAssign && fits.length > 0 ? (
                                fits.map((i) => (
                                  <button
                                    key={kids[i]!.id}
                                    type="button"
                                    onClick={() => planFor(item, kids[i]!.id)}
                                    aria-label={`${t("planFor", { name: kidName(kids[i]!, i) })}: ${text.title}`}
                                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-coral-100 px-3 text-sm font-bold hover:-translate-y-0.5"
                                  >
                                    <Icon name="calendar" className="size-4" />
                                    {t("planFor", { name: kidName(kids[i]!, i) })}
                                  </button>
                                ))
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => planFor(item, null)}
                                  aria-label={`${tc("plan")}: ${text.title}`}
                                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-coral-100 px-3 text-sm font-bold hover:-translate-y-0.5"
                                >
                                  <Icon name="calendar" className="size-4" />
                                  {tc("plan")}
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                  {gapKids.length > 0 && d.ideas.length === 0 && <p className="text-sm text-muted">{t("noIdeas")}</p>}
                </li>
              );
            })}
          </ol>
          <p className="text-sm text-muted">{t("privacyNote")}</p>
        </>
      )}
    </div>
  );
}
