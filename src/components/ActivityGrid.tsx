import type { ActivityResult } from "@/domain/filters";
import { ActivityCard } from "./ActivityCard";

/** Plain card grid for landing pages (provider, district, holiday). */
export function ActivityGrid({ results, empty }: { results: ActivityResult[]; empty: string }) {
  if (results.length === 0) return <p className="rounded-3xl bg-surface p-5 text-muted">{empty}</p>;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {results.map(({ activity, sessions }) => (
        <li key={activity.id}>
          <ActivityCard activity={activity} nextSession={sessions[0]!} />
        </li>
      ))}
    </ul>
  );
}

