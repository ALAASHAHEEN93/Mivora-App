"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Activity } from "@/domain/types";
import { upcomingSessions } from "@/domain/filters";
import { isBookedOut } from "@/domain/availability";
import { formatSessionStart } from "@/domain/format";
import { pickContent } from "@/domain/localize";
import { childColor } from "@/domain/children";
import { MAX_OPTIONS, MAX_VOTERS, MIN_OPTIONS, tally } from "@/domain/vote";
import { useSavedIds } from "@/components/saved-store";
import { ListingPicture } from "@/components/ListingPicture";
import { PlanButton } from "@/components/PlanButton";
import { Mascot } from "@/components/illustrations/Mascot";
import { Icon } from "@/components/Icon";
import { Link } from "@/i18n/navigation";

type Kid = { id: string; name: string | null; age: number | null };
type Phase = { step: "setup" } | { step: "handoff"; voter: number } | { step: "vote"; voter: number } | { step: "thanks"; voter: number } | { step: "result" };

export function FamilyVote({ activities, ideaIds, nowIso, kids }: { activities: Activity[]; ideaIds: string[]; nowIso: string; kids: Kid[] }) {
  const t = useTranslations("vote");
  const locale = useLocale();
  const now = useMemo(() => new Date(nowIso), [nowIso]);
  const byId = useMemo(() => new Map(activities.map((a) => [a.id, a])), [activities]);
  const { ids: saved } = useSavedIds();

  const nextSession = (a: Activity) => upcomingSessions(a, now).find((s) => !isBookedOut(s));
  const savedOptions = saved.map((id) => byId.get(id)).filter((a): a is Activity => !!a && !!nextSession(a));
  const ideaOptions = ideaIds.map((id) => byId.get(id)).filter((a): a is Activity => !!a && !!nextSession(a) && !saved.includes(a.id));

  const [picked, setPicked] = useState<string[]>([]);
  const [voterCount, setVoterCount] = useState(Math.max(2, Math.min(MAX_VOTERS, kids.length || 2)));
  const [phase, setPhase] = useState<Phase>({ step: "setup" });
  const [votes, setVotes] = useState<number[]>([]);

  const options = picked.map((id) => byId.get(id)!).filter(Boolean);
  const voters = kids.length > 0 ? kids.slice(0, MAX_VOTERS) : Array.from({ length: voterCount }, (_, i) => ({ id: `v${i}`, name: null, age: null }) as Kid);
  const voterName = (i: number) => {
    const k = voters[i]!;
    return k.name ?? (k.age !== null ? t("kidAge", { age: k.age }) : t("kidN", { n: i + 1 }));
  };

  function toggle(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < MAX_OPTIONS ? [...p, id] : p));
  }
  function start() {
    setVotes([]);
    setPhase({ step: "handoff", voter: 0 });
  }
  function vote(option: number, voter: number) {
    setVotes((v) => [...v, option]);
    setPhase({ step: "thanks", voter });
  }
  function afterThanks(voter: number) {
    setPhase(voter + 1 < voters.length ? { step: "handoff", voter: voter + 1 } : { step: "result" });
  }

  const renderOption = ({ a, on, onClick, label }: { a: Activity; on: boolean; onClick: () => void; label: string }) => {
    const { text, lang } = pickContent(a, locale);
    const s = nextSession(a)!;
    return (
      <button
        key={a.id}
        type="button"
        aria-pressed={on}
        aria-label={label}
        onClick={onClick}
        className={`mv-press flex items-stretch overflow-hidden rounded-3xl bg-surface text-start shadow-[0_8px_24px_-14px_rgba(42,47,58,0.45)] ${on ? "ring-4 ring-primary" : ""}`}
      >
        <ListingPicture activity={a} sizes="112px" className="aspect-square w-24 shrink-0" />
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-4 py-3">
          <span lang={lang} className="font-display text-lg font-bold leading-tight">
            {text.title}
          </span>
          <span className="text-sm text-muted">
            {formatSessionStart(s.startsAt, locale)} · {a.venue.district}
          </span>
        </span>
        {on && (
          <span className="grid place-items-center pe-4 text-accent">
            <Icon name="check" className="size-6" />
          </span>
        )}
      </button>
    );
  };

  // ---------- Setup (parent) ----------
  if (phase.step === "setup") {
    const ready = picked.length >= MIN_OPTIONS;
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <header className="flex items-center gap-4 rounded-[2rem] bg-lav-100 p-5">
          <span aria-hidden="true" className="mv-float grid size-16 shrink-0 place-items-center rounded-full bg-surface shadow-md">
            <Mascot className="size-12" mood="wow" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-bold">{t("title")}</h1>
            <p>{t("intro")}</p>
          </div>
        </header>

        <section aria-labelledby="vote-pick" className="flex flex-col gap-3">
          <h2 id="vote-pick" className="font-display text-xl font-bold">
            {t("pickTitle", { max: MAX_OPTIONS })}
          </h2>
          {savedOptions.length > 0 && <p className="text-sm font-bold text-muted">{t("fromSaved")}</p>}
          <div className="flex flex-col gap-3">
            {savedOptions.map((a) => renderOption({ a, on: picked.includes(a.id), onClick: () => toggle(a.id), label: pickContent(a, locale).text.title }))}
          </div>
          {ideaOptions.length > 0 && <p className="text-sm font-bold text-muted">{t("fromIdeas")}</p>}
          <div className="flex flex-col gap-3">
            {ideaOptions.map((a) => renderOption({ a, on: picked.includes(a.id), onClick: () => toggle(a.id), label: pickContent(a, locale).text.title }))}
          </div>
          {savedOptions.length + ideaOptions.length < MIN_OPTIONS && (
            <p className="rounded-2xl bg-sun-100 px-4 py-3">
              {t("notEnough")}{" "}
              <Link href="/entdecken" className="font-bold underline underline-offset-4">
                {t("findSome")}
              </Link>
            </p>
          )}
        </section>

        <section aria-labelledby="vote-who" className="flex flex-col gap-3">
          <h2 id="vote-who" className="font-display text-xl font-bold">
            {t("whoTitle")}
          </h2>
          {kids.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {voters.map((k, i) => (
                <li key={k.id} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-4 font-bold shadow-[0_3px_10px_-6px_rgba(42,47,58,0.35)]">
                  <span aria-hidden="true" className="size-3.5 rounded-full ring-1 ring-[#263847]/40" style={{ background: childColor(i) }} />
                  {voterName(i)}
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setVoterCount((n) => Math.max(1, n - 1))} aria-label={t("fewer")} className="grid size-12 place-items-center rounded-full bg-surface text-2xl font-bold shadow">
                −
              </button>
              <span className="min-w-24 text-center text-xl font-extrabold">{t("voters", { count: voterCount })}</span>
              <button type="button" onClick={() => setVoterCount((n) => Math.min(MAX_VOTERS, n + 1))} aria-label={t("more")} className="grid size-12 place-items-center rounded-full bg-surface text-2xl font-bold shadow">
                +
              </button>
            </div>
          )}
        </section>

        <button type="button" disabled={!ready} onClick={start} className="mv-btn-3d inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-primary px-6 text-lg font-bold text-on-primary disabled:opacity-50">
          {t("start")}
        </button>
        <p className="text-sm text-muted">{t("privacy")}</p>
      </div>
    );
  }

  // ---------- Pass the phone ----------
  if (phase.step === "handoff" || phase.step === "thanks") {
    const thanks = phase.step === "thanks";
    const name = voterName(phase.voter);
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-6 text-center">
        <span aria-hidden="true" key={phase.step + phase.voter} className="mv-pop-in grid size-32 place-items-center rounded-full bg-sun-100 shadow-md">
          <Mascot className="size-24" mood={thanks ? "wow" : "happy"} />
        </span>
        <h1 aria-live="polite" className="font-display text-3xl font-bold">
          {thanks ? t("thanks", { name }) : t("turn", { name })}
        </h1>
        <p className="text-lg">{thanks ? (phase.voter + 1 < voters.length ? t("passOn") : t("allDone")) : t("othersLookAway")}</p>
        <button
          type="button"
          onClick={() => (thanks ? afterThanks(phase.voter) : setPhase({ step: "vote", voter: phase.voter }))}
          className="mv-btn-3d inline-flex min-h-14 items-center gap-2 rounded-full bg-primary px-8 text-lg font-bold text-on-primary"
        >
          {thanks ? (phase.voter + 1 < voters.length ? t("nextVoter", { name: voterName(phase.voter + 1) }) : t("showResult")) : t("ready")}
        </button>
      </div>
    );
  }

  // ---------- Secret vote ----------
  if (phase.step === "vote") {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-5">
        <h1 className="text-center font-display text-3xl font-bold">{t("question", { name: voterName(phase.voter) })}</h1>
        <div className="flex flex-col gap-4">
          {options.map((a, i) => renderOption({ a, on: false, onClick: () => vote(i, phase.voter), label: `${t("voteFor")}: ${pickContent(a, locale).text.title}` }))}
        </div>
      </div>
    );
  }

  // ---------- Result ----------
  const { counts, winners } = tally(votes, options.length);
  const tie = winners.length > 1;
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header className="flex flex-col items-center gap-3 text-center">
        <span aria-hidden="true" className="mv-pop-in grid size-28 place-items-center rounded-full bg-sun-100 shadow-md">
          <Mascot className="size-20" mood="wow" />
        </span>
        <h1 aria-live="polite" className="font-display text-3xl font-bold">
          {tie ? t("tie") : t("winner")}
        </h1>
        {tie && <p>{t("tieHint")}</p>}
      </header>
      <ol className="flex flex-col gap-4">
        {options
          .map((a, i) => ({ a, i }))
          .sort((x, y) => counts[y.i]! - counts[x.i]!)
          .map(({ a, i }, rank) => {
            const s = nextSession(a)!;
            const { text, lang } = pickContent(a, locale);
            const won = winners.includes(i);
            return (
              <li
                key={a.id}
                className={`mv-pop-in flex flex-col gap-3 rounded-3xl bg-surface p-4 shadow-[0_8px_24px_-14px_rgba(42,47,58,0.45)] ${won ? "ring-4 ring-primary" : "opacity-80"}`}
                style={{ "--i": rank } as React.CSSProperties}
              >
                <div className="flex items-center gap-3">
                  <ListingPicture activity={a} sizes="80px" className="aspect-square w-20 shrink-0 rounded-2xl" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link href={`/aktivitaet/${a.slug}`} lang={lang} className="font-display text-lg font-bold leading-tight hover:underline">
                      {text.title}
                    </Link>
                    <span className="text-sm text-muted">{formatSessionStart(s.startsAt, locale)}</span>
                    <span className="mt-1 font-extrabold" aria-label={t("votesCount", { count: counts[i]! })}>
                      {"★".repeat(counts[i]!) || "–"}
                    </span>
                  </div>
                </div>
                {won && (
                  <div className="flex justify-end">
                    <PlanButton item={{ activityId: a.id, startsAt: s.startsAt, endsAt: s.endsAt }} label={text.title} />
                  </div>
                )}
              </li>
            );
          })}
      </ol>
      <button type="button" onClick={() => setPhase({ step: "setup" })} className="inline-flex min-h-12 w-fit items-center gap-2 self-center rounded-full bg-surface px-5 font-bold shadow">
        <Icon name="shuffle" className="size-5" />
        {t("again")}
      </button>
    </div>
  );
}
