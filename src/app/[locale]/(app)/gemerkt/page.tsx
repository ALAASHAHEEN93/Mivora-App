import { getTranslations, setRequestLocale } from "next-intl/server";
import { activityRepository } from "@/data/repository";
import { SavedList } from "./SavedList";
import { SyncNote } from "@/components/SyncNote";
import { Link } from "@/i18n/navigation";
import { Icon } from "@/components/Icon";
import { Mascot } from "@/components/illustrations/Mascot";

export const dynamic = "force-dynamic";

export default async function SavedPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("saved");
  const tv = await getTranslations("vote");
  // Demo scale: send all visible listings and filter on the device (the saved ids
  // come from the device store, which AccountSync keeps in step with the account).
  const all = await activityRepository.search({});

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-bold md:text-4xl">{t("title")}</h1>
      <SyncNote />
      <Link
        href="/familienrat"
        className="mv-press flex items-center gap-3 rounded-3xl bg-lav-100 px-4 py-3 font-bold shadow-[0_4px_14px_-8px_rgba(42,47,58,0.35)]"
      >
        <Mascot className="size-8 shrink-0" />
        <span className="flex flex-col">
          {tv("title")}
          <span className="text-sm font-semibold text-muted">{tv("cta")}</span>
        </span>
        <Icon name="forward" className="ms-auto size-5" />
      </Link>
      <SavedList all={all} />
    </div>
  );
}
