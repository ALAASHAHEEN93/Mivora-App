# ADR-0006: Cookieless, self-hosted analytics (daily totals only)

- **Status:** Accepted
- **Date:** 2026-12-17
- **Deciders:** Owner (asked for F-PLAT-08), Claude Code

## Context
Before the pilot we need to know which pages families open and which listings lead to a booking click, to decide what to improve and to show providers that Mivora sends them families. Mivora is for families with children, promises "no tracking", and must not add a cookie banner or a paid/third-party service without the owner's approval (CLAUDE.md).

## Options considered
1. **Third-party analytics** (Google Analytics, Matomo Cloud, Plausible): rich reports, but a new processor, a data transfer (and for GA cookies plus a consent banner). Needs the owner's approval and a DPA.
2. **Self-hosted Matomo/Umami:** no third party, but another server to run and update.
3. **Server logs:** contain IP addresses; harder to read; not per listing.
4. **Own counter in the app's database:** one table of daily totals. Few features, but nothing personal.

## Decision
Option 4.
- Table `DailyCount(day, kind, key, count)`; kinds `view` (path without locale, e.g. `/aktivitaet/kinderyoga`), `lang` (UI language) and `booking` (listing slug of a clicked booking link).
- The client component `PageCounter` sends `{p: path}` on each page change and `{b: slug}` when a link with `data-track-booking` is clicked (`navigator.sendBeacon`). Nothing is stored in the browser.
- `POST /api/hit` checks everything in `domain/analytics.ts`: only known locales, plain slug segments, at most 4 levels, never `/admin`, `/profil` or `/anmelden`. It skips bots, other origins, and browsers with Do Not Track or Global Privacy Control. It always answers `204`.
- No IP address, cookie, user id, user agent, referrer or time of day is stored. Totals older than 400 days are deleted by `pnpm jobs:daily`.
- Only runs with `DATABASE_URL`; the Vercel demo (no database) sends nothing.
- Admins see the last 30 days at `/admin/statistik`: page views, booking clicks, top pages, booking clicks per listing, languages, views per day.

## Consequences
- No unique visitors, sessions, sources or funnels; totals can be inflated by someone sending fake requests (acceptable for a pilot; add rate limiting if numbers matter for providers).
- The IP address still reaches the server with every request (like any page load). The lawyer should confirm that a mention in the Datenschutzerklärung is enough ([07](../07-data-inventory.md), open question 5).
- If richer analytics are needed later, option 2 (self-hosted) is the next step; option 1 needs the owner's approval and a consent review.
