# Project Status

Progress against the [implementation plan](05-implementation-plan.md). Feature-level detail: [features.md](features.md). Update this file when a step changes state.

_Last updated: 2026-12-17 (provider pages, district and holiday landing pages, admin re-verify queue, cookieless analytics)_

**Legend:** ✅ Done locally · 🟡 Partly done · 💤 Not started. **Nothing is deployed.**

| # | Step | Status | Notes |
|---|---|---|---|
| 1 | Repo scaffold | ✅ | Single Next.js app ([ADR-0001](decisions/0001-single-nextjs-app.md)), Vitest, CI |
| 2 | Design system | ✅ | Brand tokens, dark mode, original artwork incl. empty-state scenes ([ADR-0003](decisions/0003-brand-design-system.md)) |
| 3 | i18n | ✅ | 9 locales, Arabic RTL. Translations except de/en unreviewed |
| 4 | Database | ✅ | Prisma 7 + Postgres, demo fallback ([ADR-0002](decisions/0002-repository-with-demo-fallback.md)). No PostGIS yet |
| 5 | Catalogue read | 🟡 | Home (rain tips sorted for the family's children), Explore (list + map, KölnPass/BuT and free-places filters), detail done (free places, practical info, invite links). Help and Leichte Sprache pages. Provider pages, district pages (`/stadtteil`) and holiday pages (`/ferien`). 32 visible demo listings in 15 Stadtteile |
| 6 | Accounts & family | ✅ | Email code sign-in, child profiles, export, deletion, isolation tests. Opt-in holiday idea emails ([ADR-0004](decisions/0004-holiday-idea-emails-opt-in.md)) |
| 7 | Saved & My Week | ✅ | Synced with account, per-child calendar, overlap warnings, rain warnings with indoor swaps, .ics, holiday planner ([ADR-0005](decisions/0005-free-places-alerts-and-invite-links.md)) |
| 8 | Provider submit + admin | 🟡 | Admin create/edit/approve, audit log, reports, photo upload, free places per date with "place free" emails. Re-verify queue "Noch aktuell?" (confirm or archive). Provider self-submission removed |
| 9 | Inquiry / external booking | ✅ | Inquiry email, external link, cookieless booking-click counts ([ADR-0006](decisions/0006-cookieless-analytics.md)) |
| 10 | Hardening & deploy | 🟡 | Security headers, Docker, Caddy, backups prepared. Public demo of the app on Vercel (mivora-weld.vercel.app, demo data, no accounts); static showcase (`site/`) on GitHub Pages. Production server not set up. Cookieless analytics in the app (`/admin/statistik`). No Sentry yet |
| 11 | Phase 2 | 💤 | After Phase 1 go/no-go |
| 12 | Phase 3 | 💤 | City picker ready for 20 cities, only Köln live |

## Open decisions

| Topic | Notes |
|---|---|
| Provider self-submission | Bring back (`/anbieten` was removed in `0a19301`) or keep admin-only for the pilot? |
| Map tiles for production | OpenStreetMap's public server is for light use only; pick an EU tile provider |
| Photo storage | Local disk now; EU object storage before launch |
| Translation review | Native speakers for ar, tr, uk first |
| Legal texts | Impressum, Datenschutz, AGB need a lawyer ([07](07-data-inventory.md) prepared) |
| Retention periods | Inquiries, reports, audit log ([07](07-data-inventory.md)) |
| NRW school holidays | Filled until Easter 2029 from the official Ferienordnung (read 2026-11-29). Add the 2029/30 school year from the same page later |
| Help page | Re-check every phone number and link on `/hilfe` (`src/content/help-contacts.ts`) before launch |
| Leichte Sprache | Have `/leichte-sprache` checked by a Leichte-Sprache test reader |
| First-time prep stories | Story and phrase translations (except de/en) need a native-speaker check; ideally test the stories with a few families and an educator |
