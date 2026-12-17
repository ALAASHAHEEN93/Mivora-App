import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPrisma } from "@/data/db/client";
import { topKeys, viewsPerDay } from "@/domain/analytics";
import { formatDayRange } from "@/domain/format";
import { localeNames, type Locale } from "@/i18n/routing";
import { analyticsRows } from "@/server/analytics";
import { isAdmin } from "@/server/listings";
import { getCurrentUser } from "@/server/auth/session";
import { Icon } from "@/components/Icon";
import { Link } from "@/i18n/navigation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const DAYS = 30;

function Table({ title, rows, empty, link, locale }: { locale: string; title: string; rows: { key: string; count: number; label?: string }[]; empty: string; link?: (key: string) => string }) {
  const nf = new Intl.NumberFormat(locale);
  return (
    <section className="flex flex-col gap-2 rounded-3xl bg-surface p-4 shadow-[0_3px_10px_-6px_rgba(42,47,58,0.35)]">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-muted">{empty}</p>
      ) : (
        <table className="w-full text-sm">
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b border-line last:border-0">
                <td className="break-all py-2 pe-3" dir="ltr">
                  {link ? (
                    <Link href={link(r.key)} className="font-bold underline underline-offset-4">
                      {r.label ?? r.key}
                    </Link>
                  ) : (
                    (r.label ?? r.key)
                  )}
                </td>
                <td className="py-2 text-end font-bold tabular-nums">{nf.format(r.count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

/** F-PLAT-08: cookieless daily totals of the last 30 days. Admins only. */
export default async function StatsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.email)) notFound();
  const t = await getTranslations();
  const { rows, range } = await analyticsRows(getPrisma(), user, DAYS);
  const sum = (kind: string) => rows.filter((r) => r.kind === kind).reduce((n, r) => n + r.count, 0);
  const perDay = viewsPerDay(rows, range).reverse().slice(0, 14);
  const nf = new Intl.NumberFormat(locale);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <Link href="/admin" className="inline-flex w-fit items-center gap-1 font-bold text-muted hover:text-ink">
        <Icon name="back" />
        {t("admin.title")}
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-3xl font-bold">{t("admin.statsTitle")}</h1>
        <p className="text-muted">{formatDayRange(range[0]!, range[range.length - 1]!, locale)}</p>
      </header>
      <p className="rounded-2xl bg-teal-100 px-4 py-3 text-sm">{t("admin.statsHint")}</p>

      <dl className="grid grid-cols-2 gap-3">
        <div className="flex flex-col-reverse gap-1 rounded-3xl bg-sun-100 p-4">
          <dt className="text-sm font-bold">{t("admin.statsViews")}</dt>
          <dd className="font-display text-4xl font-bold">{nf.format(sum("view"))}</dd>
        </div>
        <div className="flex flex-col-reverse gap-1 rounded-3xl bg-lav-100 p-4">
          <dt className="text-sm font-bold">{t("admin.statsBookings")}</dt>
          <dd className="font-display text-4xl font-bold">{nf.format(sum("booking"))}</dd>
        </div>
      </dl>

      <div className="grid gap-4 md:grid-cols-2">
        <Table locale={locale} title={t("admin.statsTopPages")} rows={topKeys(rows, "view")} empty={t("admin.statsEmpty")} link={(k) => k} />
        <Table locale={locale} title={t("admin.statsTopBookings")} rows={topKeys(rows, "booking")} empty={t("admin.statsEmpty")} link={(k) => `/aktivitaet/${k}`} />
        <Table
          locale={locale}
          title={t("admin.statsLanguages")}
          rows={topKeys(rows, "lang").map((r) => ({ ...r, label: localeNames[r.key as Locale] ?? r.key }))}
          empty={t("admin.statsEmpty")}
        />
        <Table
          locale={locale}
          title={t("admin.statsPerDay")}
          rows={perDay.map((d) => ({ key: d.day, count: d.count, label: formatDayRange(d.day, d.day, locale) }))}
          empty={t("admin.statsEmpty")}
        />
      </div>
    </div>
  );
}
