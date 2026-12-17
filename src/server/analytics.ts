import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import type { DailyRow, Hit } from "@/domain/analytics";
import { addDays, berlinDate } from "@/domain/time";
import { isAdmin } from "./listings";

/** Adds one to each hit's daily total. Nothing else about the visit is stored. */
export async function recordHits(db: PrismaClient, hits: readonly Hit[], now = new Date()) {
  const day = berlinDate(now);
  await Promise.all(
    hits.map((h) =>
      db.dailyCount.upsert({
        where: { day_kind_key: { day, kind: h.kind, key: h.key } },
        create: { day, kind: h.kind, key: h.key, count: 1 },
        update: { count: { increment: 1 } },
      }),
    ),
  );
}

/** Daily totals of the last `days` days (including today), for the admin statistics page. */
export async function analyticsRows(db: PrismaClient, actor: { email: string }, days = 30, now = new Date()) {
  if (!isAdmin(actor.email)) throw new Error("forbidden");
  const today = berlinDate(now);
  const from = addDays(today, -(days - 1));
  const rows: DailyRow[] = await db.dailyCount.findMany({ where: { day: { gte: from } }, orderBy: { day: "asc" } });
  const range = Array.from({ length: days }, (_, i) => addDays(from, i));
  return { rows, range };
}
