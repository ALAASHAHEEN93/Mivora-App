import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { activityRepository } from "@/data/repository";
import { formatDate, formatSessionStart, formatTime } from "@/domain/format";
import { languageName, pickContent } from "@/domain/localize";
import { districtSlug } from "@/domain/landing";
import { ListingPicture } from "@/components/ListingPicture";
import { PriceTag } from "@/components/PriceTag";
import { SaveButton } from "@/components/SaveButton";
import { ShareButton } from "@/components/ShareButton";
import { PlanButton } from "@/components/PlanButton";
import { Icon } from "@/components/Icon";
import { Mascot } from "@/components/illustrations/Mascot";
import { Link } from "@/i18n/navigation";
import { buttonPrimary } from "@/components/ui";
import { ReportProblem } from "@/components/ReportProblem";
import { InquiryForm } from "@/components/InquiryForm";
import { SpotBadge } from "@/components/SpotBadge";
import { availability } from "@/domain/availability";
import { accountsAvailable, getCurrentUser } from "@/server/auth/session";
import { openAlertTimes } from "@/server/spot-alerts";
import { getPrisma } from "@/data/db/client";
import { spotAlertAction } from "./actions";

export const revalidate = 300;

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const result = await activityRepository.findVisibleBySlug(slug);
  if (!result) return {};
  const { text } = pickContent(result.activity, locale);
  return { title: text.title, description: text.summary };
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-line py-3 last:border-0">
      <dt className="text-sm font-bold text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default async function ActivityPage({ params, searchParams }: { params: Params; searchParams: Promise<{ neu?: string; meldung?: string; anfrage?: string; termin?: string; platz?: string }> }) {
  const { locale, slug } = await params;
  const { neu, meldung, anfrage, termin, platz } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations();
  const result = await activityRepository.findVisibleBySlug(slug);
  if (!result) notFound();

  const { activity, sessions } = result;
  const { text, lang, isFallback } = pickContent(activity, locale);
  // An invite link (?termin=…) points at one date: highlight it and make sure it is listed.
  const invitedAt = termin && termin.length <= 40 && !Number.isNaN(Date.parse(termin)) ? Date.parse(termin) : null;
  const invited = invitedAt !== null ? sessions.find((s) => Date.parse(s.startsAt) === invitedAt) : undefined;
  const firstFour = sessions.slice(0, 4);
  const shown = invited && !firstFour.includes(invited) ? [...firstFour.slice(0, 3), invited] : firstFour;
  const more = sessions.length - shown.length;
  const user = await getCurrentUser();
  const alertTimes = user && accountsAvailable() && activity.source.type !== "demo" ? await openAlertTimes(getPrisma(), user.id, activity.id) : new Set<number>();
  const { venue } = activity;
  // Provider listings only store the district centre, so search the street address instead.
  const mapUrl =
    activity.source.type === "provider"
      ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${venue.street}, ${venue.postalCode} ${venue.city}`)}`
      : `https://www.openstreetmap.org/?mlat=${venue.lat}&mlon=${venue.lng}#map=17/${venue.lat}/${venue.lng}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: text.title,
    description: text.summary,
    startDate: sessions[0]!.startsAt,
    endDate: sessions[0]!.endsAt,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: venue.name,
      address: { "@type": "PostalAddress", streetAddress: venue.street, postalCode: venue.postalCode, addressLocality: venue.city },
    },
    organizer: { "@type": "Organization", name: activity.provider.name },
    typicalAgeRange: `${activity.ageMin}-${activity.ageMax}`,
    isAccessibleForFree: activity.price.kind === "free",
  };

  return (
    <article className="mx-auto flex max-w-4xl flex-col gap-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <Link href="/entdecken" className="inline-flex w-fit items-center gap-1 font-bold text-muted hover:text-ink">
        <Icon name="back" />
        {t("activity.back")}
      </Link>

      <div className="overflow-hidden rounded-[2rem] shadow-[0_14px_36px_-16px_rgba(42,47,58,0.45)]">
        <ListingPicture activity={activity} priority sizes="(min-width: 1024px) 64rem, 100vw" className="aspect-[16/9] w-full" />
      </div>

      {neu && (
        <p role="status" className="rounded-2xl bg-sun-100 px-4 py-3 font-bold">
          {t("provider.publishedNow")}
        </p>
      )}

      <header className="flex flex-col gap-3">
        <ul className="flex flex-wrap gap-2 text-sm font-bold">
          <li className="rounded-full bg-sun-100 px-3 py-1">{t("common.ageRange", { min: activity.ageMin, max: activity.ageMax })}</li>
          {activity.categories.map((c) => (
            <li key={c} className="rounded-full bg-lav-100 px-3 py-1">
              {t(`categories.${c}`)}
            </li>
          ))}
          <li className="rounded-full bg-teal-100 px-3 py-1">{t(`setting.${activity.setting}`)}</li>
        </ul>
        <h1 lang={lang} className="font-display text-3xl font-bold leading-tight md:text-5xl">
          {text.title}
        </h1>
        <p lang={lang} className="text-lg text-muted">
          {text.summary}
        </p>
        {isFallback && (
          <p className="rounded-xl bg-sun-100 px-3 py-2 text-sm">
            {t("activity.notTranslated")} {t("activity.originalLanguage", { language: languageName(lang, locale) })}
          </p>
        )}
      </header>

      <div className="grid gap-6 md:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="dates">
            <h2 id="dates" className="mb-2 scroll-mt-24 font-display text-2xl font-bold">
              {t("activity.nextDates")}
            </h2>
            <span id="termine" className="block scroll-mt-24" />
            {invited && (
              <p role="status" className="mb-3 flex items-start gap-2 rounded-2xl bg-lav-100 px-4 py-3 font-bold">
                <Icon name="invite" className="mt-0.5 size-5 shrink-0" />
                {t("activity.invitedBanner", { date: formatSessionStart(invited.startsAt, locale) })}
              </p>
            )}
            {platz && (
              <p role="status" className={`mb-3 rounded-2xl px-4 py-3 font-bold ${platz === "ok" || platz === "geloescht" ? "bg-teal-100" : "bg-sun-100"}`}>
                {t(`activity.spotStatus.${["ok", "geloescht", "aus", "limit", "frei"].includes(platz) ? platz : "fehler"}`)}
              </p>
            )}
            <ul className="flex flex-col gap-2">
              {shown.map((s) => {
                const state = availability(s);
                const label = `${text.title}, ${formatSessionStart(s.startsAt, locale)}`;
                const waiting = alertTimes.has(Date.parse(s.startsAt));
                return (
                  <li
                    key={s.id}
                    className={`flex flex-wrap items-center gap-2 rounded-2xl bg-surface px-4 py-3 shadow-[0_4px_14px_-8px_rgba(42,47,58,0.35)] ${s === invited ? "ring-4 ring-lav-500" : ""}`}
                  >
                    <Icon name="calendar" className="size-5 shrink-0 text-accent" />
                    <time dateTime={s.startsAt} className="font-bold">
                      {formatSessionStart(s.startsAt, locale)}
                    </time>
                    <span className="text-muted">– {formatTime(s.endsAt, locale)}</span>
                    <SpotBadge state={state} />
                    <span className="ms-auto flex items-center gap-2">
                      <ShareButton
                        compact
                        title={text.title}
                        label={t("activity.inviteFriends")}
                        text={t("activity.inviteText", { title: text.title, date: formatSessionStart(s.startsAt, locale) })}
                        query={`termin=${encodeURIComponent(s.startsAt)}`}
                      />
                      {state.kind === "full" ? (
                        <form action={spotAlertAction}>
                          <input type="hidden" name="locale" value={locale} />
                          <input type="hidden" name="slug" value={activity.slug} />
                          <input type="hidden" name="activityId" value={activity.id} />
                          <input type="hidden" name="startsAt" value={s.startsAt} />
                          <input type="hidden" name="op" value={waiting ? "cancel" : "add"} />
                          <button
                            type="submit"
                            aria-label={`${waiting ? t("activity.spotAlertOn") : t("activity.spotAlert")}: ${label}`}
                            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold ${waiting ? "bg-primary text-on-primary" : "bg-sun-100 text-ink hover:-translate-y-0.5"}`}
                          >
                            <Icon name={waiting ? "check" : "bell"} className="size-4" />
                            {waiting ? t("activity.spotAlertOn") : t("activity.spotAlert")}
                          </button>
                        </form>
                      ) : (
                        <PlanButton item={{ activityId: activity.id, startsAt: s.startsAt, endsAt: s.endsAt }} label={label} />
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            {more > 0 && <p className="mt-2 text-sm text-muted">{t("activity.moreDates", { count: more })}</p>}
          </section>

          <Link
            href={`/aktivitaet/${activity.slug}/vorbereiten`}
            className="mv-press flex items-center gap-4 rounded-[1.75rem] bg-lav-100 p-4 shadow-[0_4px_14px_-8px_rgba(42,47,58,0.35)]"
          >
            <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-surface">
              <Mascot className="size-10" mood="wow" />
            </span>
            <span className="flex flex-col">
              <span className="font-display text-lg font-bold">{t("prep.cta")}</span>
              <span className="text-sm">{t("prep.ctaHint")}</span>
            </span>
            <Icon name="forward" className="ms-auto size-5 shrink-0" />
          </Link>

          <section aria-labelledby="about">
            <h2 id="about" className="mb-2 font-display text-2xl font-bold">
              {t("activity.about")}
            </h2>
            <p lang={lang} className="whitespace-pre-line">
              {text.description}
            </p>
          </section>

          {activity.bring.length > 0 && (
            <section aria-labelledby="bring" className="rounded-3xl bg-sun-100 p-5">
              <h2 id="bring" className="mb-2 font-display text-2xl font-bold">
                {t("activity.bringLabel")}
              </h2>
              <ul className="flex flex-wrap gap-2">
                {activity.bring.map((b) => (
                  <li key={b} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 font-bold">
                    <Icon name="check" className="size-4 text-accent" />
                    {t(`bring.${b}`)}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm">{t("activity.accessProvider")}</p>
            </section>
          )}

          <section aria-labelledby="cancel">
            <h2 id="cancel" className="mb-2 font-display text-2xl font-bold">
              {t("activity.cancellation")}
            </h2>
            <p lang={text.cancellation ? lang : activity.originalLocale}>{text.cancellation ?? activity.cancellationPolicy}</p>
          </section>

          <p className="text-sm text-muted">
            {t("activity.source")}: {activity.source.type === "demo" ? t("activity.sourceDemo") : activity.source.type === "provider" ? t("activity.sourceProvider") : activity.source.reference} ·{" "}
            {t("activity.lastChecked", { date: formatDate(activity.lastVerifiedAt, locale) })}
            {activity.photo && (
              <>
                {" · "}
                {activity.photo.sourceUrl ? (
                  <a href={activity.photo.sourceUrl} rel="noopener noreferrer" target="_blank" className="underline hover:text-ink">
                    {t("activity.photoCredit", { name: activity.photo.credit })}
                  </a>
                ) : (
                  t("activity.photoByProvider", { name: activity.photo.credit })
                )}
              </>
            )}
          </p>

          {activity.bookingMode !== "external_link" && (
            <InquiryForm activityId={activity.id} slug={activity.slug} locale={locale} sessions={shown} isDemo={activity.source.type === "demo"} status={anfrage} />
          )}

          <ReportProblem activityId={activity.id} slug={activity.slug} locale={locale} status={meldung} />
        </div>

        <aside className="flex flex-col gap-4 md:sticky md:top-24 md:self-start">
          <dl className="rounded-[var(--radius-card)] border border-line bg-surface px-4">
            <Fact label={t("activity.priceLabel")}>
              <PriceTag price={activity.price} />
            </Fact>
            <Fact label={t("activity.whereLabel")}>
              <p className="font-bold">{venue.name}</p>
              <p>
                {venue.street}, {venue.postalCode} {venue.city}-
                <Link href={`/stadtteil/${districtSlug(venue.district)}`} className="underline underline-offset-4">
                  {venue.district}
                </Link>
              </p>
              <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 font-bold text-accent underline-offset-4 hover:underline">
                {t("activity.openMap")} <Icon name="external" className="size-4" />
              </a>
            </Fact>
            <Fact label={t("activity.languagesLabel")}>{new Intl.ListFormat(locale, { type: "conjunction" }).format(activity.languages.map((l) => languageName(l, locale)))}</Fact>
            <Fact label={t("activity.accessibilityLabel")}>
              {activity.accessibility.length === 0 ? (
                t("activity.none")
              ) : (
                <>
                  <ul className="list-inside list-disc">
                    {activity.accessibility.map((a) => (
                      <li key={a}>{t(`access.${a}`)}</li>
                    ))}
                  </ul>
                  <p className="mt-1 text-sm text-muted">
                    {activity.accessibilitySource === "verified" ? t("activity.accessVerified") : t("activity.accessProvider")}
                  </p>
                </>
              )}
            </Fact>
            {activity.discounts.length > 0 && (
              <Fact label={t("activity.discountsLabel")}>
                <ul className="flex flex-wrap gap-2">
                  {activity.discounts.map((d) => (
                    <li key={d} className="rounded-full bg-teal-100 px-3 py-1 text-sm font-bold">
                      {t(`discount.${d}`)}
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-sm text-muted">{t("activity.discountsProvider")}</p>
              </Fact>
            )}
            {(activity.amenities.length > 0 || activity.transit) && (
              <Fact label={t("activity.practicalLabel")}>
                {activity.amenities.length > 0 && (
                  <ul className="list-inside list-disc">
                    {activity.amenities.map((a) => (
                      <li key={a}>{t(`amenity.${a}`)}</li>
                    ))}
                  </ul>
                )}
                {activity.transit && (
                  <p className="mt-1">
                    <span className="font-bold">{t("activity.transitLabel")}:</span> <span lang={activity.originalLocale}>{activity.transit}</span>
                  </p>
                )}
                <p className="mt-1 text-sm text-muted">{t("activity.accessProvider")}</p>
              </Fact>
            )}
            <Fact label={t("activity.organizer")}>
              <Link href={`/anbieter/${encodeURIComponent(activity.provider.id)}`} className="font-bold text-accent underline underline-offset-4">
                {activity.provider.name}
              </Link>
              <p className={`text-sm ${activity.provider.verified ? "text-teal-700" : "text-muted"}`}>
                {activity.provider.verified ? (
                  <span className="inline-flex items-center gap-1">
                    <Icon name="check" className="size-4" /> {t("common.verified")}
                  </span>
                ) : (
                  t("common.unverified")
                )}
              </p>
            </Fact>
          </dl>

          <div className="fixed inset-x-0 bottom-16 z-10 flex gap-2 border-t border-line bg-bg/95 p-3 backdrop-blur md:static md:flex-col md:border-0 md:bg-transparent md:p-0">
            {activity.bookingMode === "external_link" && activity.externalUrl ? (
              <a href={activity.externalUrl} target="_blank" rel="noopener noreferrer nofollow" data-track-booking={activity.slug} className={`${buttonPrimary} flex-1`}>
                {t("activity.bookExternal")} <Icon name="external" className="size-4" />
              </a>
            ) : (
              <a href="#anfrage" className={`${buttonPrimary} flex-1`}>
                {t("activity.inquire")}
              </a>
            )}
            <SaveButton id={activity.id} title={text.title} size="lg" />
            <ShareButton title={text.title} />
          </div>
        </aside>
      </div>
    </article>
  );
}
