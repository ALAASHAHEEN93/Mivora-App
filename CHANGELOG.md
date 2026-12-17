# Changelog

Notable changes, newest first. Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Entries before 2026-11-25 are summarised from the git history.

## [Unreleased]

### Added
- 2026-12-17: **Provider pages** `/anbieter/[id]`: every upcoming offer of one provider, with verified status, ages, categories and districts. The organizer on each activity page links there.
- 2026-12-17: **District pages** `/stadtteil` and `/stadtteil/[slug]` ("Für Kinder in Ehrenfeld"): offers per Köln Stadtteil, with a link to Explore with the district filter. The district on each activity page links there.
- 2026-12-17: **Holiday pages** `/ferien` and `/ferien/[slug]` (Osterferien, Sommerferien, Karneval, St. Martin …): the running or next NRW school break or holiday with its dates and the offers in that window, holiday camps first. Dates come from the official Ferienordnung already in `domain/occasions.ts`. Footer and Profil link to districts and holidays.
- 2026-12-17: **Re-verify queue** in the admin dashboard (tab "Noch aktuell?"): listings not confirmed for 30+ days or expiring within 14 days, with "Ist noch aktuell", "Bearbeiten" and "Archivieren". Both actions go to the audit log.
- 2026-12-17: **Cookieless analytics** ([ADR-0006](docs/decisions/0006-cookieless-analytics.md)): daily totals of page views (path without language), UI language and booking-link clicks in the new `DailyCount` table (migration `daily_counts`). No IP, cookie, account or user agent stored; admin/profile/sign-in pages, bots, Do Not Track and GPC are skipped; deleted after 400 days by `pnpm jobs:daily`. Admin page `/admin/statistik`. Off without a database.
- 2026-12-17: Accessibility checks (Playwright + axe) for the new provider, district and holiday pages, including Arabic.
- 2026-11-29: **Public demo on Vercel** at https://mivora-weld.vercel.app (demo data, no database, so sign-in and emails are off; deploys `main` automatically). The showcase's "App öffnen" button opens it in the visitor's language.
- 2026-11-29: **Showcase site** in `site/` (Arabic, German, English): screenshots from the demo, three small live demos (siblings filter, sticker album, German phrases with on-device voice), privacy and status. Published to GitHub Pages by `.github/workflows/pages.yml`. Only this page is public; the app itself is still not deployed.
- 2026-11-29: **"Bereit fürs erste Mal"** (`/aktivitaet/[slug]/vorbereiten`, button on every activity page): a picture story, page by page, of what happens at a first visit, built only from the listing's facts (venue, category, what to bring, quiet room when sensory-friendly). Plus 9–13 useful German phrases ("Darf ich bitte auf die Toilette?", "Ich kann noch nicht schwimmen" for swimming …) with the meaning in the app language. Tapping a phrase plays it with a voice installed on the device; online voices are never used, so nothing is sent.
- 2026-11-29: **Familienrat** `/familienrat` (linked from Gemerkt, Profil, footer): parents pick 2–3 ideas (saved list or weekend ideas), the phone goes round, each child votes secretly, then the result with stars and a one-tap "Einplanen" for the winner. Ties go to the grown-ups. Nothing is stored.
- 2026-11-29: **"Mein Weg"** in the sticker album: tick off course milestones per child. Swimming (Wasser-Freund, Seepferdchen, Bronze, Silber, Gold), music, team sport and stage. Device only (`mv.paths.v1`).
- 2026-11-29: **Sticker album** `/stickers`: after a planned date is over, the album asks "Wart ihr da?". One tap sticks a sticker for each category of that activity (a sticker that pops in, with a ×n count), plus 4 badges: Erster Ausflug, Entdecker (5), Alleskönner (5 from 3 areas), Superstar (15). With child profiles, each child has their own album. Kept on the device only (`mv.stickers.v1`), never sent or synced. Original sticker artwork in `components/illustrations/Sticker.tsx`, the same bright colours in light and dark mode. Linked from Meine Woche, Profil and the footer.
- 2026-11-29: **Official NRW school holidays** from the Ferienordnung of the NRW school ministry (autumn 2026 to Easter 2029) in `domain/occasions.ts`. The holiday planner now offers one-tap buttons ("Weihnachtsferien 2026") and opens on the next break; holiday idea emails now also cover school breaks.
- 2026-11-29: **"Für alle zusammen"**: with two or more children (profiles or welcome-screen ages), the home screen shows offers that fit every child at the same time, and Explore has the filter "Passt für alle meine Kinder zusammen". Only the flag `zusammen=1` is in the URL; the ages come from the profile or the device cookie.
- 2026-11-29: **"Bitte mitbringen"**: listings can say what to bring (swimwear, towel, indoor shoes, grip socks …), as translated tags in all 9 languages. New admin form chips and `Activity.bring` (migration `what_to_bring`).
- 2026-11-29: **Rain warnings in the calendar**: an umbrella on days in the next week with rain forecast and an outdoor plan, a "Regen erwartet" tag on the plan, and up to 2 indoor ideas for the same ages that day. Same Bright Sky forecast as the home banner (fixed Köln coordinates only).
- 2026-11-29: Features the regional family portals don't have ([ADR-0005](docs/decisions/0005-free-places-alerts-and-invite-links.md)):
  - **Holiday planner** `/ferienplaner`: pick the school-break days and the care hours you need per day. It shows which weekdays are still open for each child and suggests holiday camps and longer offers to fill them. Calculated on the device from the family calendar; nothing new is stored. Linked from Meine Woche, Profil and the footer.
  - **Free places:** "Nur noch 3 Plätze" / "Ausgebucht" on each date. Admins set free places per date at `/admin/plaetze/[id]`. Explore filter "Nur Termine mit freien Plätzen".
  - **"Platz frei? Sag mir Bescheid":** on a booked-out date, signed-in parents get one email when a place frees up (sent right away after an admin change, and by `pnpm jobs:daily`). New `SpotAlert` table.
  - **Invite friends:** an invite button on every date (activity page and calendar) shares a link to that exact date. The friend sees it highlighted and can plan it in one tap. Nothing is stored.
  - **KölnPass and Bildung und Teilhabe (BuT):** listings can say they accept them (provider-stated). Explore filter "Ermäßigung".
  - **Practical info:** changing table, toilets, space for prams, parking and the nearest stop on the activity page (provider-stated). New admin form fields.
  - **Hilfe & Beratung** `/hilfe`: free help lines (112, 110, 116 117, Giftnotruf NRW, Nummer gegen Kummer, Elterntelefon, Hilfetelefon) and links to Familienportal.NRW and Frühe Hilfen NRW.
  - **Leichte Sprache** `/leichte-sprache`: how Mivora works in easy-to-read German.
  - Migration `practical_info_spots`: `Activity.amenities/discounts/transit`, `Session.spotsLeft`, `SpotAlert`. Demo data shows all of it (invented).
