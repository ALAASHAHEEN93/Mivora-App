import { readFileSync } from "node:fs";
import path from "node:path";
import { createTranslator } from "next-intl";
import type { PrismaClient } from "@/generated/prisma/client";
import { mergeMessages } from "@/i18n/merge";
import { routing } from "@/i18n/routing";
import { decodePlanned } from "@/domain/calendar";
import { addDays, berlinDate } from "@/domain/time";
import { formatDayRange, formatSessionStart, formatTime } from "@/domain/format";
import { pickContent } from "@/domain/localize";
import { dueOccasions, NRW_SCHOOL_BREAKS, type Occasion } from "@/domain/occasions";
import { occasionSuggestions } from "@/domain/suggestions";
import type { Activity } from "@/domain/types";
import { RECHECK_AFTER_DAYS } from "@/domain/freshness";
import { RETENTION_DAYS } from "@/domain/analytics";

export type OutgoingMail = { to: string; subject: string; text: string };
export type Send = (mail: OutgoingMail) => Promise<void>;

export { RECHECK_AFTER_DAYS };
const DAY = 24 * 60 * 60 * 1000;

/** Translator for emails sent outside a web request (German fallback, like the app). */
function translator(locale: string, namespace: string) {
  const safe = (routing.locales as readonly string[]).includes(locale) ? locale : "de";
  const load = (l: string) => JSON.parse(readFileSync(path.join(process.cwd(), "messages", `${l}.json`), "utf8"));
  const messages = safe === "de" ? load("de") : mergeMessages(load("de"), load(safe));
  return createTranslator({ locale: safe, messages, namespace: namespace as never }) as unknown as (key: string, values?: Record<string, string | number>) => string;
}

/**
 * Evening-before reminders: one email per parent listing tomorrow's planned activities
 * (Berlin date), with which child goes. Each planned item is reminded once.
 */
export async function sendTomorrowReminders(db: PrismaClient, send: Send, appUrl: string, now = new Date()) {
  const tomorrow = addDays(berlinDate(now), 1);
  const items = await db.plannedItem.findMany({
    where: {
      reminderSentAt: null,
      startsAt: { gte: new Date(now.getTime()), lte: new Date(now.getTime() + 2 * DAY) },
      user: { remindersEnabled: true },
    },
    include: { user: { select: { id: true, email: true, locale: true, children: { select: { id: true, nickname: true } } } } },
    orderBy: { startsAt: "asc" },
  });
  const due = items.filter((i) => berlinDate(i.startsAt) === tomorrow);
  const byUser = new Map<string, typeof due>();
  for (const i of due) byUser.set(i.userId, [...(byUser.get(i.userId) ?? []), i]);

  let sent = 0;
  for (const list of byUser.values()) {
    const user = list[0]!.user;
    const t = translator(user.locale, "reminderEmail");
    const titles = await db.activityTranslation.findMany({
      where: { activityId: { in: list.map((i) => i.activityId) }, locale: { in: [user.locale, "de"] } },
    });
    const lines = list.map((i) => {
      const title = titles.find((x) => x.activityId === i.activityId && x.locale === user.locale)?.title ?? titles.find((x) => x.activityId === i.activityId)?.title ?? "";
      const plan = decodePlanned(i.key);
      const kids = i.childIds.map((id) => user.children.find((c) => c.id === id)?.nickname).filter(Boolean).join(", ");
      const time = plan ? `${formatTime(plan.startsAt, user.locale)}–${formatTime(plan.endsAt, user.locale)}` : "";
      return `• ${time} ${title}${kids ? ` (${kids})` : ""}`;
    });
    await send({
      to: user.email,
      subject: t("subject", { count: list.length }),
      text: [t("intro"), "", ...lines, "", t("link", { url: `${appUrl}/${user.locale}/meine-woche` }), "", t("optOut"), "– Mivora"].join("\n"),
    });
    await db.plannedItem.updateMany({ where: { id: { in: list.map((i) => i.id) } }, data: { reminderSentAt: now } });
    sent++;
  }
  return sent;
}

/**
 * "Is your listing still current?": published provider listings not confirmed for 30 days
 * get one email (again at most weekly). Confirming happens in "Meine Angebote".
 */
export async function sendRecheckRequests(db: PrismaClient, send: Send, appUrl: string, now = new Date()) {
  const stale = await db.activity.findMany({
    where: {
      status: "published",
      sourceType: "provider",
      expiresAt: { gt: now },
      lastVerifiedAt: { lt: new Date(now.getTime() - RECHECK_AFTER_DAYS * DAY) },
      OR: [{ recheckSentAt: null }, { recheckSentAt: { lt: new Date(now.getTime() - 7 * DAY) } }],
      submittedBy: { isNot: null },
    },
    include: { submittedBy: { select: { email: true, locale: true } }, translations: { where: { locale: "de" }, select: { title: true } } },
  });
  for (const a of stale) {
    const t = translator(a.submittedBy!.locale, "recheckEmail");
    const title = a.translations[0]?.title ?? "";
    await send({
      to: a.submittedBy!.email,
      subject: t("subject", { title }),
      text: [t("intro", { title }), "", t("action", { url: `${appUrl}/${a.submittedBy!.locale}/admin` }), "", t("why"), "– Mivora"].join("\n"),
    });
    await db.activity.update({ where: { id: a.id }, data: { recheckSentAt: now } });
  }
  return stale.length;
}

/**
 * Holiday ideas (opt-in): about a week before Christmas, carnival, St. Martin, a school
 * break … parents who switched it on get up to 5 activities in that window that fit their
 * children. Each occasion once per family, at most one such email a week, never an empty one.
 */
