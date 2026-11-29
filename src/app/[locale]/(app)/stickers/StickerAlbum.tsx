"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Activity, CategorySlug } from "@/domain/types";
import { CATEGORY_SLUGS } from "@/domain/types";
import { decodePlanned, encodePlanned } from "@/domain/calendar";
import { buildAlbum, datesToConfirm } from "@/domain/stickers";
import { formatSessionStart } from "@/domain/format";
import { pickContent } from "@/domain/localize";
import { childColor } from "@/domain/children";
import { useFamily, usePaths, usePlanned, useStickers } from "@/components/saved-store";
import { PATH_IDS, PROGRESS_PATHS, pathKey, pathProgress } from "@/domain/paths";
import { Sticker } from "@/components/illustrations/Sticker";
import { Mascot } from "@/components/illustrations/Mascot";
import { Icon } from "@/components/Icon";
import { Link } from "@/i18n/navigation";

export function StickerAlbum({ activities, nowIso }: { activities: Activity[]; nowIso: string }) {
  const t = useTranslations("stickers");
  const tc = useTranslations("categories");
  const tf = useTranslations("family");
  const locale = useLocale();
  const now = useMemo(() => new Date(nowIso), [nowIso]);
  const byId = useMemo(() => new Map(activities.map((a) => [a.id, a])), [activities]);

  const { ids: planned } = usePlanned();
  const { ids: stuck, toggle } = useStickers();
  const { children, assignments } = useFamily();
  const { ids: pathKeys, toggle: togglePath } = usePaths();
  const [who, setWho] = useState<string>("all");
  const [fresh, setFresh] = useState<CategorySlug[]>([]);
  const childId = who !== "all" && children.some((c) => c.id === who) ? who : undefined;
  const childrenOf = (key: string) => assignments[key] ?? [];

  const album = buildAlbum(stuck, byId, childrenOf, childId);
  const ask = datesToConfirm(planned, stuck, now).filter((p) => byId.has(p.activityId));
  const total = Object.values(album.counts).reduce((s, n) => s + n, 0);
  const childName = (i: number) => children[i]?.nickname ?? tf("childFallback", { n: i + 1 });

  function stick(key: string) {
    const p = decodePlanned(key);
    const a = p && byId.get(p.activityId);
    toggle(key);
    if (a) setFresh(a.categories);
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="relative flex items-center gap-4 overflow-hidden rounded-[2rem] bg-sun-100 p-5">
        <span aria-hidden="true" className="mv-float grid size-20 shrink-0 place-items-center rounded-full bg-surface shadow-md">
          <Mascot className="size-14" mood={total > 0 ? "wow" : "happy"} />
        </span>
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-bold md:text-4xl">{t("title")}</h1>
          <p>{t("intro")}</p>
          <p className="font-extrabold">{t("count", { count: total })}</p>
        </div>
      </header>

      {children.length > 0 && (
        <div role="group" aria-label={t("whoseAlbum")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
          {[{ id: "all" }, ...children].map((c, i) => {
            const on = (childId ?? "all") === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setWho(c.id)}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 font-bold transition ${on ? "bg-primary text-on-primary shadow-md" : "bg-surface shadow-[0_3px_10px_-6px_rgba(42,47,58,0.35)]"}`}
              >
                {c.id !== "all" && <span aria-hidden="true" className="size-3.5 rounded-full ring-1 ring-[#263847]/40" style={{ background: childColor(i - 1) }} />}
                {c.id === "all" ? t("everyone") : childName(i - 1)}
              </button>
            );
          })}
        </div>
      )}

      {ask.length > 0 && (
        <section aria-labelledby="st-ask" className="flex flex-col gap-3 rounded-[var(--radius-card)] border-2 border-dashed border-accent bg-surface p-4">
          <h2 id="st-ask" className="font-display text-xl font-bold">
            {t("askTitle")}
          </h2>
          <ul className="flex flex-col gap-2">
            {ask.map((p) => {
              const a = byId.get(p.activityId)!;
              const { text, lang } = pickContent(a, locale);
              const key = encodePlanned(p);
              return (
                <li key={key} className="flex flex-wrap items-center gap-3 rounded-2xl bg-bg px-3 py-2">
                  <span className="flex min-w-[10rem] flex-1 flex-col">
                    <span className="font-bold" lang={lang}>
                      {text.title}
                    </span>
                    <span className="text-sm text-muted">{formatSessionStart(p.startsAt, locale)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => stick(key)}
                    aria-label={`${t("stick")}: ${text.title}`}
                    className="mv-btn-3d inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 font-bold text-on-primary"
                  >
                    <Icon name="check" className="size-4" />
                    {t("stick")}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="st-album" className="flex flex-col gap-4">
        <h2 id="st-album" className="font-display text-2xl font-bold">
          {t("albumTitle")}
        </h2>
        <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5">
          {CATEGORY_SLUGS.map((c, i) => {
            const n = album.counts[c];
            return (
              <li key={c} className="flex flex-col items-center gap-2 text-center">
                <Sticker category={c} index={i} earned={n > 0} count={n} fresh={fresh.includes(c)} />
                <span className={`text-sm font-bold ${n > 0 ? "" : "text-muted"}`}>
                  {tc(c)}
                  <span className="sr-only">: {n > 0 ? t("stickerCount", { count: n }) : t("notYet")}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="st-badges" className="flex flex-col gap-3">
        <h2 id="st-badges" className="font-display text-2xl font-bold">
          {t("badgesTitle")}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {album.milestones.map((m) => (
            <li key={m.id} className={`flex items-center gap-3 rounded-2xl p-3 ${m.reached ? "bg-teal-100 ring-2 ring-accent" : "bg-surface"}`}>
              <span aria-hidden="true" className={`grid size-12 shrink-0 place-items-center rounded-full ${m.reached ? "bg-surface" : "border-2 border-dashed border-line"}`}>
                {m.reached ? <Mascot className="size-9" mood="wow" /> : <span className="font-display text-xl font-bold text-muted">?</span>}
              </span>
              <span className="flex flex-col">
                <span className="font-bold">{t(`badge.${m.id}`)}</span>
                <span className="text-sm text-muted">{m.reached ? t("badgeDone") : t(`badgeHow.${m.id}`)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="st-paths" className="flex flex-col gap-3">
        <h2 id="st-paths" className="font-display text-2xl font-bold">
          {t("pathsTitle")}
        </h2>
        <p className="text-muted">{t("pathsIntro")}</p>
        <ul className="flex flex-col gap-3">
          {PATH_IDS.map((path) => {
            const who = childId ?? "all";
            const { reached, done } = pathProgress(pathKeys, who, path);
            return (
              <li key={path} className={`flex flex-col gap-3 rounded-[var(--radius-card)] bg-surface p-4 ${done ? "ring-2 ring-accent" : ""}`}>
                <p className="flex items-center justify-between gap-2 font-bold">
                  {t(`path.${path}.name`)}
                  <span className="text-sm text-muted">
                    {reached.length}/{PROGRESS_PATHS[path].length}
                  </span>
                </p>
                <ol className="flex flex-wrap items-start gap-2">
                  {PROGRESS_PATHS[path].map((step, i) => {
                    const on = reached.includes(step);
                    return (
                      <li key={step} className="flex items-center gap-2">
                        {i > 0 && <span aria-hidden="true" className={`h-1 w-4 rounded-full ${on ? "bg-primary" : "bg-line"}`} />}
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => togglePath(pathKey(who, path, step))}
                          className={`mv-press inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold ${on ? "bg-primary text-on-primary shadow-md" : "border-2 border-dashed border-line text-muted"}`}
                        >
                          <Icon name={on ? "check" : "alert"} className={`size-4 ${on ? "" : "hidden"}`} />
                          {t(`path.${path}.${step}`)}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </li>
            );
          })}
        </ul>
      </section>

      {total === 0 && ask.length === 0 && (
        <p className="rounded-2xl bg-surface px-4 py-3">
          {t("emptyHint")}{" "}
          <Link href="/entdecken" className="font-bold text-accent underline underline-offset-4">
            {t("findSomething")}
          </Link>
        </p>
      )}
      <p className="text-sm text-muted">{t("privacy")}</p>
    </div>
  );
}
