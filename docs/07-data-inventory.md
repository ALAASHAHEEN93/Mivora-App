# What Mivora stores: data inventory for the legal review

Status: factual list of what the code does today (2026-11-17). **This is not a privacy policy and not legal advice.** It is meant to save the lawyer time when writing the Datenschutzerklärung, AGB and provider terms.

## Personal data in the database

| Data | Whose | Why | Source | Deletion |
|---|---|---|---|---|
| Email address, chosen language | Parent / provider account | Sign-in with one-time code; replies to requests | Typed in at sign-in | With the account (Profil → "Konto löschen") |
| Sign-in codes (HMAC hash only), attempts | Account | Sign-in security, rate limiting | Generated | Code valid 10 min; deleted with the account |
| Session tokens (SHA-256 hash only) | Account | Staying signed in (30 days) | Generated | Sign-out or account deletion |
| Child profile: optional nickname, birth year, interests | Parent's children | Age-fitting suggestions, per-child calendar | Typed in by parent | Editable in Profil; deleted with account |
| Saved activities, planned dates, which child goes | Parent | Sync across devices, reminders | Parent's taps | Removable anytime; deleted with account |
| Reminder setting, "reminder sent" times | Parent | Evening-before reminder email | Setting in Profil | Deleted with account |
| "Tell me when a place is free": activity, date, when asked, when sent | Parent | One email when a booked-out date has a free place again | "Platz frei? Sag mir Bescheid" button | Removable by tapping again; deleted after the date, and with the account; in the data export |
| Holiday-ideas opt-in time, which holiday emails were sent and when | Parent | Opt-in holiday idea emails (proof of consent; once per occasion, at most weekly) | Switch in Profil, off by default | Switching off clears the opt-in; all deleted with account |
| Booking requests: preferred date, optional child age, message | Parent → provider | Forwarded to the provider by email (Reply-To = parent) | Request form, with explicit consent checkbox | Deleted with parent account; retention period still to decide |
| Problem reports: reason, optional note, optional reporter | Anyone | Fixing wrong listings | Report form | Retention still to decide |
| Provider listings: organisation, venue address, dates, free places, texts, booking link, terms, KölnPass/BuT, practical info, nearest stop, optional photo | Provider | Publishing the activity | Provider form | Until deleted/archived; photo deleted when declined |
| Audit log: who submitted / approved / edited / confirmed / archived which listing | Provider / admin | Accountability for published content | Automatic | Retention still to decide |

## Anonymous counts (no personal data)

| Data | Why | Source | Deletion |
|---|---|---|---|
| Daily totals (`DailyCount`): day, page path without language and query (e.g. `/entdecken`), UI language, booking-link clicks per listing slug | Which pages and listings families use; cookieless analytics ([ADR-0006](decisions/0006-cookieless-analytics.md)) | `POST /api/hit` from the app, only with a database. No IP address, cookie, account, user agent, referrer or timestamp is stored. Admin, Profil and sign-in pages are never counted. Browsers that send Do Not Track or Global Privacy Control are not counted | Deleted after 400 days by `pnpm jobs:daily` |

Not collected: children's real names, birthdays, family photos, health data, payment data, precise location.

## On the device only

| Item | Type | Purpose |
|---|---|---|
| `mv_city` | Cookie, 1 year | Chosen city |
| `mv_ages` | Cookie, 1 year | Children's ages ticked on the welcome screen (only if chosen) |
| `mv_session` | Cookie, httpOnly, 30 days | Signed-in session |
| `mv_login_email` | Cookie, httpOnly, 10 min | Email between "send code" and "enter code" |
| `NEXT_LOCALE` | Cookie | Language |
| `kw.saved.v1`, `mv.planned.v1`, `mv.syncedAccount.v1` | localStorage | Saved / planned lists and which account they synced with |
| `mv.paths.v1` | localStorage | Sticker album "Mein Weg": ticked course milestones per child (child id or "all"). Never sent to the server, not synced |
| Family vote (Familienrat) | Browser memory | The children's votes, only while the vote runs; nothing stored |
| `mv.stickers.v1` | localStorage | Sticker album: which past planned dates the family confirmed ("Wir waren da"). Never sent to the server, not synced |
| `mv.mapConsent.v1` | localStorage | Parent agreed to load the OpenStreetMap map |
| "Near me" position | Browser memory | Sorting by distance; never sent to the server |

All cookies are functional. There is no advertising tracking. The cookieless counter above stores nothing on the device.

## Third parties

| Who | When | What they receive |
|---|---|---|
| Hosting provider (planned: German cloud server) | Always | All data above (processor, needs a DPA/AVV) |
| Email provider (planned: EU SMTP service) | Sign-in codes, booking requests, reminders, "still current?", holiday ideas, "a place is free" | Recipient address and email content (processor, needs a DPA/AVV) |
| OpenStreetMap tile servers | Only after the parent taps "Karte laden" | Parent's IP address and the map area viewed |
| Unsplash | Demo photos only, fetched by our server | Nothing about visitors |
| Vercel (US) | Public demo of the app at mivora-weld.vercel.app: demo data only, no database, so no accounts and nothing personal is stored server-side | Visitor IP and request data (host logs), the device cookies listed above (`mv_city`, `mv_ages`, `NEXT_LOCALE`), and the Bright Sky weather call from the server. Check Vercel's DPA before any real data |
| GitHub Pages | Only the showcase page `site/` (not the app) | Visitor IP and request data, as with any web host (GitHub's own privacy terms). The page loads no third-party resources (fonts are self-hosted) and only remembers the chosen language in `localStorage` (`mivora-site-lang`) |
| Device text-to-speech ("Bereit fürs erste Mal") | When a child taps a phrase or "Vorlesen" | Nobody: only voices installed on the device (`localService`) are used; online voices are skipped |
| Familienportal.NRW, Frühe Hilfen NRW | Only when the parent taps a link on the Help page (normal outbound link) | What any visited website receives; Mivora sends nothing |

## Open questions for the lawyer

1. Legal basis for each row and retention periods for requests, reports and the audit log.
2. Is the child profile (nickname, birth year, interests) fine as designed, and what must parents be told?
3. Provider terms: rights to texts and photos, consent of people shown in photos, liability for wrong listings.
4. Booking requests forward the parent's email to providers: wording of the consent and the provider's duties.
5. Cookieless counting (`DailyCount`): the request's IP address reaches the server but is not stored. Is a mention in the Datenschutzerklärung enough (legitimate interest), with no consent banner?
5. Is a cookie banner needed with only functional cookies and the two-click map?
6. Impressum details (company form, address, responsible person).
7. Holiday idea emails (advertising, § 7 UWG): is the in-app opt-in switch with a stored time enough (the address is proven by the sign-in code), or is a double opt-in email needed? Wording of the switch and the unsubscribe line.
