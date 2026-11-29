import type { CategorySlug } from "@/domain/types";
import { CHILD_COLORS } from "@/domain/children";
import { CategoryIcon } from "../CategoryIcon";

/**
 * Sticker colours per category: the bright child-colour pastels, same in light and dark mode
 * (a real sticker doesn't change colour). Ink #263847 passes WCAG AA on all of them.
 */
const FILL: Record<CategorySlug, string> = {
  sports: CHILD_COLORS[1],
  music: CHILD_COLORS[3],
  dance: CHILD_COLORS[0],
  arts: CHILD_COLORS[2],
  stem: CHILD_COLORS[5],
  theatre: CHILD_COLORS[4],
  museum: CHILD_COLORS[0],
  outdoors: CHILD_COLORS[2],
  baby: CHILD_COLORS[4],
  holidayCamp: CHILD_COLORS[1],
};
const TILT = ["-rotate-6", "rotate-3", "-rotate-2", "rotate-6", "-rotate-3"];

/**
 * A die-cut sticker (original artwork): cream edge, shine, soft shadow, slightly tilted.
 * Not earned yet: a dashed empty spot with a faint icon. Works in light, dark and RTL.
 */
export function Sticker({ category, index, earned, count, fresh = false }: { category: CategorySlug; index: number; earned: boolean; count: number; fresh?: boolean }) {
  if (!earned) {
    return (
      <span className="relative grid size-20 place-items-center rounded-full border-[3px] border-dashed border-line text-muted">
        <CategoryIcon category={category} className="size-9 opacity-50" />
      </span>
    );
  }
  return (
    <span className={`relative inline-grid ${fresh ? "mv-pop-in" : ""}`}>
      <span
        className={`relative grid size-20 place-items-center rounded-full border-[5px] border-[#fff7f1] text-[#263847] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.6)] ${TILT[index % TILT.length]}`}
        style={{ background: FILL[category] }}
      >
        <CategoryIcon category={category} className="size-10" />
        <span aria-hidden="true" className="absolute start-2.5 top-2 h-3 w-5 -rotate-[30deg] rounded-full bg-white/55" />
      </span>
      {count > 1 && (
        <span className="absolute -bottom-1 -end-1 grid min-w-7 place-items-center rounded-full bg-primary px-1.5 text-sm font-extrabold text-on-primary shadow">
          ×{count}
        </span>
      )}
    </span>
  );
}