export async function sendOccasionSuggestions(
  db: PrismaClient,
  send: Send,
  appUrl: string,
  activities: Activity[],
  now = new Date(),
  breaks = NRW_SCHOOL_BREAKS,
) {
  const due = dueOccasions(berlinDate(now), breaks);
  if (due.length === 0) return 0;
  const users = await db.user.findMany({
    where: { occasionEmailsSince: { not: null } },
    select: {
      id: true,
      email: true,
      locale: true,
      children: { select: { birthYear: true, interests: true } },
      occasionNotices: {
        where: { OR: [{ occasionKey: { in: due.map((o) => o.key) } }, { sentAt: { gt: new Date(now.getTime() - 7 * DAY) } }] },
        select: { occasionKey: true, sentAt: true },
      },
    },
  });

  let sent = 0;
  for (const user of users) {
    if (user.occasionNotices.some((n) => n.sentAt.getTime() > now.getTime() - 7 * DAY)) continue;
    const done = new Set(user.occasionNotices.map((n) => n.occasionKey));
    let pick: { occasion: Occasion; ideas: ReturnType<typeof occasionSuggestions> } | null = null;
    for (const occasion of due) {
      if (done.has(occasion.key)) continue;
      const ideas = occasionSuggestions(activities, occasion, user.children, now);
      if (ideas.length) {
        pick = { occasion, ideas };
        break;
      }
    }
    if (!pick) continue;

    const t = translator(user.locale, "occasionEmail");
    const lines = pick.ideas.map(({ activity, sessions }) => {
      const title = pickContent(activity, user.locale).text.title;
      return `• ${formatSessionStart(sessions[0]!.startsAt, user.locale)}: ${title} (${activity.venue.district})\n  ${appUrl}/${user.locale}/aktivitaet/${activity.slug}`;
    });
    await send({
      to: user.email,
      subject: t(`subject.${pick.occasion.id}`),
      text: [
        t("intro", { dates: formatDayRange(pick.occasion.from, pick.occasion.to, user.locale) }),
        "",
        ...lines,
        "",
        t("more", { url: `${appUrl}/${user.locale}/entdecken` }),
        "",
        t("optOut", { url: `${appUrl}/${user.locale}/profil` }),
        "– Mivora",
      ].join("\n"),
    });
    await db.occasionNotice.create({ data: { userId: user.id, occasionKey: pick.occasion.key, sentAt: now } });
    sent++;
  }
  return sent;
}

/**
 * "A place is free again": parents who asked about a booked-out date get one email as soon as
 * the provider (or an admin) marks it as having places. Alerts for dates that are over or
 * cancelled are deleted; nothing about the parent is sent to the provider.
 */
export async function sendSpotAlerts(db: PrismaClient, send: Send, appUrl: string, now = new Date()) {
  await db.spotAlert.deleteMany({ where: { startsAt: { lte: now } } });
  const alerts = await db.spotAlert.findMany({
    where: { sentAt: null },
    include: { user: { select: { email: true, locale: true } } },
    orderBy: { createdAt: "asc" },
  });
  let sent = 0;
  for (const alert of alerts) {
    const session = await db.session.findFirst({
      where: { activityId: alert.activityId, startsAt: alert.startsAt },
      select: { status: true, spotsLeft: true, activity: { select: { slug: true, status: true, expiresAt: true, translations: { select: { locale: true, title: true } } } } },
    });
    const live = session && session.activity.status === "published" && session.activity.expiresAt > now && session.status !== "cancelled";
    if (!live) {
      await db.spotAlert.delete({ where: { id: alert.id } });
      continue;
    }
    if (session.status === "full" || session.spotsLeft === 0) continue;

    const { locale, email } = alert.user;
    const t = translator(locale, "spotEmail");
    const titles = session.activity.translations;
    const title = titles.find((x) => x.locale === locale)?.title ?? titles.find((x) => x.locale === "de")?.title ?? titles[0]?.title ?? "";
    const when = formatSessionStart(alert.startsAt.toISOString(), locale);
    await send({
      to: email,
      subject: t("subject", { title }),
      text: [t("intro", { title, date: when }), "", t("link", { url: `${appUrl}/${locale}/aktivitaet/${session.activity.slug}` }), "", t("note"), "– Mivora"].join("\n"),
    });
    await db.spotAlert.update({ where: { id: alert.id }, data: { sentAt: now } });
    sent++;
  }
  return sent;
}

/** Provider confirms their listing is still current (own listings only). */
export async function confirmListing(db: PrismaClient, userId: string, activityId: string, now = new Date()) {
  const res = await db.activity.updateMany({ where: { id: activityId, submittedById: userId, status: "published" }, data: { lastVerifiedAt: now, recheckSentAt: null } });
  if (res.count === 1) await db.auditLog.create({ data: { activityId, actorId: userId, action: "confirmed_current" } });
  return res.count === 1;
}

export function isStale(lastVerifiedAt: Date, now = new Date()) {
  return now.getTime() - lastVerifiedAt.getTime() > RECHECK_AFTER_DAYS * DAY;
}

/** Cookieless analytics keep daily totals for RETENTION_DAYS only (ADR-0006). */
export async function pruneDailyCounts(db: PrismaClient, now = new Date()) {
  const cutoff = addDays(berlinDate(now), -RETENTION_DAYS);
  const res = await db.dailyCount.deleteMany({ where: { day: { lt: cutoff } } });
  return res.count;
}
