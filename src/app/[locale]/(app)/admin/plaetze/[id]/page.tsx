import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Icon } from "@/components/Icon";
import { buttonPrimary } from "@/components/ui";
import { getPrisma } from "@/data/db/client";
import { formatSessionStart, formatTime } from "@/domain/format";
import { isAdmin, listFutureSessions } from "@/server/listings";
import { getCurrentUser } from "@/server/auth/session";
import { availabilityAction } from "../../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

/** Admin-only: free places per date. Freeing a place emails parents who asked to be told. */
export default async function SpotsPage({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ ergebnis?: string }> }) {
  const { locale, id } = await params;
  const { ergebnis } = await searchParams;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.email)) notFound();
  const listing = await listFutureSessions(getPrisma(), user, id);
  if (!listing) notFound();
  const t = await getTranslations();
  const field = "min-h-11 w-24 rounded-xl border-2 border-line bg-surface px-3 font-semibold focus:border-accent focus:outline-none";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <Link href="/admin?tab=alle" className="inline-flex w-fit items-center gap-1 font-bold text-muted">
        <Icon name="back" />
        {t("admin.title")}
      </Link>
      <h1 className="font-display text-3xl font-bold">{t("admin.spotsTitle")}</h1>
      <p className="font-bold" lang="de">
        {listing.translations[0]?.title}
      </p>
      <p className="rounded-2xl bg-sun-100 px-4 py-3 text-sm">{t("admin.spotsHint")}</p>
      {ergebnis && (
        <p role="status" className={`rounded-2xl px-4 py-3 font-bold ${ergebnis === "gespeichert" ? "bg-teal-100" : "bg-coral-100"}`}>
          {ergebnis === "gespeichert" ? t("admin.spotsSaved") : t("admin.spotsNothing")}
        </p>
      )}
      {listing.sessions.length === 0 ? (
        <p className="text-muted">{t("admin.spotsNone")}</p>
      ) : (
        <form action={availabilityAction} className="flex flex-col gap-3">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="id" value={listing.id} />
          <ul className="flex flex-col gap-2">
            {listing.sessions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface px-4 py-3 shadow-[0_4px_14px_-8px_rgba(42,47,58,0.35)]">
                <input type="hidden" name="sessionId" value={s.id} />
                <span className="min-w-48 font-bold">
                  {formatSessionStart(s.startsAt.toISOString(), locale)} – {formatTime(s.endsAt.toISOString(), locale)}
                </span>
                <label className="flex items-center gap-2 text-sm font-bold">
                  {t("admin.spotsLeftLabel")}
                  <input name={`spots-${s.id}`} type="number" inputMode="numeric" min={0} max={9999} defaultValue={s.spotsLeft ?? ""} className={field} />
                </label>
                <label className="flex items-center gap-2 text-sm font-bold">
                  <input type="checkbox" name={`full-${s.id}`} value="yes" defaultChecked={s.status === "full"} className="size-5 accent-[var(--kw-primary)]" />
                  {t("admin.spotsFull")}
                </label>
              </li>
            ))}
          </ul>
          <button type="submit" className={`${buttonPrimary} w-fit`}>
            {t("admin.spotsSave")}
          </button>
        </form>
      )}
    </div>
  );
}
