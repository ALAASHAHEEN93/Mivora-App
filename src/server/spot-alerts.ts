import type { PrismaClient } from "@/generated/prisma/client";

/** Open "tell me when a place is free" requests one parent may have at a time. */
export const MAX_OPEN_SPOT_ALERTS = 20;

export type SpotAlertResult = { ok: true } | { ok: false; reason: "invalid" | "notFull" | "limit" };

/**
 * A parent asks to be told when a booked-out date has a free place again. Only for a real,
 * future, booked-out date of a published listing. Asking twice is harmless (one alert).
 */
export async function requestSpotAlert(db: PrismaClient, userId: string, activityId: unknown, startsAtRaw: unknown, now = new Date()): Promise<SpotAlertResult> {
  if (typeof activityId !== "string" || typeof startsAtRaw !== "string" || activityId.length > 60) return { ok: false, reason: "invalid" };
  const startsAt = new Date(startsAtRaw);
  if (Number.isNaN(startsAt.getTime()) || startsAt <= now) return { ok: false, reason: "invalid" };

  const session = await db.session.findFirst({
    where: { activityId, startsAt, activity: { status: "published", expiresAt: { gt: now } } },
    select: { status: true, spotsLeft: true },
  });
  if (!session || session.status === "cancelled") return { ok: false, reason: "invalid" };
  if (session.status !== "full" && session.spotsLeft !== 0) return { ok: false, reason: "notFull" };

  const existing = await db.spotAlert.findUnique({ where: { userId_activityId_startsAt: { userId, activityId, startsAt } } });
  if (existing && !existing.sentAt) return { ok: true };
  const open = await db.spotAlert.count({ where: { userId, sentAt: null, startsAt: { gt: now } } });
  if (open >= MAX_OPEN_SPOT_ALERTS) return { ok: false, reason: "limit" };

  await db.spotAlert.upsert({
    where: { userId_activityId_startsAt: { userId, activityId, startsAt } },
    update: { sentAt: null, createdAt: now },
    create: { userId, activityId, startsAt },
  });
  return { ok: true };
}

/** Removes the parent's own alert (never anyone else's). */
export async function cancelSpotAlert(db: PrismaClient, userId: string, activityId: unknown, startsAtRaw: unknown) {
  if (typeof activityId !== "string" || typeof startsAtRaw !== "string") return false;
  const startsAt = new Date(startsAtRaw);
  if (Number.isNaN(startsAt.getTime())) return false;
  const res = await db.spotAlert.deleteMany({ where: { userId, activityId, startsAt } });
  return res.count > 0;
}

/** Start times (epoch ms) of this parent's open alerts for one listing, to show "we'll tell you". */
export async function openAlertTimes(db: PrismaClient, userId: string, activityId: string, now = new Date()): Promise<Set<number>> {
  const rows = await db.spotAlert.findMany({ where: { userId, activityId, sentAt: null, startsAt: { gt: now } }, select: { startsAt: true } });
  return new Set(rows.map((r) => r.startsAt.getTime()));
}
