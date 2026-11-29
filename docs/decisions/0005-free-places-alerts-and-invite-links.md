# ADR-0005: Free places, "tell me when a place is free", invite links and the holiday planner

- **Status:** Accepted
- **Date:** 2026-11-29
- **Deciders:** Owner (asked for features that the regional family portals don't have), Claude Code

## Context
A comparison with two existing portals (the Bergheim family portal on fruehehilfen-online.nrw.de and Familienportal.NRW) showed that both are directories of advice and support services. Neither has dated activities, free places, a family calendar, planning for school holidays, or a way to plan together with friends. Köln courses (swimming, music) are often booked out. Working parents have to cover school holidays.

## Options considered
1. **Waitlist kept by Mivora** (Mivora gives places in order): fair, but Mivora would take over the provider's booking, with legal and support weight.
2. **Alert only** (Mivora emails "a place is free", the provider still gives out places): simple and honest; whoever is fastest gets the place.
3. **Invite with stored RSVPs** ("3 families are coming"): social, but stores who goes with whom.
4. **Stateless invite link** (`?termin=<start time>` on the activity page): nothing stored.

## Decision
- **Free places:** `Session.spotsLeft` (null = unknown) plus the existing `full` status. Admins set them per date at `/admin/plaetze/[id]`. "Only n places left" shows at 5 or fewer (`domain/availability.ts`). A listing edit keeps the free-place info for dates that stay the same.
- **Alerts (option 2):** `SpotAlert` (user, activity, start time, sent time). It is keyed by activity + start time, not by the session row, because a listing edit re-creates future sessions. Only for booked-out, future, published dates; at most 20 open per parent. Sent right after an admin frees a place, and by `pnpm jobs:daily` as a fallback. Alerts for past or cancelled dates are deleted. Nothing about the parent goes to the provider.
- **Invite links (option 4):** one tap per date on the activity page and in the calendar opens the phone's share sheet with `…/aktivitaet/<slug>?termin=<start>`. The friend sees the date highlighted and can plan it.
- **Holiday planner:** `/ferienplaner` works out coverage on the device (`domain/holiday-plan.ts`) from the family calendar and child profiles: weekdays, care hours per day, gaps per child, ideas (holiday camps first). Nothing new is stored.
- **KölnPass / BuT and practical info:** `Activity.discounts`, `Activity.amenities` and `Activity.transit` are always labelled as provider-stated.

## Consequences
- The waitlist is "fastest wins". A fair queue (option 1) would need provider accounts and a booking flow (Phase 2).
- Free places are only as fresh as the admin's (later the provider's) updates.
- A lawyer should confirm that the free-place email counts as a service message, since the parent asked for it, and not advertising.
- The holiday planner needs the official NRW school-break dates in `NRW_SCHOOL_BREAKS` to offer one-tap break buttons.
