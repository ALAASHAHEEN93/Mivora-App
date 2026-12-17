"use server";

import { notFound, redirect } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { getPrisma } from "@/data/db/client";
import { adminConfirmListing, approveSubmission, archiveListing, isAdmin, parseAvailabilityForm, rejectSubmission, updateAvailability } from "@/server/listings";
import { sendSpotAlerts } from "@/server/jobs";
import { appMailer } from "@/server/mail";
import { resolveReport } from "@/server/reports";
import { getCurrentUser } from "@/server/auth/session";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.email)) notFound();
  return user;
}

function localeOf(formData: FormData) {
  const l = String(formData.get("locale") ?? "");
  return hasLocale(routing.locales, l) ? l : routing.defaultLocale;
}

export async function approveAction(formData: FormData) {
  const user = await requireAdmin();
  const ok = await approveSubmission(getPrisma(), user, String(formData.get("id")));
  redirect(`/${localeOf(formData)}/admin?ergebnis=${ok ? "freigegeben" : "fehler"}`);
}

export async function rejectAction(formData: FormData) {
  const user = await requireAdmin();
  const ok = await rejectSubmission(getPrisma(), user, String(formData.get("id")), String(formData.get("reason") ?? ""));
  redirect(`/${localeOf(formData)}/admin?ergebnis=${ok ? "abgelehnt" : "fehler"}`);
}

export async function resolveReportAction(formData: FormData) {
  const user = await requireAdmin();
  await resolveReport(getPrisma(), user, String(formData.get("id")));
  redirect(`/${localeOf(formData)}/admin?tab=meldungen`);
}

/** Saves free places per date, then tells waiting parents right away (the daily job catches the rest). */
export async function availabilityAction(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const db = getPrisma();
  const changed = await updateAvailability(db, user, id, parseAvailabilityForm(formData));
  const send = appMailer();
  if (changed > 0 && send) {
    try {
      await sendSpotAlerts(db, send, (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, ""));
    } catch (error) {
      console.error("Sending free-place alerts failed", error);
    }
  }
  redirect(`/${localeOf(formData)}/admin/plaetze/${encodeURIComponent(id)}?ergebnis=${changed > 0 ? "gespeichert" : "fehler"}`);
}

/** Re-verify queue: the admin checked the listing with the provider and it is still current. */
export async function recheckConfirmAction(formData: FormData) {
  const user = await requireAdmin();
  const ok = await adminConfirmListing(getPrisma(), user, String(formData.get("id") ?? ""));
  redirect(`/${localeOf(formData)}/admin?tab=aktuell&ergebnis=${ok ? "bestaetigt" : "fehler"}`);
}

/** Re-verify queue: the offer no longer runs, so it goes offline. */
export async function recheckArchiveAction(formData: FormData) {
  const user = await requireAdmin();
  const ok = await archiveListing(getPrisma(), user, String(formData.get("id") ?? ""));
  redirect(`/${localeOf(formData)}/admin?tab=aktuell&ergebnis=${ok ? "archiviert" : "fehler"}`);
}