- 2026-11-27: Holiday idea emails (opt-in, [ADR-0004](docs/decisions/0004-holiday-idea-emails-opt-in.md)): about a week before Christmas, Köln carnival, St. Martin, Nikolaus, Halloween, Easter or NRW school holidays, `pnpm jobs:daily` emails parents up to 5 activities in that window that fit their children. Off by default; switch "Ideen zu Feiertagen & Ferien" in Profil. Once per occasion, at most weekly, never empty. Occasion calendar with Easter/carnival dates in `domain/occasions.ts`; NRW school-break dates still to fill in. New `User.occasionEmailsSince` and `OccasionNotice` (migration `occasion_emails`); both included in the data export.
- 2026-11-27: Rainy days on the home screen: the indoor ideas that fit the family's children (by age, then interests) now come first, with the line "Passend für eure Kinder zuerst." Uses child profiles or the welcome-screen ages; nothing new is stored or sent.
- 2026-11-26: Empty-state scenes with the star mascot (`components/illustrations/EmptyArt.tsx`): nothing saved (empty heart), no search results (magnifier), nothing planned today (napping star + calendar), not found (signpost), screen error (plaster), offline (cloud). Used on Gemerkt, Entdecken, Kalender, the not-found pages, the error screen and `offline.html`. The star now has sleepy, curious and "oops" faces.
- 2026-11-26: `pnpm art:export` writes the editable copy `design/mivora-empty-states.svg`.
- 2026-11-25: 19 more fictional demo listings (32 visible, 15 Köln Stadtteile, all 9 languages) in `src/data/demo-activities-more.ts`.
- 2026-11-25: `pnpm demo:phone` serves the built demo on the local Wi-Fi and prints the phone link + QR code; [docs/demo-guide.md](docs/demo-guide.md) with the meeting click path.
- 2026-11-25: Project documentation: `CLAUDE.md`, `CONTRIBUTING.md`, this changelog, `docs/features.md`, `docs/architecture.md`, `docs/status.md`, `docs/glossary.md`, ADRs 0001–0003.

