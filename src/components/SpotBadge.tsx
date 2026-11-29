import { useTranslations } from "next-intl";
import type { Availability } from "@/domain/availability";

/** "Only 3 places left" / "Booked out" next to a date. Nothing when we don't know. */
export function SpotBadge({ state }: { state: Availability }) {
  const t = useTranslations("activity");
  if (state.kind === "full") return <span className="rounded-full bg-coral-100 px-2.5 py-0.5 text-sm font-bold">{t("bookedOut")}</span>;
  if (state.kind === "few") return <span className="rounded-full bg-sun-100 px-2.5 py-0.5 text-sm font-bold">{t("fewSpots", { count: state.left })}</span>;
  return null;
}