### Changed
- 2026-11-26: `pnpm demo:phone` first stops an older Mivora demo still running on port 3000 (only a Next.js server from this project folder), then builds and serves. Anything else on the port is left alone with a short hint.
- 2026-11-26: Swipe rows (Kategorien, "Für {child}"): no more "more" arrow button; swipe with a finger, or drag with the mouse on a laptop. The edge fade and cut-off item still show there is more.
- 2026-11-26: "Für {child}" headings on the home screen: calm Fredoka ink letters instead of the outlined sticker style; the child's name gets a hand-drawn squiggle in their own colour (works in light and dark).

### Fixed
- 2026-11-29: Service worker error "Failed to execute 'clone' on 'Response': Response body is already used" when caching build files: the response is now copied before it is handed to the page.
- 2026-11-26: Screen readers read the "Für {child}" headings with gaps ("Für dein Kind ( 5 )"); they now hear the plain sentence. This also fixes the failing first-launch e2e test.
- 2026-11-26: iPhone Safari: Kategorien swipes still failed now and then. Touching a bubble no longer starts the icon wiggle, the press-shrink or the section badge wiggle on touch screens (they stay for the mouse).
- 2026-11-26: iPhone Safari: the Kategorien row still didn't swipe when the finger started on a bubble. The bubbles' pop-in animation no longer stays attached after it plays.
- 2026-11-26: iPhone Safari: sideways rows on the home screen (Kategorien, Wochenende, Kostenlos, Ferien) didn't move with a finger. Sections with a swipe row no longer use the scroll-in rise animation.
- 2026-11-25: The desktop "get the app" QR code used `https` for home-network addresses (e.g. `192.168.…`); it now uses `http` there.

## 2026-11-21
- Dark mode switch, About and For-providers pages, livelier meadow, editable design files (`design/`).
- Installable app: service worker, offline page, install card, `pnpm demo`.
- Surprise picker suggests the coming days when nothing is left today.
- Desktop footer with napping star, contact email, "made for your phone" QR card.

## 2026-11-18
- Admin dashboard, playful home page, brand refresh. Provider self-submission page removed (admins create listings).

## 2026-11-17
- Family accounts with email codes. Saved and Calendar synced to the account. Per-child calendar. Age-based suggestions.
- Admin listing form with review and audit log. Photo upload (re-encoded, metadata removed).
- Booking requests by email. "Report a problem". Map view and "near me". Child ages on the welcome screen.
- Reminder and "still current?" emails (daily job).
- Splash, welcome screen with city picker. Branded 404, error and loading screens.
- Playwright + axe end-to-end tests. Legal page placeholders. Data inventory for the lawyer.
- Password-protected test version prepared (`deploy/`, not deployed).
- Brand iterations: palettes, Fredoka sticker-style logo, rounded headings.

## 2026-11-16
- Initial web MVP on demo data: Home, Explore, activity detail, Saved, Calendar, 9 languages.
- Demo listings translated into all 9 languages, with real (Unsplash) demo photos.
- PostgreSQL catalogue with Prisma 7 (step 4).
